import { drawGradientBand } from '../engine/Renderer'
import type { Palette } from './palette'

export const drawSky = (
  ctx: CanvasRenderingContext2D,
  width: number,
  _height: number,
  palette: Palette,
  horizonY: number,
) => {
  drawGradientBand(ctx, 0, 0, width, horizonY, palette.skyTop, palette.skyBottom)

  const glowHeight = 20
  drawGradientBand(
    ctx,
    0,
    horizonY - glowHeight,
    width,
    glowHeight,
    'transparent',
    palette.horizonGlow,
  )
}
