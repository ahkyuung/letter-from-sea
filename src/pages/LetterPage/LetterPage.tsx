import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { decodeLetterParams } from '../../utils/urlParams'
import { detectTimeOfDay } from '../../utils/dayNight'
import { HAIR_COLORS } from '../../rendering/palette'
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

export const LetterPage = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [searchParams] = useSearchParams()
  const params = decodeLetterParams(searchParams)
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(
    () => params?.time ?? detectTimeOfDay(),
  )
  const [showEnding, setShowEnding] = useState(false)
  const sceneManagerRef = useRef<SceneManager | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !params) return

    logLetterView(params)

    const ctx = canvas.getContext('2d')!
    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const hair = HAIR_COLORS.find(h => h.id === params.hair) ?? DEFAULT_HAIR

    // Build shared scene state
    const state: SceneState = {
      isDay: timeOfDay === 'day',
      walkProgress: 0,
      companion: {
        gender: params.companion === 'male' ? 'male' : 'female',
        hair,
      },
      you: {
        gender: 'female',
        hair: DEFAULT_HAIR,
      },
      letterShow: buildLetterShow(params.message),
      letterAnimDuration: 6,
      mode: 'auto',
    }

    const input = new InputManager()
    const sound = new SoundManager()
    const sceneManager = new SceneManager()
    sceneManagerRef.current = sceneManager

    input.attach()

    const onTouchStart = () => input.setTouchActive(true)
    const onTouchEnd = () => input.setTouchActive(false)
    canvas.addEventListener('touchstart', onTouchStart)
    canvas.addEventListener('touchend', onTouchEnd)

    const walkingScene = new WalkingScene({
      input,
      sound,
      state,
      onComplete: () => sceneManager.transitionTo('sit'),
    })

    const sitScene = new SitScene({
      sound,
      state,
      onComplete: () => sceneManager.transitionTo('pullback'),
    })

    const pullbackScene = new PullbackScene({
      state,
      onComplete: () => sceneManager.transitionTo('skyshow'),
    })

    const skyShowScene = new SkyShowScene({
      sound,
      state,
      onComplete: () => {
        sceneManager.transitionTo('ending')
        setShowEnding(true)
      },
    })

    const endingScene = new EndingScene({
      state,
      onReplay: () => {
        setShowEnding(false)
        sceneManager.transitionTo('walking')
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
      () => sceneManager.render(ctx, canvas.width, canvas.height),
    )
    loop.start()

    return () => {
      loop.stop()
      input.detach()
      sound.stopAll()
      window.removeEventListener('resize', resize)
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

  return (
    <div className="letter-page">
      <canvas ref={canvasRef} className="letter-canvas" />
      <button
        className="time-toggle"
        onClick={() => setTimeOfDay((t) => (t === 'day' ? 'night' : 'day'))}
      >
        {timeOfDay === 'day' ? '🌙' : '☀️'}
      </button>
      {showEnding && (
        <div className="ending-overlay">
          <button
            className="ending-btn"
            onClick={() => {
              setShowEnding(false)
              sceneManagerRef.current?.transitionTo('walking')
            }}
          >
            다시보기
          </button>
          <button className="ending-btn ending-btn--secondary">
            영상 출력하기
          </button>
        </div>
      )}
    </div>
  )
}
