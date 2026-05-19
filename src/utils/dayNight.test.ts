import { describe, it, expect, vi } from 'vitest'
import { detectTimeOfDay } from './dayNight'

describe('detectTimeOfDay', () => {
  it('returns day for 10am', () => {
    vi.setSystemTime(new Date('2026-05-20T10:00:00'))
    expect(detectTimeOfDay()).toBe('day')
    vi.useRealTimers()
  })

  it('returns night for 10pm', () => {
    vi.setSystemTime(new Date('2026-05-20T22:00:00'))
    expect(detectTimeOfDay()).toBe('night')
    vi.useRealTimers()
  })

  it('returns night for 5am', () => {
    vi.setSystemTime(new Date('2026-05-20T05:00:00'))
    expect(detectTimeOfDay()).toBe('night')
    vi.useRealTimers()
  })

  it('returns day for 6am', () => {
    vi.setSystemTime(new Date('2026-05-20T06:00:00'))
    expect(detectTimeOfDay()).toBe('day')
    vi.useRealTimers()
  })

  it('returns day for 6pm (hour 18, boundary is 19)', () => {
    vi.setSystemTime(new Date('2026-05-20T18:00:00'))
    expect(detectTimeOfDay()).toBe('day')
    vi.useRealTimers()
  })

  it('returns night for 7pm', () => {
    vi.setSystemTime(new Date('2026-05-20T19:00:00'))
    expect(detectTimeOfDay()).toBe('night')
    vi.useRealTimers()
  })
})
