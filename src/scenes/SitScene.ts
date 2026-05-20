import type { Scene } from '../engine/types'
import type { SoundManager } from '../engine/SoundManager'
import type { SceneState } from './sceneState'
import { paintSky, paintSea, paintSand, HORIZON_Y, SEA_END_Y } from '../rendering/world'
import { drawCompanion } from '../rendering/sprites'
import { paletteFor } from '../rendering/palette'
import { lerp, easeInOut, easeOut, clamp01, drawMatTrapezoid, drawSeated, getNicknamePos, SEAT_OFFSET, SPRITE_HALF, HEAD_OFFSET } from './helpers'

const SIT_DURATION = 4

interface SitSceneConfig {
  sound: SoundManager
  state: SceneState
  onComplete: () => void
}

export class SitScene implements Scene {
  id = 'sit' as const
  private elapsed = 0
  private totalTime = 0
  private completed = false
  private config: SitSceneConfig

  constructor(config: SitSceneConfig) {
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
    if (this.elapsed >= SIT_DURATION && !this.completed) {
      this.completed = true
      this.config.onComplete()
    }
  }

  render = (ctx: CanvasRenderingContext2D, _width: number, _height: number): void => {
    const t = this.totalTime
    const state = this.config.state
    const isDay = state.isDay
    const palette = paletteFor(isDay)
    const T = clamp01(this.elapsed / SIT_DURATION)

    paintSky(ctx, t, palette, HORIZON_Y, {
      showSun: isDay, showMoon: !isDay,
      showStars: !isDay, showClouds: isDay,
    })
    paintSea(ctx, t, palette, HORIZON_Y, SEA_END_Y)
    paintSand(ctx, t, palette, SEA_END_Y, _height, 1.0)

    const matCenterY = lerp(215, 222, easeInOut(T))
    const matCenterX = _width / 2
    const matW = Math.round(lerp(58, 70, easeInOut(T)))
    const matH = Math.round(lerp(22, 26, easeInOut(T)))
    drawMatTrapezoid(ctx, matCenterX, matCenterY, matW, matH)

    // Companion stays seated throughout (same as walking scene)
    drawSeated(ctx, -1, matCenterX, matCenterY, 2.4, {
      gender: state.companion.gender,
      hair: state.companion.hair,
    })
    state.companionNicknamePos = { ...getNicknamePos(-1, matCenterX, matCenterY, 2.4), visible: true }

    if (T > 0.15) {
      const youT = easeOut((T - 0.15) / 0.85)
      const yOffset = (1 - youT) * 24
      const youX = Math.round(matCenterX + SEAT_OFFSET - SPRITE_HALF * 2.4)
      const youY = Math.round(matCenterY - HEAD_OFFSET * 2.4 - yOffset)
      drawCompanion(ctx, youX, youY, {
        gender: state.you.gender,
        hair: state.you.hair,
        shirt: state.you.shirt,
        shirtSh: state.you.shirtSh,
        scale: 2.4,
      })
      state.nicknamePos = { ...getNicknamePos(+1, matCenterX, matCenterY - yOffset, 2.4), visible: true }
    }
  }

  exit = (): void => {}
}
