import { drawPixelRect } from '../engine/Renderer'
import type { Companion } from '../types'
import type { Palette } from './palette'

const P = 4 // pixel size for pixel art

export const drawMat = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  palette: Palette,
) => {
  const matW = P * 16
  const matH = P * 8
  drawPixelRect(ctx, x, y, matW, matH, palette.matColor)

  for (let i = 0; i < matW; i += P * 4) {
    drawPixelRect(ctx, x + i, y, P * 2, matH, palette.matStripe)
  }
}

export const drawSittingCharacter = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  companion: Companion | 'self',
) => {
  const headColor = '#f5c6a0'
  drawPixelRect(ctx, x + P, y - P * 6, P * 3, P * 3, headColor)

  const hairColor = companion === 'female' ? '#4a3020' : '#2a2020'
  drawPixelRect(ctx, x, y - P * 7, P * 5, P * 2, hairColor)
  if (companion === 'female') {
    drawPixelRect(ctx, x - P, y - P * 6, P, P * 4, hairColor)
    drawPixelRect(ctx, x + P * 5, y - P * 6, P, P * 4, hairColor)
  }

  const bodyColor = companion === 'self' ? '#4a7ab5' : '#d4657a'
  drawPixelRect(ctx, x, y - P * 3, P * 5, P * 3, bodyColor)
}

export const drawWalkingFeet = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  walkProgress: number,
) => {
  const footColor = '#5a4a3a'
  const footW = P * 4
  const footH = P * 2
  const centerX = width / 2

  const step = Math.sin(walkProgress * 8) * P * 3
  const leftX = centerX - P * 6
  const rightX = centerX + P * 2
  const baseY = height - P * 4

  drawPixelRect(ctx, leftX, baseY + step, footW, footH, footColor)
  drawPixelRect(ctx, rightX, baseY - step, footW, footH, footColor)
}
