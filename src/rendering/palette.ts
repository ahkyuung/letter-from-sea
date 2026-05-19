// ============================================================
// Letter Sea — palettes + pixel art helpers
// ============================================================

export { HAIR_COLORS } from '../types'

export const W = 125  // logical canvas width  (375 / 3)
export const H = 271  // logical canvas height (812 / 3, rounded)

// ---- DAY palette ---------------------------------------------------
export const DAY = {
  skyTop:        '#8FC9F0',
  skyMid:        '#B6DBF2',
  skyHaze:       '#E3F0F8',
  sunGlow:       '#FBE4A1',
  cloud:         '#FFFFFF',
  cloudShade:    '#D7E6F0',
  seaFar:        '#3F8FBF',
  seaNear:       '#2E6E97',
  seaCrest:      '#BFE2F4',
  seaFoam:       '#FFFFFF',
  sandFar:       '#E9D198',
  sandMid:       '#D6B775',
  sandNear:      '#C3A05D',
  sandDark:      '#8D6932',
  sandWet:       '#9E7C40',
  horizonHaze:   '#CFE7F0',
  contrail:      '#FFFFFF',
  contrailShade: '#D7E6F0',
  planeBody:     '#3A2812',
  planeWing:     '#5A4128',
}

// ---- NIGHT palette -------------------------------------------------
export const NIGHT = {
  skyTop:        '#0A1530',
  skyMid:        '#16234A',
  skyHaze:       '#22305A',
  sunGlow:       '#3E4B85',    // moon glow
  cloud:         '#2D3868',
  cloudShade:    '#1A2348',
  seaFar:        '#0E1E3A',
  seaNear:       '#091428',
  seaCrest:      '#324A78',
  seaFoam:       '#9FB3D8',
  sandFar:       '#6A5A3E',
  sandMid:       '#5A4A30',
  sandNear:      '#473921',
  sandDark:      '#241808',
  sandWet:       '#33271B',
  horizonHaze:   '#2A3868',
  contrail:      '#FFFFFF',
  contrailShade: '#D7E6F0',
  planeBody:     '#0A0A0A',
  planeWing:     '#1A1A1A',
  star:          '#F5EFCD',
  moon:          '#F5EFCD',
  moonShade:     '#D7CFA0',
  fireworkColors: ['#FFD86B', '#FF7E5F', '#FF4FA0', '#7AD7FF', '#A8FF7A', '#FFFFFF', '#C99CFF'],
}

export type DayPalette = typeof DAY
export type NightPalette = typeof NIGHT
export type Palette = DayPalette | NightPalette

// ---- canvas helpers -----------------------------------------------

export const fillRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string,
): void => {
  ctx.fillStyle = c
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

export const px = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  c: string,
): void => {
  ctx.fillStyle = c
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1)
}

// Vertical gradient via discrete bands (preserves pixel feel)
export const gradientBands = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  stops: [number, string][],
  bands = 12,
): void => {
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1)
    const c = pickStopColor(stops, t)
    const yy = Math.round(y + (h * i) / bands)
    const hh = Math.round(y + (h * (i + 1)) / bands) - yy
    ctx.fillStyle = c
    ctx.fillRect(x, yy, w, hh)
  }
}

export const pickStopColor = (stops: [number, string][], t: number): string => {
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, ca] = stops[i]
    const [b, cb] = stops[i + 1]
    if (t >= a && t <= b) {
      const u = (t - a) / (b - a || 1)
      return mixHex(ca, cb, u)
    }
  }
  return stops[stops.length - 1][1]
}

export const mixHex = (a: string, b: string, t: number): string => {
  const pa = hex2(a)
  const pb = hex2(b)
  const r = Math.round(pa[0] + (pb[0] - pa[0]) * t)
  const g = Math.round(pa[1] + (pb[1] - pa[1]) * t)
  const bl = Math.round(pa[2] + (pb[2] - pa[2]) * t)
  return `rgb(${r},${g},${bl})`
}

export const hex2 = (h: string): [number, number, number] => {
  const m = h.replace('#', '')
  return [
    parseInt(m.slice(0, 2), 16),
    parseInt(m.slice(2, 4), 16),
    parseInt(m.slice(4, 6), 16),
  ]
}

// Stable pseudo-random — same noise every frame for stable star fields, etc.
export const srand = (seed: number): (() => number) => {
  let s = seed | 0
  return () => {
    s = (s * 1664525 + 1013904223) | 0
    return ((s >>> 0) % 100000) / 100000
  }
}

// ---- Text → pixel grid (via offscreen canvas using Galmuri) -------
// Returns Uint8Array grid plus width/height. 1 = lit pixel, 0 = empty.
// Caller chooses font size; Galmuri renders crisp at integer multiples of 11.

let _offCanvas: HTMLCanvasElement | null = null
let _offCtx: CanvasRenderingContext2D | null = null

const _ensureOff = (): CanvasRenderingContext2D => {
  if (!_offCanvas) {
    _offCanvas = document.createElement('canvas')
    _offCanvas.width = 200
    _offCanvas.height = 80
    _offCtx = _offCanvas.getContext('2d', { willReadFrequently: true })
  }
  return _offCtx!
}

export interface RasterResult {
  grid: Uint8Array
  width: number
  height: number
}

export const rasterizeMessage = (
  message: string,
  opts: { fontSize?: number; lineHeight?: number } = {},
): RasterResult | null => {
  const fontSize = opts.fontSize ?? 11       // Galmuri native: 11
  const lineHeight = opts.lineHeight ?? fontSize + 2
  const lines = (message || '').split('\n').slice(0, 2).map(s => s.slice(0, 4))
  if (!lines.length || lines.every(l => !l)) return null

  const ctx = _ensureOff()
  // Measure widest line first (pad canvas)
  ctx.font = `${fontSize}px Galmuri11Bold, Galmuri11, monospace`
  ctx.textBaseline = 'top'
  const widths = lines.map(l => Math.ceil(ctx.measureText(l).width))
  const maxW = Math.max(...widths, fontSize)
  const totalW = maxW + 4
  const totalH = lineHeight * lines.length + 2

  if (_offCanvas!.width < totalW) _offCanvas!.width = totalW
  if (_offCanvas!.height < totalH) _offCanvas!.height = totalH

  ctx.clearRect(0, 0, _offCanvas!.width, _offCanvas!.height)
  ctx.fillStyle = '#fff'
  ctx.font = `${fontSize}px Galmuri11Bold, Galmuri11, monospace`
  ctx.textBaseline = 'top'
  ctx.textAlign = 'center'

  lines.forEach((line, i) => {
    ctx.fillText(line, totalW / 2, i * lineHeight + 1)
  })

  const img = ctx.getImageData(0, 0, totalW, totalH)
  const grid = new Uint8Array(totalW * totalH)
  for (let y = 0; y < totalH; y++) {
    for (let x = 0; x < totalW; x++) {
      const idx = (y * totalW + x) * 4
      // any non-zero alpha → lit
      grid[y * totalW + x] = img.data[idx + 3] > 128 ? 1 : 0
    }
  }
  return { grid, width: totalW, height: totalH }
}

// Collect lit-pixel coordinates from a raster, optionally scaled
export const gridPoints = (
  raster: RasterResult | null,
  scale = 1,
): [number, number][] => {
  if (!raster) return []
  const out: [number, number][] = []
  const { grid, width, height } = raster
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (grid[y * width + x]) {
        out.push([x * scale, y * scale])
      }
    }
  }
  return out
}

export const paletteFor = (isDay: boolean): typeof DAY | typeof NIGHT =>
  isDay ? DAY : NIGHT
