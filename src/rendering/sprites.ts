// ============================================================
// Letter Sea — sprite drawing functions (cached + scalable)
// All drawn at logical pixel scale. ctx = 125x271 canvas.
// Companions are baked to offscreen sprite canvases so they can
// scale smoothly via ctx.drawImage (nearest neighbour).
// ============================================================

import { fillRect, px } from './palette'

// ---- sprite cache -----------------------------------------------

const _cache = new Map<string, HTMLCanvasElement>()

const _getOrBake = (
  key: string,
  w: number,
  h: number,
  paint: (c: CanvasRenderingContext2D) => void,
): HTMLCanvasElement => {
  let s = _cache.get(key)
  if (!s) {
    s = document.createElement('canvas')
    s.width = w
    s.height = h
    const c = s.getContext('2d')!
    c.imageSmoothingEnabled = false
    paint(c)
    _cache.set(key, s)
  }
  return s
}

const _drawSprite = (
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  x: number,
  y: number,
  scale: number,
  anchorX = 0,
): void => {
  ctx.imageSmoothingEnabled = false
  const w = Math.max(1, Math.round(sprite.width * scale))
  const h = Math.max(1, Math.round(sprite.height * scale))
  const ox = -Math.round(anchorX * scale)
  ctx.drawImage(sprite, Math.round(x) + ox, Math.round(y), w, h)
}

// ---- Raw painters (used by sprite baker) -------------------------
// (scale=1, fills at integer coords. anchor for seated companion is at sprite (ax,0).)

export interface HairOpts {
  hi: string
  lo: string
}

export interface CompanionOpts {
  gender?: 'male' | 'female'
  hair?: HairOpts
  hairLength?: 'short' | 'long'
  shirt?: string
  shirtSh?: string
  pants?: string
  pantsSh?: string
  scale?: number
}

export interface CompanionStandingOpts extends CompanionOpts {
  pants?: string
  pantsSh?: string
}

const _paintCompanion = (
  sctx: CanvasRenderingContext2D,
  ax: number,
  opts: Required<Pick<CompanionOpts, 'gender' | 'hair' | 'shirt' | 'shirtSh' | 'pants' | 'pantsSh'>> & { hairLength: 'short' | 'long' },
): void => {
  const { hair, gender, shirt, shirtSh, pants, pantsSh, hairLength } = opts
  const skin = '#F2C9A2'
  const dr = (rx: number, ry: number, rw: number, rh: number, c: string) => {
    sctx.fillStyle = c
    sctx.fillRect(ax + rx, ry, rw, rh)
  }
  // Head (back)
  dr(2, 0, 8, 1, hair.hi)
  dr(1, 1, 10, 1, hair.hi)
  dr(0, 2, 12, 5, hair.hi)
  if (gender === 'female' && hairLength === 'short') {
    // 여자 짧은머리 — row 8까지, 목 살짝 보임
    dr(0, 7, 12, 1, hair.lo)
    dr(1, 8, 10, 1, hair.hi)
    dr(3, 9, 6, 1, skin)
  } else if (gender === 'female' && hairLength === 'long') {
    // 여자 긴머리 — 등까지 흘러내림
    dr(0, 7, 12, 1, hair.hi)
    dr(0, 8, 12, 1, hair.hi)
  } else if (gender === 'male' && hairLength === 'short') {
    // 남자 짧은머리 — row 7에서 끝, 목 전부 보임
    dr(2, 7, 8, 1, hair.lo)
    dr(3, 8, 6, 1, skin)
  } else {
    // 남자 긴머리 — 목을 덮는 길이
    dr(0, 7, 12, 1, hair.hi)
    dr(1, 8, 10, 1, hair.hi)
    dr(2, 9, 8, 1, hair.lo)
  }
  // Shoulders/torso
  dr(0, 9, 12, 1, shirtSh)
  dr(-1, 10, 14, 5, shirt)
  dr(-1, 15, 14, 1, shirtSh)
  // Redraw hair over shirt for long styles
  if (gender === 'female' && hairLength === 'long') {
    dr(1, 9, 10, 4, hair.hi)
    dr(2, 13, 8, 2, hair.hi)
    dr(3, 15, 6, 1, hair.lo)
  } else if (gender === 'female' && hairLength === 'short') {
    // 여자 짧은머리 — 어깨선까지만 덮음
    dr(1, 9, 10, 2, hair.hi)
    dr(2, 11, 8, 1, hair.lo)
  } else if (gender === 'male' && hairLength === 'long') {
    // 남자 긴머리 — 목 덮는 부분 재그리기
    dr(2, 9, 8, 1, hair.lo)
  }
  // Lap into mat (pants color)
  dr(1, 16, 10, 3, pants)
  dr(1, 19, 10, 1, pantsSh)
}

const _paintCompanionStanding = (
  sctx: CanvasRenderingContext2D,
  opts: Required<Pick<CompanionStandingOpts, 'gender' | 'hair' | 'shirt' | 'shirtSh' | 'pants' | 'pantsSh'>>,
): void => {
  const { hair, gender, shirt, shirtSh, pants, pantsSh } = opts
  const skin = '#F2C9A2'
  const dr = (rx: number, ry: number, rw: number, rh: number, c: string) => {
    sctx.fillStyle = c
    sctx.fillRect(rx, ry, rw, rh)
  }
  // Head
  dr(1, 0, 4, 1, hair.hi)
  dr(0, 1, 6, 4, hair.hi)
  dr(0, 5, 6, 1, hair.lo)
  if (gender === 'female') {
    // Long hair flowing down
    dr(1, 6, 4, 3, hair.hi)
    dr(2, 9, 2, 2, hair.hi)
    dr(2, 11, 2, 1, hair.lo)
  } else {
    // Short hair — just the nape
    dr(1, 5, 4, 1, hair.lo)
    dr(2, 6, 2, 1, skin)
  }
  // Torso
  dr(0, 7, 6, 4, shirt)
  dr(0, 10, 6, 1, shirtSh)
  // Legs
  dr(0, 11, 3, 5, pants)
  dr(3, 11, 3, 5, pants)
  dr(0, 15, 3, 1, pantsSh)
  dr(3, 15, 3, 1, pantsSh)
}

// ---- Public draw functions ----------------------------------------

// Companion seated, back view. Anchor x = head's local 0 (which sits 2px into sprite).
export const drawCompanion = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts: CompanionOpts,
): void => {
  const gender = opts.gender ?? 'female'
  const hair = opts.hair ?? { hi: '#2C2018', lo: '#150E08' }
  const hairLength = opts.hairLength ?? (gender === 'female' ? 'long' : 'short')
  const shirt = opts.shirt ?? (gender === 'male' ? '#FFFFFF' : '#87CEEB')
  const shirtSh = opts.shirtSh ?? (gender === 'male' ? '#D0D0D0' : '#5FAACC')
  const pants = opts.pants ?? (gender === 'male' ? '#87CEEB' : '#4A90D9')
  const pantsSh = opts.pantsSh ?? (gender === 'male' ? '#5FAACC' : '#3070B0')
  const scale = opts.scale ?? 1
  const SW = 14, SH = 20, AX = 1
  const key = `cmp-${gender}-${hair.hi}-${hair.lo}-${hairLength}-${shirt}-${shirtSh}-${pants}-${pantsSh}`
  const sprite = _getOrBake(key, SW, SH, (sctx) => {
    _paintCompanion(sctx, AX, { gender, hair, hairLength, shirt, shirtSh, pants, pantsSh })
  })
  _drawSprite(ctx, sprite, x, y, scale, AX)
}

export const drawCompanionStanding = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts: CompanionStandingOpts,
): void => {
  const gender = opts.gender ?? 'female'
  const hair = opts.hair ?? { hi: '#2C2018', lo: '#150E08' }
  const shirt = opts.shirt ?? (gender === 'male' ? '#FFFFFF' : '#87CEEB')
  const shirtSh = opts.shirtSh ?? (gender === 'male' ? '#D0D0D0' : '#5FAACC')
  const pants = opts.pants ?? (gender === 'male' ? '#87CEEB' : '#4A90D9')
  const pantsSh = opts.pantsSh ?? (gender === 'male' ? '#5FAACC' : '#3070B0')
  const scale = opts.scale ?? 1
  const SW = 6, SH = 16
  const key = `csta-${gender}-${hair.hi}-${hair.lo}-${shirt}-${shirtSh}-${pants}-${pantsSh}`
  const sprite = _getOrBake(key, SW, SH, (sctx) => {
    _paintCompanionStanding(sctx, { gender, hair, shirt, shirtSh, pants, pantsSh })
  })
  _drawSprite(ctx, sprite, x, y, scale, 0)
}

// ---- Mat ----------------------------------------------------------

export const drawMat = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  _time: number,
): void => {
  const wBot = Math.round(w * 1.15)
  const xTop = Math.round(cx - w / 2)
  const xBot = Math.round(cx - wBot / 2)
  const stripe1 = '#C73E3E'
  const stripe2 = '#F0E2C0'
  const fringe = '#8E2828'
  for (let row = 0; row < h; row++) {
    const t = row / h
    const rowW = Math.round(w + (wBot - w) * t)
    const rowX = Math.round(cx - rowW / 2)
    const rowY = cy + row
    const c = (row % 2 === 0) ? stripe1 : stripe2
    fillRect(ctx, rowX, rowY, rowW, 1, c)
  }
  fillRect(ctx, xTop, cy - 1, w, 1, fringe)
  fillRect(ctx, xBot, cy + h, wBot, 1, fringe)
}

// ---- Plane --------------------------------------------------------

export interface PlaneOpts {
  body?: string
  wing?: string
}

export const drawPlane = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts: PlaneOpts = {},
): void => {
  const body = opts.body ?? '#3A2812'
  const wing = opts.wing ?? '#5A4128'
  const light = '#FFFFFF'
  fillRect(ctx, x, y + 1, 9, 2, body)
  fillRect(ctx, x + 9, y + 1, 1, 2, light)
  fillRect(ctx, x, y - 1, 2, 2, body)
  fillRect(ctx, x + 3, y, 5, 1, wing)
  fillRect(ctx, x + 3, y + 3, 5, 1, wing)
  fillRect(ctx, x + 7, y + 1, 1, 1, light)
}

// ---- Sun ----------------------------------------------------------

export const drawSun = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color = '#FBE4A1',
  glow = '#FFF4C8',
): void => {
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.sqrt(dx * dx + dy * dy)
      if (d <= r - 1) px(ctx, x + dx, y + dy, color)
      else if (d <= r) px(ctx, x + dx, y + dy, glow)
    }
  }
}

// ---- Moon ---------------------------------------------------------

export const drawMoon = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
): void => {
  const main = '#F5EFCD'
  const shade = '#D7CFA0'
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.sqrt(dx * dx + dy * dy)
      if (d <= r) px(ctx, x + dx, y + dy, main)
    }
  }
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.sqrt((dx - 2) * (dx - 2) + dy * dy)
      if (d <= r - 1) px(ctx, x + dx, y + dy, shade)
    }
  }
}

// ---- Down arrow ---------------------------------------------------

export interface ArrowOpts {
  color?: string
  shade?: string
}

export const drawDownArrow = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts: ArrowOpts = {},
): void => {
  const c = opts.color ?? '#FFFFFF'
  const sh = opts.shade ?? '#222'
  fillRect(ctx, x + 3, y, 1, 6, c)
  fillRect(ctx, x + 1, y + 5, 5, 1, c)
  fillRect(ctx, x + 2, y + 6, 3, 1, c)
  fillRect(ctx, x + 3, y + 7, 1, 1, c)
  fillRect(ctx, x + 1, y + 9, 5, 1, sh)
}

// ---- Cloud --------------------------------------------------------

export interface CloudPalette {
  cloud?: string
  cloudShade?: string
}

export const drawCloud = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  palette: CloudPalette,
): void => {
  const c = palette.cloud ?? '#FFFFFF'
  const sh = palette.cloudShade ?? '#D7E6F0'
  fillRect(ctx, x + 1, y + 3 * scale, 9 * scale, scale, sh)
  fillRect(ctx, x + 1, y + scale, 9 * scale, 2 * scale, c)
  fillRect(ctx, x + 2, y, 3 * scale, scale, c)
  fillRect(ctx, x + 5, y - scale, 3 * scale, scale, c)
}

// ---- Footprint ----------------------------------------------------

export interface FootprintPalette {
  sandDark?: string
}

export const drawFootprint = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  palette: FootprintPalette,
  left = true,
): void => {
  const sh = palette.sandDark ?? '#8D6932'
  fillRect(ctx, x, y, 2, 1, sh)
  fillRect(ctx, x, y + 1, 2, 1, sh)
  if (left) fillRect(ctx, x - 1, y - 1, 1, 1, sh)
  else fillRect(ctx, x + 2, y - 1, 1, 1, sh)
}

// ---- Firework ring ------------------------------------------------
// Draw a hollow ring of pixels at center (cx,cy) with radius r (float).
// ringWidth: thickness in px. color: the pixel colour.

export const drawRing = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  ringWidth = 1,
): void => {
  if (r <= 0) return
  // bresenham-ish circle sampling
  const steps = Math.max(8, Math.floor(r * Math.PI * 2))
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2
    for (let w = 0; w < ringWidth; w++) {
      const rr = r - w * 0.5
      const xx = Math.round(cx + Math.cos(a) * rr)
      const yy = Math.round(cy + Math.sin(a) * rr)
      px(ctx, xx, yy, color)
    }
  }
}
