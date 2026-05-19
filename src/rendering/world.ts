// ============================================================
// Letter Sea — shared world painter (sky, sea, sand, ambience)
// ============================================================

import { W, fillRect, px, gradientBands, srand } from './palette'
import { drawSun, drawMoon, drawCloud } from './sprites'

// Layout constants for the standing/walking view
// (sky top → horizon → sea → sand)
export const HORIZON_Y      = 122
export const SEA_END_Y      = 165
export const SAND_START_Y   = 165
// for 3rd-person final scene we shift horizon up so sky = 2/3
export const HORIZON_Y_FAR  = 175

// ---- Pre-generated star field (stable across frames) -------------

export interface StarDef {
  x: number
  y: number
  b: number
  twinkle: number
}

export const STARS: StarDef[] = []
;((): void => {
  const r = srand(31337)
  for (let i = 0; i < 70; i++) {
    STARS.push({
      x: Math.floor(r() * W),
      y: Math.floor(r() * 100),
      b: r() > 0.7 ? 1 : 0.5,
      twinkle: r() * Math.PI * 2,
    })
  }
})()

// ---- Pre-generated sea highlights --------------------------------

export interface SeaHighlight {
  x: number
  yOffset: number
  len: number
  phase: number
}

export const SEA_HIGHLIGHTS: SeaHighlight[] = []
;((): void => {
  const r = srand(7777)
  for (let i = 0; i < 30; i++) {
    SEA_HIGHLIGHTS.push({
      x: Math.floor(r() * W),
      yOffset: Math.floor(r() * 30),
      len: 1 + Math.floor(r() * 4),
      phase: r() * Math.PI * 2,
    })
  }
})()

// ---- Pre-generated sand grain pattern ----------------------------
// Stored as offsets we can scroll

export interface SandGrain {
  x: number  // 0..1 across width
  y: number  // 0..1 across sand band
  c: number  // shade picker
}

export const SAND_GRAINS: SandGrain[] = []
;((): void => {
  const r = srand(2024)
  for (let i = 0; i < 240; i++) {
    SAND_GRAINS.push({ x: r(), y: r(), c: r() })
  }
})()

// ---- Pre-generated cloud positions --------------------------------

export interface CloudDef {
  x: number
  y: number
  scale: number
}

export const CLOUDS: CloudDef[] = [
  { x: 10, y: 30,  scale: 1 },
  { x: 70, y: 18,  scale: 1 },
  { x: 95, y: 50,  scale: 1 },
  { x: 40, y: 60,  scale: 1 },
]

// ---- Palette shape (minimal subset used here) --------------------

export interface WorldPalette {
  skyTop: string
  skyMid: string
  skyHaze: string
  sunGlow: string
  cloud?: string
  cloudShade?: string
  seaFar: string
  seaNear: string
  seaCrest: string
  seaFoam: string
  sandFar: string
  sandMid: string
  sandNear: string
  sandDark: string
  sandWet: string
  horizonHaze: string
}

export interface PaintSkyOpts {
  showSun?: boolean
  showMoon?: boolean
  showStars?: boolean
  showClouds?: boolean
}

// -----------------------------------------------------------------
// SKY (with day/night handling).
// horizonY: row at which sea starts
// -----------------------------------------------------------------
export const paintSky = (
  ctx: CanvasRenderingContext2D,
  t: number,
  palette: WorldPalette,
  horizonY: number,
  opts: PaintSkyOpts = {},
): void => {
  const stops: [number, string][] = [
    [0,   palette.skyTop],
    [0.5, palette.skyMid],
    [1,   palette.skyHaze],
  ]
  gradientBands(ctx, 0, 0, W, horizonY, stops, 14)

  // sun or moon
  if (opts.showSun) {
    drawSun(ctx, 95, 35, 7, palette.sunGlow, '#FFF4C8')
    // soft halo loop intentionally omitted — keep clean pixel art
  }
  if (opts.showMoon) {
    drawMoon(ctx, 95, 28, 6)
  }

  // stars (night) — twinkling
  if (opts.showStars) {
    for (const s of STARS) {
      if (s.y > horizonY - 10) continue
      const phase = (t * 0.002 + s.twinkle) % (Math.PI * 2)
      const alpha = (Math.sin(phase) + 1) / 2
      if (alpha > 0.5) {
        px(ctx, s.x, s.y, s.b > 0.5 ? '#FFFFFF' : '#C8D3FF')
      }
    }
  }

  // clouds (day or night — different tint via palette)
  if (opts.showClouds) {
    for (const c of CLOUDS) {
      if (c.y < horizonY - 4) drawCloud(ctx, c.x, c.y, c.scale, palette)
    }
  }
}

// -----------------------------------------------------------------
// SEA — animated horizontal bands with crests
// -----------------------------------------------------------------
export const paintSea = (
  ctx: CanvasRenderingContext2D,
  t: number,
  palette: WorldPalette,
  horizonY: number,
  seaBottomY: number,
): void => {
  const seaH = seaBottomY - horizonY
  if (seaH <= 0) return

  // background — gradient far→near
  const stops: [number, string][] = [
    [0,    palette.horizonHaze],
    [0.25, palette.seaFar],
    [1,    palette.seaNear],
  ]
  gradientBands(ctx, 0, horizonY, W, seaH, stops, Math.max(4, seaH))

  // shimmering highlights — small dashes that drift
  const driftX = (t * 0.02) % W
  for (const h of SEA_HIGHLIGHTS) {
    const localY = horizonY + 2 + h.yOffset % Math.max(1, seaH - 4)
    if (localY >= seaBottomY) continue
    const xx = Math.round((h.x + driftX) % W)
    const flicker = (Math.sin(t * 0.005 + h.phase) + 1) / 2
    if (flicker > 0.55) {
      for (let k = 0; k < h.len; k++) {
        px(ctx, (xx + k) % W, localY, palette.seaCrest)
      }
    }
  }

  // foam crest line at far edge (horizon)
  fillRect(ctx, 0, horizonY, W, 1, palette.horizonHaze)
  // foam at sea/sand seam
  for (let x = 0; x < W; x++) {
    const wave =
      Math.sin((x + t * 0.04) * 0.4) * 1.5 +
      Math.sin((x + t * 0.02) * 0.13) * 1
    const yy = Math.round(seaBottomY - 1 + wave * 0.4)
    if (yy >= horizonY && yy < seaBottomY) {
      px(ctx, x, yy, palette.seaFoam)
    }
  }
}

// -----------------------------------------------------------------
// SAND — textured ground with scrolling grains (1st-person walk)
// scrollY: how far we've walked (0..1) — shifts grains toward viewer
// -----------------------------------------------------------------
export const paintSand = (
  ctx: CanvasRenderingContext2D,
  _t: number,
  palette: WorldPalette,
  sandTopY: number,
  sandBottomY: number,
  scrollY = 0,
): void => {
  const sandH = sandBottomY - sandTopY
  if (sandH <= 0) return

  // base gradient (far → near sand)
  const stops: [number, string][] = [
    [0,    palette.sandWet],   // wet line at top
    [0.05, palette.sandFar],
    [0.4,  palette.sandMid],
    [1,    palette.sandNear],
  ]
  gradientBands(ctx, 0, sandTopY, W, sandH, stops, sandH)

  // grains — scrolled by scrollY (loops). Some grains brighter, some darker.
  const off = (scrollY * sandH * 6) % sandH
  for (const g of SAND_GRAINS) {
    const x = Math.floor(g.x * W)
    const y = (g.y * sandH + off) % sandH
    const yy = Math.floor(sandTopY + y)
    // shade pick
    let c: string
    if (g.c < 0.3) c = palette.sandDark
    else if (g.c < 0.65) c = palette.sandFar
    else c = palette.sandWet
    // brighter grains stand out near (closer to viewer)
    if (g.c > 0.85) c = palette.sandFar
    px(ctx, x, yy, c)
  }

  // wet seam directly under the sea — darker
  fillRect(ctx, 0, sandTopY, W, 1, palette.sandWet)
  fillRect(ctx, 0, sandTopY + 1, W, 1, palette.sandWet)
}

// ---- Footprints accumulator --------------------------------------
// prints: world positions [x, y, life]

export interface Footprint {
  x: number
  y: number
}

export const paintFootprints = (
  ctx: CanvasRenderingContext2D,
  prints: Footprint[],
  palette: WorldPalette,
  sandTopY: number,
  sandBottomY: number,
): void => {
  const sandH = sandBottomY - sandTopY
  const sh = palette.sandDark
  for (const p of prints) {
    const yy = sandTopY + p.y * sandH
    if (yy < sandTopY || yy >= sandBottomY) continue
    fillRect(ctx, Math.round(p.x), Math.round(yy), 2, 1, sh)
    fillRect(ctx, Math.round(p.x), Math.round(yy + 1), 2, 1, sh)
  }
}
