import { describe, it, expect, vi } from 'vitest'
import { GameLoop } from './GameLoop'

describe('GameLoop', () => {
  it('calls update and render on each frame', () => {
    const onUpdate = vi.fn()
    const onRender = vi.fn()
    const loop = new GameLoop(onUpdate, onRender)
    loop.tick(16)
    expect(onUpdate).toHaveBeenCalledWith(16)
    expect(onRender).toHaveBeenCalledTimes(1)
  })

  it('does not call callbacks when stopped', () => {
    const onUpdate = vi.fn()
    const onRender = vi.fn()
    const loop = new GameLoop(onUpdate, onRender)
    loop.stop()
    loop.tick(16)
    expect(onUpdate).not.toHaveBeenCalled()
    expect(onRender).not.toHaveBeenCalled()
  })
})
