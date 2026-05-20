import { fillRect } from '../rendering/palette'
import { drawCompanion } from '../rendering/sprites'
import type { CompanionOpts } from '../rendering/sprites'

// ---- Math helpers ------------------------------------------------

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

export const easeInOut = (t: number): number =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2

export const easeOut = (t: number): number => 1 - Math.pow(1 - t, 3)

export const clamp01 = (x: number): number => Math.max(0, Math.min(1, x))

// ---- Seated figure constants -------------------------------------

// SEAT_OFFSET: visual distance of each figure from mat center (horizontal)
// HEAD_OFFSET: how far above mat top the head sits, in sprite units (scaled)
// SPRITE_HALF: sprite content visual center offset from anchor
export const SEAT_OFFSET = 13
export const HEAD_OFFSET = 16
export const SPRITE_HALF = 5

// ---- Shared seated-figure positioning ----------------------------

export const drawSeated = (
  ctx: CanvasRenderingContext2D,
  side: number,
  matCenterX: number,
  matCenterY: number,
  scale: number,
  opts: CompanionOpts,
): void => {
  const x = Math.round(matCenterX + side * SEAT_OFFSET - SPRITE_HALF * scale)
  const y = Math.round(matCenterY - HEAD_OFFSET * scale)
  drawCompanion(ctx, x, y, { ...opts, scale })
}

/** Draw nickname text above a seated character */
export const drawNickname = (
  ctx: CanvasRenderingContext2D,
  name: string,
  side: number,
  matCenterX: number,
  matCenterY: number,
  scale: number,
): void => {
  if (!name) return
  const x = Math.round(matCenterX + side * SEAT_OFFSET)
  const y = Math.round(matCenterY - HEAD_OFFSET * scale - 6 * scale)
  ctx.font = "5px 'Gowun Dodum', sans-serif"
  ctx.textAlign = 'center'
  ctx.textBaseline = 'bottom'
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.5)'
  ctx.fillText(name, x + 0.5, y + 0.5)
  // Text
  ctx.fillStyle = '#FFFFFF'
  ctx.fillText(name, x, y)
}

// ---- Trapezoid mat -----------------------------------------------
// Trapezoid mat (front-bottom wider) with checkered stripes

export const drawMatTrapezoid = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
): void => {
  const wBot = Math.round(w * 1.18)
  const stripe1 = '#C73E3E'
  const stripe2 = '#F0E2C0'
  const fringe = '#6D1D1D'

  for (let row = 0; row < h; row++) {
    const t2 = row / Math.max(1, h - 1)
    const rowW = Math.round(w + (wBot - w) * t2)
    const rowX = Math.round(cx - rowW / 2)
    const rowY = cy + row
    const c = (row % 2 === 0) ? stripe1 : stripe2
    fillRect(ctx, rowX, rowY, rowW, 1, c)
  }
  // top edge (back of mat, narrower)
  fillRect(ctx, Math.round(cx - w / 2), cy - 1, w, 1, fringe)
  // bottom edge (front, wider)
  fillRect(ctx, Math.round(cx - wBot / 2), cy + h, wBot, 1, fringe)
  // shadow under mat
  if (h > 8) {
    fillRect(ctx, Math.round(cx - wBot / 2 + 1), cy + h + 1, wBot - 2, 1, 'rgba(0,0,0,0.18)')
  }
}
