import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { decodeLetterParams } from '../../utils/urlParams'
import { detectTimeOfDay } from '../../utils/dayNight'
import { getPalette } from '../../rendering/palette'
import { GameLoop } from '../../engine/GameLoop'
import { SceneManager } from '../../engine/SceneManager'
import { InputManager } from '../../engine/InputManager'
import { SoundManager } from '../../engine/SoundManager'
import { WalkingScene } from '../../scenes/WalkingScene'
import type { TimeOfDay } from '../../types'
import './letterPage.css'

export const LetterPage = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [searchParams] = useSearchParams()
  const params = decodeLetterParams(searchParams)
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(
    () => params?.time ?? detectTimeOfDay(),
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !params) return

    const ctx = canvas.getContext('2d')!
    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const palette = getPalette(timeOfDay)
    const input = new InputManager()
    const sound = new SoundManager()
    const sceneManager = new SceneManager()

    input.attach()

    const onTouchStart = () => input.setTouchActive(true)
    const onTouchEnd = () => input.setTouchActive(false)
    canvas.addEventListener('touchstart', onTouchStart)
    canvas.addEventListener('touchend', onTouchEnd)

    const walkingScene = new WalkingScene({
      input,
      sound,
      palette,
      companion: params.companion,
      onComplete: () => {
        // TODO: transition to sit scene (Task 13)
        console.log('Walking complete — transition to sit')
      },
    })

    sceneManager.register(walkingScene)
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
    </div>
  )
}
