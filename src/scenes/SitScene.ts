import type { Scene } from '../engine/types'
import type { SoundManager } from '../engine/SoundManager'
import type { Palette } from '../rendering/palette'
import type { Companion } from '../types'
import { clearCanvas } from '../engine/Renderer'
import { drawSky } from '../rendering/sky'
import { drawWater, drawSand } from '../rendering/beach'
import { drawMat, drawSittingCharacter } from '../rendering/characters'

const SIT_DURATION = 4000

interface SitSceneConfig {
  sound: SoundManager
  palette: Palette
  companion: Companion
  onComplete: () => void
}

export class SitScene implements Scene {
  id = 'sit' as const
  private elapsed = 0
  private config: SitSceneConfig

  constructor(config: SitSceneConfig) {
    this.config = config
  }

  enter = () => {
    this.elapsed = 0
  }

  update = (dt: number) => {
    this.elapsed += dt
    if (this.elapsed >= SIT_DURATION) {
      this.config.onComplete()
    }
  }

  render = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const palette = this.config.palette
    const progress = Math.min(this.elapsed / SIT_DURATION, 1)
    const ease = 1 - (1 - progress) ** 2

    const horizonY = height * 0.3
    const shoreY = height * 0.35

    clearCanvas(ctx, width, height, palette.sandDry)
    drawSky(ctx, width, height, palette, horizonY)
    drawWater(ctx, width, horizonY, shoreY, palette, this.elapsed)
    drawSand(ctx, width, height, shoreY, palette)

    const matX = width / 2 - 32
    const matY = shoreY + (height - shoreY) * 0.35

    drawMat(ctx, matX, matY, palette)
    drawSittingCharacter(ctx, matX + 40, matY, this.config.companion)

    const selfStandY = matY - 24
    const selfSitY = matY
    const selfY = selfStandY + (selfSitY - selfStandY) * ease
    drawSittingCharacter(ctx, matX + 4, selfY, 'self')

    if (progress < 0.1) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
      ctx.font = '24px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('↓', matX + 10, matY - 30)
    }
  }

  exit = () => {}
}
