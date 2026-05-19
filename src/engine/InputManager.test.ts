import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { InputManager } from './InputManager'

describe('InputManager', () => {
  let manager: InputManager

  beforeEach(() => {
    manager = new InputManager()
    manager.attach()
  })

  afterEach(() => {
    manager.detach()
  })

  it('tracks key pressed state', () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w' }))
    expect(manager.isPressed('w')).toBe(true)
    window.dispatchEvent(new KeyboardEvent('keyup', { key: 'w' }))
    expect(manager.isPressed('w')).toBe(false)
  })

  it('tracks ArrowUp as forward', () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }))
    expect(manager.isForwardHeld()).toBe(true)
  })

  it('tracks W as forward', () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w' }))
    expect(manager.isForwardHeld()).toBe(true)
  })

  it('tracks touch as forward', () => {
    manager.setTouchActive(true)
    expect(manager.isForwardHeld()).toBe(true)
    manager.setTouchActive(false)
    expect(manager.isForwardHeld()).toBe(false)
  })
})
