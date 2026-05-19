import { describe, it, expect } from 'vitest'
import { Camera } from './Camera'

describe('Camera', () => {
  it('starts at initial position', () => {
    const cam = new Camera(0, 0, 1)
    expect(cam.x).toBe(0)
    expect(cam.y).toBe(0)
    expect(cam.zoom).toBe(1)
  })

  it('lerps toward target position', () => {
    const cam = new Camera(0, 0, 1)
    cam.setTarget(100, 200, 2)
    cam.update(500) // halfway through 1s transition
    expect(cam.x).toBeGreaterThan(0)
    expect(cam.x).toBeLessThan(100)
  })

  it('reaches target at end of duration', () => {
    const cam = new Camera(0, 0, 1)
    cam.setTarget(100, 200, 2)
    cam.update(1000)
    expect(cam.x).toBeCloseTo(100)
    expect(cam.y).toBeCloseTo(200)
    expect(cam.zoom).toBeCloseTo(2)
  })
})
