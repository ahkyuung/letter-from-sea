import { describe, it, expect, vi } from 'vitest'
import { SceneManager } from './SceneManager'
import type { Scene } from './types'

const createMockScene = (id: string): Scene => ({
  id: id as Scene['id'],
  enter: vi.fn(),
  update: vi.fn(),
  render: vi.fn(),
  exit: vi.fn(),
})

describe('SceneManager', () => {
  it('starts with no active scene', () => {
    const manager = new SceneManager()
    expect(manager.activeScene).toBeNull()
  })

  it('transitions to a scene and calls enter', () => {
    const manager = new SceneManager()
    const scene = createMockScene('walking')
    manager.register(scene)
    manager.transitionTo('walking')
    expect(manager.activeScene?.id).toBe('walking')
    expect(scene.enter).toHaveBeenCalledTimes(1)
  })

  it('calls exit on previous scene when transitioning', () => {
    const manager = new SceneManager()
    const scene1 = createMockScene('walking')
    const scene2 = createMockScene('sit')
    manager.register(scene1)
    manager.register(scene2)
    manager.transitionTo('walking')
    manager.transitionTo('sit')
    expect(scene1.exit).toHaveBeenCalledTimes(1)
    expect(scene2.enter).toHaveBeenCalledTimes(1)
  })

  it('delegates update and render to active scene', () => {
    const manager = new SceneManager()
    const scene = createMockScene('walking')
    manager.register(scene)
    manager.transitionTo('walking')
    const ctx = {} as CanvasRenderingContext2D
    manager.update(16)
    manager.render(ctx, 400, 800)
    expect(scene.update).toHaveBeenCalledWith(16)
    expect(scene.render).toHaveBeenCalledWith(ctx, 400, 800)
  })
})
