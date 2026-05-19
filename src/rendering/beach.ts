import { drawGradientBand, drawPixelRect } from '../engine/Renderer'
import type { Palette } from './palette'

export const drawWater = (
  ctx: CanvasRenderingContext2D,
  width: number,
  horizonY: number,
  shoreY: number,
  palette: Palette,
  time: number,
) => {
  drawGradientBand(ctx, 0, horizonY, width, shoreY - horizonY, palette.waterDeep, palette.waterShallow)

  const waveCount = 5
  const spacing = (shoreY - horizonY) / (waveCount + 1)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'
  ctx.lineWidth = 2

  for (let i = 1; i <= waveCount; i++) {
    const baseY = horizonY + spacing * i
    ctx.beginPath()
    for (let x = 0; x < width; x += 4) {
      const offset = Math.sin((x + time * 0.05) * 0.02 + i) * 3
      if (x === 0) ctx.moveTo(x, baseY + offset)
      else ctx.lineTo(x, baseY + offset)
    }
    ctx.stroke()
  }
}

export const drawSand = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  shoreY: number,
  palette: Palette,
) => {
  drawGradientBand(ctx, 0, shoreY, width, height - shoreY, palette.sandWet, palette.sandDry)

  ctx.fillStyle = 'rgba(0, 0, 0, 0.05)'
  const PIXEL = 4
  for (let x = 0; x < width; x += PIXEL * 3) {
    for (let y = shoreY; y < height; y += PIXEL * 3) {
      if ((x * 7 + y * 13) % 17 < 4) {
        drawPixelRect(ctx, x, y, PIXEL, PIXEL, 'rgba(0, 0, 0, 0.04)')
      }
    }
  }
}
