import type { Scene } from '../engine/types'
import type { Palette } from '../rendering/palette'
import type { Companion, TimeOfDay } from '../types'
import { clearCanvas } from '../engine/Renderer'
import { drawSky } from '../rendering/sky'
import { drawWater, drawSand } from '../rendering/beach'
import { drawMat, drawSittingCharacter } from '../rendering/characters'
import { splitMessageToGrid } from '../utils/textLayout'

interface EndingSceneConfig {
  palette: Palette
  companion: Companion
  timeOfDay: TimeOfDay
  message: string
  onReplay: () => void
}

export class EndingScene implements Scene {
  id = 'ending' as const
  private elapsed = 0
  private config: EndingSceneConfig

  constructor(config: EndingSceneConfig) {
    this.config = config
  }

  enter = () => {
    this.elapsed = 0
  }

  update = (dt: number) => {
    this.elapsed += dt
  }

  render = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const palette = this.config.palette
    const horizonY = height * 0.55
    const shoreY = height * 0.65

    clearCanvas(ctx, width, height, palette.skyTop)
    drawSky(ctx, width, height, palette, horizonY)
    drawWater(ctx, width, horizonY, shoreY, palette, this.elapsed)
    drawSand(ctx, width, height, shoreY, palette)

    const matX = width / 2 - 32
    const matY = shoreY + (height - shoreY) * 0.3
    drawMat(ctx, matX, matY, palette)
    drawSittingCharacter(ctx, matX + 4, matY, 'self')
    drawSittingCharacter(ctx, matX + 40, matY, this.config.companion)

    // Display completed message in sky
    const lines = splitMessageToGrid(this.config.message)
    ctx.fillStyle = palette.textColor
    ctx.font = `bold ${Math.floor(width / 6)}px sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const lineHeight = Math.floor(width / 5)
    const startY = horizonY * 0.35
    lines.forEach((line, i) => {
      ctx.fillText(line, width / 2, startY + i * lineHeight)
    })

    // Subtle pulse
    const pulse = 0.85 + Math.sin(this.elapsed * 0.002) * 0.15
    ctx.globalAlpha = pulse
    lines.forEach((line, i) => {
      ctx.fillText(line, width / 2, startY + i * lineHeight)
    })
    ctx.globalAlpha = 1
  }

  exit = () => {}
}
