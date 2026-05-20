import { describe, it, expect } from 'vitest'
import { encodeLetterParams, decodeLetterParams } from './urlParams'

const baseParams = {
  msg: 'hello',
  uGender: 'female' as const,
  uHair: 'black' as const,
  uHairLen: 'short' as const,
  uTop: 'white' as const,
  uBottom: 'blue' as const,
  uName: '',
  cGender: 'female' as const,
  cHair: 'black' as const,
  cHairLen: 'short' as const,
  cTop: 'white' as const,
  cBottom: 'blue' as const,
  cName: '',
}

describe('encodeLetterParams', () => {
  it('encodes required fields', () => {
    const result = encodeLetterParams(baseParams)
    expect(result).toContain('msg=hello')
    expect(result).toContain('uGender=female')
    expect(result).toContain('cGender=female')
  })

  it('omits default values', () => {
    const result = encodeLetterParams(baseParams)
    expect(result).not.toContain('uHair=')
    expect(result).not.toContain('cHair=')
    expect(result).not.toContain('uHairLen=')
    expect(result).not.toContain('uName=')
  })

  it('includes non-default values', () => {
    const result = encodeLetterParams({ ...baseParams, uHair: 'pink', cHairLen: 'long' })
    expect(result).toContain('uHair=pink')
    expect(result).toContain('cHairLen=long')
  })

  it('preserves newlines in message', () => {
    const result = encodeLetterParams({ ...baseParams, msg: '사랑\n해요' })
    const decoded = decodeLetterParams(new URLSearchParams(result.slice(1)))
    expect(decoded?.msg).toBe('사랑\n해요')
  })
})

describe('decodeLetterParams', () => {
  it('decodes with defaults', () => {
    const params = new URLSearchParams('msg=hello&uGender=female&cGender=male')
    const result = decodeLetterParams(params)
    expect(result).toEqual({
      msg: 'hello',
      uGender: 'female', uHair: 'black', uHairLen: 'short', uTop: 'white', uBottom: 'blue', uName: '',
      cGender: 'male', cHair: 'black', cHairLen: 'short', cTop: 'white', cBottom: 'blue', cName: '',
      time: undefined,
    })
  })

  it('returns null when msg is missing', () => {
    expect(decodeLetterParams(new URLSearchParams('uGender=female'))).toBeNull()
  })

  it('returns null for invalid gender', () => {
    expect(decodeLetterParams(new URLSearchParams('msg=hi&uGender=other&cGender=female'))).toBeNull()
  })
})
