import { useEffect, useRef, useState, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { decodeLetterParams } from '../../utils/urlParams'
import { detectTimeOfDay } from '../../utils/dayNight'
import { W, H, HAIR_COLORS } from '../../rendering/palette'
import { TOP_COLORS, BOTTOM_COLORS } from '../../types'
import { GameLoop } from '../../engine/GameLoop'
import { SceneManager } from '../../engine/SceneManager'
import { InputManager } from '../../engine/InputManager'
import { SoundManager } from '../../engine/SoundManager'
import { WalkingScene } from '../../scenes/WalkingScene'
import { SitScene } from '../../scenes/SitScene'
import { PullbackScene } from '../../scenes/PullbackScene'
import { SkyShowScene, buildLetterShow } from '../../scenes/SkyShowScene'
import { EndingScene } from '../../scenes/EndingScene'
import { logLetterView } from '../../utils/logger'
import type { TimeOfDay } from '../../types'
import type { SceneState } from '../../scenes/sceneState'
import './letterPage.css'

const DEFAULT_HAIR = HAIR_COLORS.find(h => h.id === 'black') ?? HAIR_COLORS[0]

const isTouchDevice = () =>
  'ontouchstart' in window || navigator.maxTouchPoints > 0

export const LetterPage = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [searchParams] = useSearchParams()
  const params = useMemo(() => decodeLetterParams(searchParams), [searchParams])
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(
    () => params?.time ?? detectTimeOfDay(),
  )
  const [phase, setPhase] = useState<string>('walking')
  const [showEnding, setShowEnding] = useState(false)
  const [muted, setMuted] = useState(true)
  const sceneManagerRef = useRef<SceneManager | null>(null)
  const stateRef = useRef<SceneState | null>(null)
  const isTouch = isTouchDevice()
  const inputRef = useRef<InputManager | null>(null)
  const soundRef = useRef<SoundManager | null>(null)
  const loggedRef = useRef(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !params) return

    if (!loggedRef.current) {
      loggedRef.current = true
      logLetterView(params)
    }

    // Logical pixel canvas — displayed at 3x with pixelated rendering
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')!
    ctx.imageSmoothingEnabled = false

    const cHair = HAIR_COLORS.find(h => h.id === params.cHair) ?? DEFAULT_HAIR
    const uHair = HAIR_COLORS.find(h => h.id === params.uHair) ?? DEFAULT_HAIR

    const state: SceneState = {
      isDay: timeOfDay === 'day',
      walkProgress: 0,
      companion: {
        gender: params.cGender,
        hair: cHair,
        hairLength: params.cHairLen,
        shirt: (TOP_COLORS.find(t => t.id === params.cTop) ?? TOP_COLORS[0]).main,
        shirtSh: (TOP_COLORS.find(t => t.id === params.cTop) ?? TOP_COLORS[0]).shade,
        pants: (BOTTOM_COLORS.find(b => b.id === params.cBottom) ?? BOTTOM_COLORS[0]).main,
        pantsSh: (BOTTOM_COLORS.find(b => b.id === params.cBottom) ?? BOTTOM_COLORS[0]).shade,
      },
      you: {
        gender: params.uGender,
        hair: uHair,
        hairLength: params.uHairLen,
        shirt: (TOP_COLORS.find(t => t.id === params.uTop) ?? TOP_COLORS[0]).main,
        shirtSh: (TOP_COLORS.find(t => t.id === params.uTop) ?? TOP_COLORS[0]).shade,
        pants: (BOTTOM_COLORS.find(b => b.id === params.uBottom) ?? BOTTOM_COLORS[0]).main,
        pantsSh: (BOTTOM_COLORS.find(b => b.id === params.uBottom) ?? BOTTOM_COLORS[0]).shade,
      },
      nickname: params.uName,
      companionNickname: params.cName,
      nicknamePos: { x: 0, y: 0, visible: false },
      companionNicknamePos: { x: 0, y: 0, visible: false },
      letterShow: null,
      letterAnimDuration: 6,
      mode: 'auto',
    }

    stateRef.current = state

    // Build letter show after Galmuri font is confirmed loaded
    const buildShow = async () => {
      try {
        await document.fonts.load("24px 'Poor Story'")
      } catch {
        // fallback wait
        await new Promise(r => setTimeout(r, 500))
      }
      state.letterShow = buildLetterShow(params.msg)
    }
    buildShow()

    const input = new InputManager()
    inputRef.current = input
    const sound = new SoundManager()
    sound.setMuted(true)  // start muted until user opts in
    soundRef.current = sound
    const sceneManager = new SceneManager()
    sceneManagerRef.current = sceneManager

    input.attach()

    // Touch handling on canvas
    const onTouchStart = () => input.setTouchActive(true)
    const onTouchEnd = () => input.setTouchActive(false)
    canvas.addEventListener('touchstart', onTouchStart)
    canvas.addEventListener('touchend', onTouchEnd)

    const walkTrigger = state.isDay ? 'day-walk' : 'night-walk' as const
    const writeTrigger = state.isDay ? 'day-write' : 'night-write' as const

    const gotoPhase = (p: string) => {
      setPhase(p)
    }

    const walkingScene = new WalkingScene({
      input,
      sound,
      state,
      onComplete: () => {
        sceneManager.transitionTo('sit')
        gotoPhase('sitting')
      },
    })

    // Walk sound will start when user unmutes
    // Walk keeps playing through sit & pullback, switches to write at skyshow

    const sitScene = new SitScene({
      sound,
      state,
      onComplete: () => {
        sceneManager.transitionTo('pullback')
        gotoPhase('pullback')
      },
    })

    const pullbackScene = new PullbackScene({
      state,
      onComplete: () => {
        // Day: switch to write immediately at skyshow start (airplane enters)
        if (state.isDay) {
          sound.stop(walkTrigger)
          sound.play(writeTrigger)
        }
        sceneManager.transitionTo('skyshow')
        gotoPhase('skyshow')
      },
    })

    const skyShowScene = new SkyShowScene({
      sound,
      state,
      onSkyEvent: () => {
        // Night: switch to write when firework rockets start launching
        if (!state.isDay) {
          sound.stop(walkTrigger)
          sound.play(writeTrigger)
        }
      },
      onComplete: () => {
        sceneManager.transitionTo('ending')
        gotoPhase('ending')
        setShowEnding(true)
      },
    })

    const endingScene = new EndingScene({
      state,
      onReplay: () => {
        setShowEnding(false)
        state.walkProgress = 0
        sound.stopAll()
        sound.play(walkTrigger, true)
        sceneManager.transitionTo('walking')
        gotoPhase('walking')
      },
    })

    sceneManager.register(walkingScene)
    sceneManager.register(sitScene)
    sceneManager.register(pullbackScene)
    sceneManager.register(skyShowScene)
    sceneManager.register(endingScene)
    sceneManager.transitionTo('walking')

    const loop = new GameLoop(
      (dt) => sceneManager.update(dt),
      () => sceneManager.render(ctx, W, H),
    )
    loop.start()

    return () => {
      loop.stop()
      input.detach()
      sound.stopAll()
      canvas.removeEventListener('touchstart', onTouchStart)
      canvas.removeEventListener('touchend', onTouchEnd)
    }
  }, [params, timeOfDay])

  if (!params) {
    return (
      <div className="letter-page letter-page--error">
        <p>잘못된 링크입니다.</p>
        <a href="/">새 편지 쓰기</a>
      </div>
    )
  }

  const youPos = stateRef.current?.nicknamePos
  const compPos = stateRef.current?.companionNicknamePos
  // Scale from logical canvas (125×271) to actual rendered size
  const canvas = canvasRef.current
  const scaleX = canvas ? canvas.clientWidth / W : 3
  const scaleY = canvas ? canvas.clientHeight / H : 3

  return (
    <div className="stage">
      <canvas ref={canvasRef} className="pixel" />

      {/* Nickname DOM overlays — crisp text over pixelated canvas */}
      {compPos?.visible && params.cName && (
        <span
          className="nickname-label"
          style={{ left: compPos.x * scaleX, top: compPos.y * scaleY }}
        >
          {params.cName}
        </span>
      )}
      {youPos?.visible && params.uName && (
        <span
          className="nickname-label"
          style={{ left: youPos.x * scaleX, top: youPos.y * scaleY }}
        >
          {params.uName}
        </span>
      )}

      {/* Sound toggle */}
      <button
        className="sound-toggle"
        onClick={() => {
          const sound = soundRef.current
          if (!sound) return
          const nowMuted = sound.toggleMute()
          setMuted(nowMuted)
          if (!nowMuted) {
            // Start the right sound for current phase
            const isDay = stateRef.current?.isDay ?? true
            const walkT = isDay ? 'day-walk' : 'night-walk' as const
            const writeT = isDay ? 'day-write' : 'night-write' as const
            if (phase === 'walking' || phase === 'sitting' || phase === 'pullback') {
              if (!sound.isPlaying(walkT)) sound.play(walkT, true)
            } else if (phase === 'skyshow') {
              if (!sound.isPlaying(writeT)) sound.play(writeT)
            }
          }
        }}
      >
        {muted ? '🔇' : '🔊'}
      </button>

      {/* Day/Night segmented toggle */}
      <div className="time-segment">
        <button
          className={`time-seg-btn ${timeOfDay === 'day' ? 'active' : ''}`}
          onClick={() => {
            if (timeOfDay === 'day') return
            if (window.confirm('낮/밤을 변경하면 영상이 처음부터 재생됩니다.')) {
              setShowEnding(false)
              if (stateRef.current) {
                stateRef.current.walkProgress = 0
                stateRef.current.nicknamePos = { x: 0, y: 0, visible: false }
                stateRef.current.companionNicknamePos = { x: 0, y: 0, visible: false }
              }
              setTimeOfDay('day')
              setPhase('walking')
            }
          }}
        >☀️</button>
        <button
          className={`time-seg-btn ${timeOfDay === 'night' ? 'active' : ''}`}
          onClick={() => {
            if (timeOfDay === 'night') return
            if (window.confirm('낮/밤을 변경하면 영상이 처음부터 재생됩니다.')) {
              setShowEnding(false)
              if (stateRef.current) {
                stateRef.current.walkProgress = 0
                stateRef.current.nicknamePos = { x: 0, y: 0, visible: false }
                stateRef.current.companionNicknamePos = { x: 0, y: 0, visible: false }
              }
              setTimeOfDay('night')
              setPhase('walking')
            }
          }}
        >🌙</button>
      </div>

      {/* Walking overlay */}
      {phase === 'walking' && (
        isTouch ? (
          <div
            className="scene-overlay scene-overlay--touch"
            onTouchStart={(e) => { e.preventDefault(); inputRef.current?.setTouchActive(true) }}
            onTouchEnd={(e) => { e.preventDefault(); inputRef.current?.setTouchActive(false) }}
          >
            <div className="walk-hint">여기를 눌러서 앞으로 이동</div>
          </div>
        ) : (
          <div className="scene-overlay">
            <div className="walk-hint">
              <kbd>W</kbd> 또는 <kbd>↑</kbd> 를 눌러 걷기
            </div>
          </div>
        )
      )}

      {/* Ending overlay */}
      {showEnding && (
        <div className="ending">
          <div className="stack">
            <button
              className="btn light"
              onClick={() => {
                setShowEnding(false)
                if (stateRef.current) {
                  stateRef.current.walkProgress = 0
                  stateRef.current.nicknamePos = { x: 0, y: 0, visible: false }
                  stateRef.current.companionNicknamePos = { x: 0, y: 0, visible: false }
                }
                sceneManagerRef.current?.transitionTo('walking')
                setPhase('walking')
              }}
            >
              다시 보기
            </button>
            <button
              className="btn outline"
              onClick={() => { window.location.href = '/' }}
            >
              편지 보내기
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
