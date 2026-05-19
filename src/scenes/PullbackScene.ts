import type { Scene } from '../engine/types'
import type { Palette } from '../rendering/palette'
import type { Companion } from '../types'
import { Camera } from '../engine/Camera'
import { clearCanvas } from '../engine/Renderer'
import { drawSky } from '../rendering/sky'
import { drawWater, drawSand } from '../rendering/beach'
import { drawMat, drawSittingCharacter } from '../rendering/characters'

const PULLBACK_DURATION = 3000

interface PullbackSceneConfig {
  palette: Palette
  companion: Companion
  onComplete: () => void
}

export class PullbackScene implements Scene {
  id = 'pullback' as const
  private elapsed = 0
  private camera: Camera
  private config: PullbackSceneConfig

  constructor(config: PullbackSceneConfig) {
    this.config = config
    this.camera = new Camera(0, 0, 1.5)
  }

  enter = () => {
    this.elapsed = 0
    this.camera = new Camera(0, 0, 1.5)
    this.camera.setTarget(0, -60, 1, PULLBACK_DURATION)
  }

  update = (dt: number) => {
    this.elapsed += dt
    this.camera.update(dt)
    if (this.elapsed >= PULLBACK_DURATION) {
      this.config.onComplete()
    }
  }

  render = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const palette = this.config.palette

    clearCanvas(ctx, width, height, palette.skyTop)
    this.camera.applyTransform(ctx, width, height)

    const horizonY = height * 0.3
    const shoreY = height * 0.4

    drawSky(ctx, width, height, palette, horizonY)
    drawWater(ctx, width, horizonY, shoreY, palette, this.elapsed)
    drawSand(ctx, width, height, shoreY, palette)

    const matX = width / 2 - 32
    const matY = shoreY + (height - shoreY) * 0.3
    drawMat(ctx, matX, matY, palette)
    drawSittingCharacter(ctx, matX + 4, matY, 'self')
    drawSittingCharacter(ctx, matX + 40, matY, this.config.companion)

    ctx.restore() // matches Camera.applyTransform save()
  }

  exit = () => {}
}
