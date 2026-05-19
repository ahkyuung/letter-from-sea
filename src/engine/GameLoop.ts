export class GameLoop {
  private running = true
  private rafId = 0
  private lastTime = 0
  private onUpdate: (dt: number) => void
  private onRender: () => void

  constructor(onUpdate: (dt: number) => void, onRender: () => void) {
    this.onUpdate = onUpdate
    this.onRender = onRender
  }

  start = () => {
    this.running = true
    this.lastTime = performance.now()
    this.rafId = requestAnimationFrame(this.frame)
  }

  stop = () => {
    this.running = false
    cancelAnimationFrame(this.rafId)
  }

  tick = (dt: number) => {
    if (!this.running) return
    this.onUpdate(dt)
    this.onRender()
  }

  private frame = (now: number) => {
    if (!this.running) return
    const dt = now - this.lastTime
    this.lastTime = now
    this.tick(dt)
    this.rafId = requestAnimationFrame(this.frame)
  }
}
