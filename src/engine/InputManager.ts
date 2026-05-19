const FORWARD_KEYS = ['w', 'W', 'ArrowUp']

export class InputManager {
  private keys = new Set<string>()
  private touchActive = false

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys.add(e.key)
  }

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key)
  }

  attach = () => {
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
  }

  detach = () => {
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    this.keys.clear()
    this.touchActive = false
  }

  isPressed = (key: string): boolean => this.keys.has(key)

  isForwardHeld = (): boolean =>
    FORWARD_KEYS.some((k) => this.keys.has(k)) || this.touchActive

  setTouchActive = (active: boolean) => {
    this.touchActive = active
  }
}
