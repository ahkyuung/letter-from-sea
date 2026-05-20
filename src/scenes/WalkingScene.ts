import type { Scene } from '../engine/types'
import type { InputManager } from '../engine/InputManager'
import type { SoundManager } from '../engine/SoundManager'
import type { SceneState } from './sceneState'
import { paintSky, paintSea, paintSand, HORIZON_Y, SEA_END_Y } from '../rendering/world'
import { drawCompanionStanding, drawDownArrow } from '../rendering/sprites'
import { paletteFor } from '../rendering/palette'
import { lerp, easeInOut, easeOut, clamp01, drawMatTrapezoid, drawSeated, SEAT_OFFSET } from './helpers'

interface WalkingSceneConfig {
  input: InputManager
  sound: SoundManager
  state: SceneState
  onComplete: () => void
}

export class WalkingScene implements Scene {
  id = 'walking' as const
  private elapsed = 0
  private totalTime = 0
  private completed = false
  private config: WalkingSceneConfig

  constructor(config: WalkingSceneConfig) {
    this.config = config
  }

  enter = (): void => {
    this.elapsed = 0
    this.totalTime = 0
    this.completed = false
  }

  update = (dt: number): void => {
    this.elapsed += dt
    this.totalTime += dt

    const state = this.config.state
    if (this.config.input.isForwardHeld() && state.walkProgress < 1) {
      state.walkProgress = Math.min(state.walkProgress + dt / 4500, 1)
    }

    if (state.walkProgress >= 1 && !this.completed) {
      this.completed = true
      this.config.onComplete()
    }
  }

  render = (ctx: CanvasRenderingContext2D, _width: number, _height: number): void => {
    const t = this.totalTime
    const state = this.config.state
    const isDay = state.isDay
    const palette = paletteFor(isDay)
    const d = clamp01(state.walkProgress)

    paintSky(ctx, t, palette, HORIZON_Y, {
      showSun: isDay, showMoon: !isDay,
      showStars: !isDay, showClouds: isDay,
    })
    paintSea(ctx, t, palette, HORIZON_Y, SEA_END_Y)
    paintSand(ctx, t, palette, SEA_END_Y, _height, d)

    const matScale = lerp(0.18, 1.0, easeOut(d))
    const matCenterY = lerp(SEA_END_Y + 5, 215, easeInOut(d))
    const matCenterX = _width / 2
    const matW = Math.round(28 * matScale + 30)
    const matH = Math.round(6 + 16 * matScale)

    drawMatTrapezoid(ctx, matCenterX, matCenterY, matW, matH)

    const compScale = lerp(0.5, 2.4, easeOut(d))

    // Consistent shirt colors for both standing and seated sprites
    const compShirt = state.companion.gender === 'female' ? '#E9A6BC' : '#7AA7D4'
    const compShirtSh = state.companion.gender === 'female' ? '#B57085' : '#48729E'

    if (d < 0.55) {
      const standX = Math.round(matCenterX - SEAT_OFFSET - 3 * compScale)
      const standY = Math.round(matCenterY - 14 * compScale)
      drawCompanionStanding(ctx, standX, standY, {
        gender: state.companion.gender,
        hair: state.companion.hair,
        shirt: compShirt,
        shirtSh: compShirtSh,
        scale: compScale,
      })
    } else {
      drawSeated(ctx, -1, matCenterX, matCenterY, compScale, {
        gender: state.companion.gender,
        hair: state.companion.hair,
        shirt: compShirt,
        shirtSh: compShirtSh,
      })
    }

    if (d > 0.65 && d < 1.0) {
      const arrowX = Math.round(matCenterX + SEAT_OFFSET - 3)
      const baseY = Math.round(matCenterY - 22)
      const bob = Math.round(Math.sin(t * 0.008) * 2)
      drawDownArrow(ctx, arrowX, baseY + bob, { color: '#FFFFFF', shade: 'rgba(0,0,0,0.4)' })
    }
  }

  exit = (): void => {}
}
