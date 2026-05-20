import type { Scene } from '../engine/types'
import type { SceneState } from './sceneState'
import { paintSky, paintSea, paintSand, HORIZON_Y, HORIZON_Y_FAR } from '../rendering/world'
import { paletteFor } from '../rendering/palette'
import { lerp, easeInOut, clamp01, drawMatTrapezoid, drawSeated } from './helpers'

const PULLBACK_DURATION = 3

interface PullbackSceneConfig {
  state: SceneState
  onComplete: () => void
}

export class PullbackScene implements Scene {
  id = 'pullback' as const
  private elapsed = 0
  private totalTime = 0
  private completed = false
  private config: PullbackSceneConfig

  constructor(config: PullbackSceneConfig) {
    this.config = config
  }

  enter = (): void => {
    this.elapsed = 0
    this.totalTime = 0
    this.completed = false
  }

  update = (dt: number): void => {
    const dtSec = dt / 1000
    this.elapsed += dtSec
    this.totalTime += dt
    if (this.elapsed >= PULLBACK_DURATION && !this.completed) {
      this.completed = true
      this.config.onComplete()
    }
  }

  render = (ctx: CanvasRenderingContext2D, _width: number, _height: number): void => {
    const t = this.totalTime
    const state = this.config.state
    const isDay = state.isDay
    const palette = paletteFor(isDay)
    const T = easeInOut(clamp01(this.elapsed / PULLBACK_DURATION))

    const horizon = Math.round(lerp(HORIZON_Y, HORIZON_Y_FAR, T))
    const seaEnd = horizon + Math.round(lerp(43, 24, T))

    paintSky(ctx, t, palette, horizon, {
      showSun: isDay, showMoon: !isDay,
      showStars: !isDay, showClouds: isDay,
    })
    paintSea(ctx, t, palette, horizon, seaEnd)
    paintSand(ctx, t, palette, seaEnd, _height, 1.0)

    const matCenterY = Math.round(lerp(222, 232, T))
    const matCenterX = _width / 2
    const matW = Math.round(lerp(70, 64, T))
    const matH = Math.round(lerp(26, 22, T))
    drawMatTrapezoid(ctx, matCenterX, matCenterY, matW, matH)

    const figScale = lerp(2.4, 2.0, T)
    drawSeated(ctx, -1, matCenterX, matCenterY, figScale, {
      gender: state.companion.gender,
      hair: state.companion.hair,
      hairLength: state.companion.hairLength,
      shirt: state.companion.shirt,
      shirtSh: state.companion.shirtSh,
      pants: state.companion.pants,
      pantsSh: state.companion.pantsSh,
    })
    state.companionNicknamePos = { x: 0, y: 0, visible: false }
    drawSeated(ctx, +1, matCenterX, matCenterY, figScale, {
      gender: state.you.gender,
      hair: state.you.hair,
      hairLength: state.you.hairLength,
      shirt: state.you.shirt,
      shirtSh: state.you.shirtSh,
      pants: state.you.pants,
      pantsSh: state.you.pantsSh,
    })
    state.nicknamePos = { x: 0, y: 0, visible: false }
  }

  exit = (): void => {}
}
