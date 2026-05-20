import { describe, it, expect } from 'vitest'
import { encodeLetterParams, decodeLetterParams } from './urlParams'

const baseParams = {
  message: 'hello',
  companion: 'female' as const,
  hair: 'black' as const,
  hairLength: 'short' as const,
  you: 'female' as const,
  youHair: 'black' as const,
  youHairLength: 'short' as const,
  nickname: '',
  companionNickname: '',
}

describe('encodeLetterParams', () => {
  it('encodes all fields into query string', () => {
    const result = encodeLetterParams({
      ...baseParams,
      message: '사랑해요',
      time: 'night',
    })
    expect(result).toContain('message=%EC%82%AC%EB%9E%91%ED%95%B4%EC%9A%94')
    expect(result).toContain('time=night')
  })

  it('omits time when undefined', () => {
    const result = encodeLetterParams(baseParams)
    expect(result).not.toContain('time=')
  })

  it('omits hair when black (default)', () => {
    const result = encodeLetterParams(baseParams)
    expect(result).not.toContain('hair=')
  })

  it('includes hair when non-default', () => {
    const result = encodeLetterParams({ ...baseParams, hair: 'pink' })
    expect(result).toContain('hair=pink')
  })

  it('includes nickname when set', () => {
    const result = encodeLetterParams({ ...baseParams, nickname: '키로' })
    expect(result).toContain('nickname=%ED%82%A4%EB%A1%9C')
  })

  it('preserves newlines in message', () => {
    const result = encodeLetterParams({ ...baseParams, message: '사랑\n해요' })
    const decoded = decodeLetterParams(new URLSearchParams(result.slice(1)))
    expect(decoded?.message).toBe('사랑\n해요')
  })
})

describe('decodeLetterParams', () => {
  it('decodes valid params with defaults', () => {
    const params = new URLSearchParams('message=hello&companion=male')
    const result = decodeLetterParams(params)
    expect(result).toEqual({
      message: 'hello', companion: 'male', hair: 'black', hairLength: 'short',
      you: 'female', youHair: 'black', youHairLength: 'short', nickname: '', companionNickname: '', time: undefined,
    })
  })

  it('decodes all custom params', () => {
    const params = new URLSearchParams('message=hi&companion=female&hair=blonde&you=female&youHair=pink&nickname=test')
    const result = decodeLetterParams(params)
    expect(result?.you).toBe('female')
    expect(result?.youHair).toBe('pink')
    expect(result?.nickname).toBe('test')
  })

  it('returns null when message is missing', () => {
    const params = new URLSearchParams('companion=male')
    expect(decodeLetterParams(params)).toBeNull()
  })

  it('returns null when companion is invalid', () => {
    const params = new URLSearchParams('message=hi&companion=other')
    expect(decodeLetterParams(params)).toBeNull()
  })

  it('defaults hair to black when not provided', () => {
    const params = new URLSearchParams('message=hi&companion=female')
    const result = decodeLetterParams(params)
    expect(result?.hair).toBe('black')
  })
})
