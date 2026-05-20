import type { Scene } from '../engine/types'
import type { SoundManager } from '../engine/SoundManager'
import type { SceneState, LetterShow } from './sceneState'
import { paintSky, paintSea, paintSand, HORIZON_Y_FAR } from '../rendering/world'
import { drawPlane, drawRing } from '../rendering/sprites'
import { paletteFor, fillRect, px, srand, rasterizeMessage, W, H } from '../rendering/palette'
import { lerp, easeOut, clamp01, drawMatTrapezoid, drawSeated, getNicknamePos } from './helpers'

// ---- buildLetterShow ------------------------------------------------

export const buildLetterShow = (message: string, opts: { fontSize?: number; renderScale?: number } = {}): LetterShow | null => {
  const fontSize = opts.fontSize ?? 24
  const renderScale = opts.renderScale ?? 1
  const raster = rasterizeMessage(message, { fontSize })
  if (!raster || !raster.grid) return null
  const { grid, width, height } = raster
  const lineHeight = fontSize + 4
  const lineCount = Math.min(2, Math.ceil(height / lineHeight))

  const scaledW = width * renderScale
  const scaledH = height * renderScale

  // Center text in the sky area (above horizon at y=175)
  const skyHeight = 175
  const offX = Math.round((W - scaledW) / 2)
  const offY = Math.max(4, Math.round((skyHeight - scaledH) / 2))

  const points: LetterShow['points'] = []
  const gridPoints: LetterShow['gridPoints'] = []

  for (let yy = 0; yy < height; yy++) {
    for (let xx = 0; xx < width; xx++) {
      if (grid[yy * width + xx]) {
        const line = yy < lineHeight ? 0 : 1
        const baseX = offX + xx * renderScale
        const baseY2 = offY + yy * renderScale
        for (let sy = 0; sy < renderScale; sy++) {
          for (let sx = 0; sx < renderScale; sx++) {
            points.push({ x: baseX + sx, y: baseY2 + sy, gridX: xx, gridY: yy, line })
          }
        }
        gridPoints.push({
          gx: xx, gy: yy, line,
          x: baseX + Math.floor(renderScale / 2),
          y: baseY2 + Math.floor(renderScale / 2),
        })
      }
    }
  }

  return {
    points, gridPoints, grid, width, height, lineHeight, lineCount,
    offsetX: offX, offsetY: offY, scale: renderScale,
    scaledWidth: scaledW, scaledHeight: scaledH,
  }
}

// ---- Firework burst helpers -----------------------------------------

interface Burst {
  cx: number
  cy: number
  t0: number
  dur: number
  maxR: number
  colors: [string, string, string]
}

const _getBursts = (show: LetterShow): Burst[] => {
  if (show._bursts) return show._bursts as Burst[]
  const ox = show.offsetX, oy = show.offsetY
  const sw = show.scaledWidth, sh = show.scaledHeight
  const palette: Array<[string, string, string]> = [
    ['#FFFFFF', '#FFD86B', '#FF7E5F'],
    ['#7AD7FF', '#FFFFFF', '#C99CFF'],
    ['#FFD86B', '#FF4FA0', '#FFFFFF'],
    ['#A8FF7A', '#7AD7FF', '#FFFFFF'],
    ['#FF7E5F', '#FFD86B', '#FFFFFF'],
    ['#C99CFF', '#FF4FA0', '#FFFFFF'],
  ]
  const pos: Array<[number, number]> = [
    [ox + sw * 0.22, oy + sh * 0.30],
    [ox + sw * 0.78, oy + sh * 0.22],
    [ox + sw * 0.50, oy + sh * 0.65],
    [ox + sw * 0.14, oy + sh * 0.78],
    [ox + sw * 0.85, oy + sh * 0.72],
    [ox + sw * 0.50, oy + sh * 0.10],
  ]
  const bursts: Burst[] = pos.map(([cx, cy], i) => ({
    cx: Math.round(cx),
    cy: Math.round(cy),
    t0: 0.02 + i * 0.085,
    dur: 0.34,
    maxR: 14 + (i % 3) * 3,
    colors: palette[i],
  }))
  show._bursts = bursts
  return bursts
}

const _drawRingDotted = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, dots: number): void => {
  for (let i = 0; i < dots; i++) {
    const a = (i / dots) * Math.PI * 2
    const xx = Math.round(cx + Math.cos(a) * r)
    const yy = Math.round(cy + Math.sin(a) * r)
    px(ctx, xx, yy, color)
  }
}

// ---- Draw modes -----------------------------------------------------

const paintContrail = (ctx: CanvasRenderingContext2D, _t: number, p: number, state: SceneState, show: LetterShow): void => {
  const palette = state.isDay ? (paletteFor(true) as typeof import('../rendering/palette').DAY) : (paletteFor(false) as typeof import('../rendering/palette').NIGHT)
  const lineCount = show.lineCount || 2
  const lineH = show.lineHeight
  const offY = show.offsetY
  const offX = show.offsetX
  const width = show.width
  const height = show.height
  const grid = show.grid
  const scale = show.scale || 2

  for (let line = 0; line < lineCount; line++) {
    const segStart = line / lineCount
    const segEnd = (line + 1) / lineCount
    const localP = clamp01((p - segStart) / (segEnd - segStart))
    if (localP <= 0) continue
    const yStart = line * lineH
    const yEnd = Math.min(height, yStart + lineH)
    const cursorX = Math.round(localP * width)

    for (let yy = yStart; yy < yEnd; yy++) {
      for (let xx = 0; xx < cursorX; xx++) {
        if (grid[yy * width + xx]) {
          const sx = offX + xx * scale
          const sy = offY + yy * scale
          fillRect(ctx, sx, sy, scale, scale, palette.contrail)
          if (((xx + yy * 13) % 7) === 0) {
            fillRect(ctx, sx, sy - 1, scale, 1, palette.contrailShade)
          }
        }
      }
    }

    if (localP < 1) {
      const planeX = offX + cursorX * scale - 5
      const planeY = offY + yStart * scale + Math.floor(lineH * scale / 2) - 2
      drawPlane(ctx, planeX, planeY,
        { body: palette.planeBody, wing: palette.planeWing })
    }
  }

}

const paintFirework = (ctx: CanvasRenderingContext2D, t: number, p: number, _state: SceneState, show: LetterShow): void => {
  const bursts = _getBursts(show)

  for (const b of bursts) {
    const localP = (p - b.t0) / b.dur
    if (localP <= -0.2 || localP > 1.4) continue

    if (localP > -0.18 && localP < 0) {
      const climb = (localP + 0.18) / 0.18
      const y = Math.round(lerp(H - 30, b.cy, climb))
      px(ctx, b.cx, y, '#FFD86B')
      px(ctx, b.cx, y + 1, '#FF7E5F')
      continue
    }
    if (localP < 0) continue

    if (localP < 0.10) {
      const flashR = Math.round((localP / 0.10) * 2)
      drawRing(ctx, b.cx, b.cy, flashR + 1, '#FFFFFF', 1)
      px(ctx, b.cx, b.cy, '#FFFFFF')
    }

    if (localP < 1.0) {
      for (let ri = 0; ri < 3; ri++) {
        const ringLag = ri * 0.08
        const ringP = (localP - ringLag) / (1 - ringLag)
        if (ringP < 0 || ringP > 1) continue
        const radius = easeOut(ringP) * b.maxR
        if (radius < 1) continue
        const alpha = 1 - ringP
        if (alpha < 0.18) continue
        drawRing(ctx, b.cx, b.cy, radius, b.colors[ri], 1)
        if (ri === 0 && ringP > 0.2 && ringP < 0.6) {
          _drawRingDotted(ctx, b.cx, b.cy, radius * 0.6, '#FFFFFF', 6)
        }
      }
    }

    if (localP > 0.55 && localP < 1.2) {
      const sparkP = (localP - 0.55) / 0.65
      const r = b.maxR * 0.7
      for (let s = 0; s < 6; s++) {
        const ang = (s / 6) * Math.PI * 2 + b.t0 * 13
        const dist = r * easeOut(sparkP)
        const sx = Math.round(b.cx + Math.cos(ang) * dist)
        const sy = Math.round(b.cy + Math.sin(ang) * dist + sparkP * sparkP * 6)
        if (sparkP < 0.9) px(ctx, sx, sy, b.colors[s % 3])
      }
    }
  }

  const revealStart = 0.50
  if (p > revealStart) {
    const scale = show.scale || 2
    const ox = show.offsetX, oy = show.offsetY
    const gridPts = show.gridPoints
    if (!show._gpAssigned) {
      for (const gp of gridPts) {
        let bestI = 0, bestD = Infinity
        for (let i = 0; i < bursts.length; i++) {
          const dx = gp.x - bursts[i].cx, dy = gp.y - bursts[i].cy
          const d = dx * dx + dy * dy
          if (d < bestD) { bestD = d; bestI = i }
        }
        gp._burst = bursts[bestI]
      }
      show._gpAssigned = true
    }

    for (let i = 0; i < gridPts.length; i++) {
      const gp = gridPts[i]
      const b = gp._burst as Burst
      const revealAt = b.t0 + b.dur * 0.55
      if (p < revealAt) continue
      const sx = ox + gp.gx * scale
      const sy = oy + gp.gy * scale
      const twinkle = ((t / 120) | 0 + i * 3) % 11 === 0
      fillRect(ctx, sx, sy, scale, scale, twinkle ? '#FFD86B' : '#FFFFFF')
    }
  }
}

const paintDrone = (ctx: CanvasRenderingContext2D, t: number, p: number, state: SceneState, show: LetterShow): void => {
  const pts = show.gridPoints
  const total = pts.length
  const scale = show.scale || 2
  const igniteWindow = 0.9
  const isDay = state.isDay

  for (let i = 0; i < total; i++) {
    const ignite = (i / total) * igniteWindow
    const local = p - ignite
    if (local < 0) continue
    const gp = pts[i]
    const sx = show.offsetX + gp.gx * scale
    const sy = show.offsetY + gp.gy * scale
    const pulse = Math.sin((t * 0.005) + i * 0.3) * 0.5 + 0.5
    const baseHi = isDay ? '#FFFFFF' : (gp.line === 0 ? '#7AD7FF' : '#FFD86B')
    const baseLo = isDay ? '#E3F0F8' : '#5670B0'
    fillRect(ctx, sx, sy, scale, scale, pulse > 0.5 ? baseHi : baseLo)
  }
}

const paintBalloon = (ctx: CanvasRenderingContext2D, _t: number, p: number, state: SceneState, show: LetterShow): void => {
  const palette = state.isDay ? (paletteFor(true) as typeof import('../rendering/palette').DAY) : (paletteFor(false) as typeof import('../rendering/palette').NIGHT)
  const pts = show.gridPoints
  const total = pts.length
  const scale = show.scale || 2
  const colors = ['#FF7E5F', '#FFD86B', '#7AD7FF', '#E07AAE', '#A8FF7A']
  const rise = 0.55
  const stagger = (1 - rise) / Math.max(1, total - 1)

  for (let i = 0; i < total; i++) {
    const start = i * stagger
    const local = (p - start) / rise
    if (local < 0) continue
    const gp = pts[i]
    const targetX = show.offsetX + gp.gx * scale
    const targetY = show.offsetY + gp.gy * scale
    const startY = H - 12
    const yy = Math.round(lerp(startY, targetY, easeOut(clamp01(local))))
    const c = colors[i % colors.length]
    fillRect(ctx, targetX, yy, scale, scale, c)
    if (local < 1) {
      for (let s = 1; s < 4; s++) {
        if (yy + scale + s < H) px(ctx, targetX + Math.floor(scale / 2), yy + scale + s, palette.planeBody)
      }
    }
  }

}

// ---- Buildup phase --------------------------------------------------

const paintBuildup = (ctx: CanvasRenderingContext2D, _t: number, p: number, state: SceneState, show: LetterShow): void => {
  const mode = state.mode
  if (mode === 'contrail' || (mode === 'auto' && state.isDay)) {
    const startX = -10
    const targetX = show.offsetX - 5
    const targetY = show.offsetY + Math.floor(show.lineHeight * show.scale / 2) - 2
    const planeX = lerp(startX, targetX, p)
    const palette = state.isDay ? (paletteFor(true) as typeof import('../rendering/palette').DAY) : (paletteFor(false) as typeof import('../rendering/palette').NIGHT)
    drawPlane(ctx, Math.round(planeX), Math.round(targetY),
      { body: palette.planeBody, wing: palette.planeWing })
  } else if (mode === 'firework' || (mode === 'auto' && !state.isDay)) {
    if (p > 0.4) {
      const climbT = (p - 0.4) / 0.6
      const y = Math.round(lerp(H - 30, show.offsetY + show.scaledHeight * 0.5, climbT))
      const x = Math.round(W / 2)
      px(ctx, x, y, '#FFD86B')
      px(ctx, x, y + 1, '#FF7E5F')
    }
  } else if (mode === 'drone') {
    const swarmY = Math.round(lerp(H - 20, 70, p))
    const r = srand(2027)
    for (let i = 0; i < 16; i++) {
      const dx = Math.round((r() - 0.5) * 30)
      const dy = Math.round(r() * 6)
      px(ctx, Math.round(W / 2 + dx), swarmY + dy, '#6E7AA0')
    }
  } else if (mode === 'balloon') {
    if (p > 0.3) {
      const yy = Math.round(lerp(H - 10, show.offsetY + show.scaledHeight, (p - 0.3) / 0.7))
      const palette = state.isDay ? (paletteFor(true) as typeof import('../rendering/palette').DAY) : (paletteFor(false) as typeof import('../rendering/palette').NIGHT)
      fillRect(ctx, W / 2 - 1, yy, 2, 2, '#FF7E5F')
      fillRect(ctx, W / 2 - 1, yy + 2, 2, 1, palette.planeBody)
    }
  }
}

// ---- Drawing phase --------------------------------------------------

const paintDrawing = (ctx: CanvasRenderingContext2D, t: number, p: number, state: SceneState, show: LetterShow): void => {
  const mode = state.mode
  if (mode === 'contrail' || (mode === 'auto' && state.isDay)) {
    paintContrail(ctx, t, p, state, show)
  } else if (mode === 'firework' || (mode === 'auto' && !state.isDay)) {
    paintFirework(ctx, t, p, state, show)
  } else if (mode === 'drone') {
    paintDrone(ctx, t, p, state, show)
  } else if (mode === 'balloon') {
    paintBalloon(ctx, t, p, state, show)
  }
}

// ---- paintSkyShow (shared with EndingScene) -------------------------

export const paintSkyShow = (ctx: CanvasRenderingContext2D, t: number, state: SceneState, sceneT: number, canvasWidth: number, canvasHeight: number): void => {
  const isDay = state.isDay
  const palette = paletteFor(isDay)
  const buildup = 3
  const drawDur = state.letterAnimDuration || 6

  const horizon = HORIZON_Y_FAR
  const seaEnd = horizon + 24

  paintSky(ctx, t, palette, horizon, {
    showSun: isDay, showMoon: !isDay,
    showStars: !isDay, showClouds: isDay,
  })
  paintSea(ctx, t, palette, horizon, seaEnd)
  paintSand(ctx, t, palette, seaEnd, canvasHeight, 1.0)

  const matCenterY = 232, matCenterX = canvasWidth / 2, matW = 64, matH = 22
  drawMatTrapezoid(ctx, matCenterX, matCenterY, matW, matH)
  const figScale = 2.0
  drawSeated(ctx, -1, matCenterX, matCenterY, figScale, {
    gender: state.companion.gender,
    hair: state.companion.hair,
    hairLength: state.companion.hairLength,
    shirt: state.companion.shirt,
    shirtSh: state.companion.shirtSh,
    pants: state.companion.pants,
    pantsSh: state.companion.pantsSh,
  })
  state.companionNicknamePos = { ...getNicknamePos(-1, matCenterX, matCenterY, figScale), visible: true }
  drawSeated(ctx, +1, matCenterX, matCenterY, figScale, {
    gender: state.you.gender,
    hair: state.you.hair,
    hairLength: state.you.hairLength,
    shirt: state.you.shirt,
    shirtSh: state.you.shirtSh,
    pants: state.you.pants,
    pantsSh: state.you.pantsSh,
  })
  state.nicknamePos = { ...getNicknamePos(+1, matCenterX, matCenterY, figScale), visible: true }

  const show = state.letterShow
  if (!show || !show.points.length) return

  if (sceneT < buildup) {
    paintBuildup(ctx, t, sceneT / buildup, state, show)
  } else {
    const drawProgress = clamp01((sceneT - buildup) / drawDur)
    paintDrawing(ctx, t, drawProgress, state, show)
  }
}

// ---- Scene class ----------------------------------------------------

interface SkyShowSceneConfig {
  sound: SoundManager
  state: SceneState
  onSkyEvent?: () => void
  onComplete: () => void
}

export class SkyShowScene implements Scene {
  id = 'skyshow' as const
  private elapsed = 0
  private totalTime = 0
  private completed = false
  private skyEventFired = false
  private config: SkyShowSceneConfig

  constructor(config: SkyShowSceneConfig) {
    this.config = config
  }

  enter = (): void => {
    this.elapsed = 0
    this.totalTime = 0
    this.completed = false
    this.skyEventFired = false
  }

  update = (dt: number): void => {
    const dtSec = dt / 1000
    this.elapsed += dtSec
    this.totalTime += dt
    const state = this.config.state
    const buildup = 3

    // Night firework: rocket starts climbing at buildup progress 0.4 (~1.2s)
    if (!this.skyEventFired && this.elapsed >= buildup * 0.4) {
      this.skyEventFired = true
      this.config.onSkyEvent?.()
    }

    const drawDur = state.letterAnimDuration || 6
    const totalDur = buildup + drawDur + 0.4
    if (this.elapsed >= totalDur && !this.completed) {
      this.completed = true
      this.config.onComplete()
    }
  }

  render = (ctx: CanvasRenderingContext2D, width: number, height: number): void => {
    paintSkyShow(ctx, this.totalTime, this.config.state, this.elapsed, width, height)
  }

  exit = (): void => {}
}
