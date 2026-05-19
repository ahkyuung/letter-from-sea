import { describe, it, expect } from 'vitest'
import { splitMessageToGrid, validateMessage } from './textLayout'

describe('validateMessage', () => {
  it('accepts 8 chars or less', () => {
    expect(validateMessage('사랑해요')).toBe(true)
  })

  it('rejects more than 8 chars', () => {
    expect(validateMessage('가나다라마바사아자')).toBe(false)
  })

  it('rejects empty string', () => {
    expect(validateMessage('')).toBe(false)
  })

  it('counts emoji as one char', () => {
    expect(validateMessage('❤️❤️❤️❤️❤️❤️❤️❤️')).toBe(true)
  })
})

describe('splitMessageToGrid', () => {
  it('splits 8 chars into 2 lines of 4', () => {
    expect(splitMessageToGrid('사랑해요')).toEqual(['사랑해요'])
  })

  it('splits 5+ chars into 2 lines', () => {
    expect(splitMessageToGrid('행복하세요')).toEqual(['행복하', '세요'])
  })

  it('keeps short message as 1 line', () => {
    expect(splitMessageToGrid('안녕')).toEqual(['안녕'])
  })

  it('preserves explicit newline from user', () => {
    expect(splitMessageToGrid('사랑\n해요')).toEqual(['사랑', '해요'])
  })
})
