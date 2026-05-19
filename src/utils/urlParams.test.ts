import { describe, it, expect } from 'vitest'
import { encodeLetterParams, decodeLetterParams } from './urlParams'

describe('encodeLetterParams', () => {
  it('encodes all fields into query string', () => {
    const result = encodeLetterParams({
      message: '사랑해요',
      companion: 'female',
      hair: 'black',
      time: 'night',
    })
    expect(result).toBe('?message=%EC%82%AC%EB%9E%91%ED%95%B4%EC%9A%94&companion=female&time=night')
  })

  it('omits time when undefined', () => {
    const result = encodeLetterParams({
      message: 'hello',
      companion: 'male',
      hair: 'black',
    })
    expect(result).toBe('?message=hello&companion=male')
  })

  it('omits hair when black (default)', () => {
    const result = encodeLetterParams({
      message: 'hello',
      companion: 'female',
      hair: 'black',
    })
    expect(result).toBe('?message=hello&companion=female')
  })

  it('includes hair when non-default', () => {
    const result = encodeLetterParams({
      message: 'hello',
      companion: 'female',
      hair: 'pink',
    })
    expect(result).toBe('?message=hello&companion=female&hair=pink')
  })

  it('preserves newlines in message', () => {
    const result = encodeLetterParams({
      message: '사랑\n해요',
      companion: 'female',
      hair: 'black',
    })
    const decoded = decodeLetterParams(new URLSearchParams(result.slice(1)))
    expect(decoded?.message).toBe('사랑\n해요')
  })
})

describe('decodeLetterParams', () => {
  it('decodes valid params', () => {
    const params = new URLSearchParams('message=hello&companion=male&time=day')
    const result = decodeLetterParams(params)
    expect(result).toEqual({ message: 'hello', companion: 'male', hair: 'black', time: 'day' })
  })

  it('decodes custom hair color', () => {
    const params = new URLSearchParams('message=hello&companion=female&hair=blonde')
    const result = decodeLetterParams(params)
    expect(result).toEqual({ message: 'hello', companion: 'female', hair: 'blonde', time: undefined })
  })

  it('returns null when message is missing', () => {
    const params = new URLSearchParams('companion=male')
    expect(decodeLetterParams(params)).toBeNull()
  })

  it('returns null when companion is invalid', () => {
    const params = new URLSearchParams('message=hi&companion=other')
    expect(decodeLetterParams(params)).toBeNull()
  })

  it('returns null when hair is invalid', () => {
    const params = new URLSearchParams('message=hi&companion=female&hair=purple')
    expect(decodeLetterParams(params)).toBeNull()
  })

  it('defaults time to undefined when not provided', () => {
    const params = new URLSearchParams('message=hi&companion=female')
    const result = decodeLetterParams(params)
    expect(result?.time).toBeUndefined()
  })

  it('defaults hair to black when not provided', () => {
    const params = new URLSearchParams('message=hi&companion=female')
    const result = decodeLetterParams(params)
    expect(result?.hair).toBe('black')
  })
})
