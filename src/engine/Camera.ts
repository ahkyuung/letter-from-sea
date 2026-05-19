const easeInOut = (t: number): number =>
  t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2

export class Camera {
  x: number
  y: number
  zoom: number

  private startX = 0
  private startY = 0
  private startZoom = 1
  private targetX = 0
  private targetY = 0
  private targetZoom = 1
  private elapsed = 0
  private duration = 0
  private transitioning = false

  constructor(x: number, y: number, zoom: number) {
    this.x = x
    this.y = y
    this.zoom = zoom
  }

  setTarget = (x: number, y: number, zoom: number, durationMs = 1000) => {
    this.startX = this.x
    this.startY = this.y
    this.startZoom = this.zoom
    this.targetX = x
    this.targetY = y
    this.targetZoom = zoom
    this.duration = durationMs
    this.elapsed = 0
    this.transitioning = true
  }

  update = (dt: number) => {
    if (!this.transitioning) return
    this.elapsed += dt
    const t = Math.min(this.elapsed / this.duration, 1)
    const e = easeInOut(t)
    this.x = this.startX + (this.targetX - this.startX) * e
    this.y = this.startY + (this.targetY - this.startY) * e
    this.zoom = this.startZoom + (this.targetZoom - this.startZoom) * e
    if (t >= 1) this.transitioning = false
  }

  get isTransitioning(): boolean {
    return this.transitioning
  }

  applyTransform = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.save()
    ctx.translate(width / 2, height / 2)
    ctx.scale(this.zoom, this.zoom)
    ctx.translate(-this.x - width / 2, -this.y - height / 2)
  }
}
