import { drawPixelRect } from '../engine/Renderer'
import type { Point } from './textPath'

const P = 3

interface ContrailState {
  paths: Point[][]
  progress: number
  totalPoints: number
}

export const createContrailState = (paths: Point[][]): ContrailState => {
  const totalPoints = paths.reduce((sum, p) => sum + p.length, 0)
  return { paths, progress: 0, totalPoints }
}

export const updateContrail = (state: ContrailState, dt: number, durationMs: number) => {
  state.progress = Math.min(state.progress + dt / durationMs, 1)
}

export const drawContrail = (
  ctx: CanvasRenderingContext2D,
  state: ContrailState,
  offsetX: number,
  offsetY: number,
) => {
  const visiblePoints = Math.floor(state.progress * state.totalPoints)
  let drawn = 0
  let lastPoint: Point | null = null

  for (const path of state.paths) {
    for (const point of path) {
      if (drawn >= visiblePoints) break

      const x = offsetX + point.x
      const y = offsetY + point.y
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'
      ctx.fillRect(Math.floor(x), Math.floor(y), P, P)

      if (drawn < visiblePoints - 5) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'
        ctx.fillRect(Math.floor(x), Math.floor(y), P + 1, P + 1)
      }

      lastPoint = { x, y }
      drawn++
    }
    if (drawn >= visiblePoints) break
  }

  if (lastPoint && state.progress < 1) {
    drawAirplane(ctx, lastPoint.x, lastPoint.y)
  }
}

const drawAirplane = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
  const color = '#ffffff'
  drawPixelRect(ctx, x - P * 2, y - P, P * 5, P * 2, color)
  drawPixelRect(ctx, x - P, y - P * 3, P * 2, P * 6, color)
  drawPixelRect(ctx, x - P * 3, y - P * 2, P * 2, P * 4, '#dddddd')
}

export const isContrailComplete = (state: ContrailState): boolean =>
  state.progress >= 1
