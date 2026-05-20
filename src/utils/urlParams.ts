import type { Companion, HairColor, HairLength, TopColor, BottomColor, LetterParams, TimeOfDay } from '../types'

const VALID_GENDERS: Companion[] = ['male', 'female']
const VALID_TIMES: TimeOfDay[] = ['day', 'night']
const VALID_HAIRS: HairColor[] = ['black', 'brown', 'blonde', 'pink']
const VALID_LENS: HairLength[] = ['short', 'long']
const VALID_TOPS: TopColor[] = ['white', 'skyblue']
const VALID_BOTTOMS: BottomColor[] = ['blue', 'black']

const D = {
  gender: 'female' as Companion,
  hair: 'black' as HairColor,
  hairLen: 'short' as HairLength,
  top: 'white' as TopColor,
  bottom: 'blue' as BottomColor,
}

export const encodeLetterParams = (p: LetterParams): string => {
  const s = new URLSearchParams()
  s.set('msg', p.msg)
  s.set('uGender', p.uGender)
  if (p.uHair !== D.hair) s.set('uHair', p.uHair)
  if (p.uHairLen !== D.hairLen) s.set('uHairLen', p.uHairLen)
  if (p.uTop !== D.top) s.set('uTop', p.uTop)
  if (p.uBottom !== D.bottom) s.set('uBottom', p.uBottom)
  if (p.uName) s.set('uName', p.uName)
  s.set('cGender', p.cGender)
  if (p.cHair !== D.hair) s.set('cHair', p.cHair)
  if (p.cHairLen !== D.hairLen) s.set('cHairLen', p.cHairLen)
  if (p.cTop !== D.top) s.set('cTop', p.cTop)
  if (p.cBottom !== D.bottom) s.set('cBottom', p.cBottom)
  if (p.cName) s.set('cName', p.cName)
  if (p.time) s.set('time', p.time)
  return '?' + s.toString()
}

const pick = <T extends string>(val: string | null, valid: T[], def: T): T =>
  val && valid.includes(val as T) ? val as T : def

export const decodeLetterParams = (s: URLSearchParams): LetterParams | null => {
  const msg = s.get('msg')
  if (!msg) return null

  const uGender = s.get('uGender') ?? D.gender
  const cGender = s.get('cGender') ?? D.gender

  if (!VALID_GENDERS.includes(uGender as Companion)) return null
  if (!VALID_GENDERS.includes(cGender as Companion)) return null

  return {
    msg,
    uGender: uGender as Companion,
    uHair: pick(s.get('uHair'), VALID_HAIRS, D.hair),
    uHairLen: pick(s.get('uHairLen'), VALID_LENS, D.hairLen),
    uTop: pick(s.get('uTop'), VALID_TOPS, D.top),
    uBottom: pick(s.get('uBottom'), VALID_BOTTOMS, D.bottom),
    uName: s.get('uName') ?? '',
    cGender: cGender as Companion,
    cHair: pick(s.get('cHair'), VALID_HAIRS, D.hair),
    cHairLen: pick(s.get('cHairLen'), VALID_LENS, D.hairLen),
    cTop: pick(s.get('cTop'), VALID_TOPS, D.top),
    cBottom: pick(s.get('cBottom'), VALID_BOTTOMS, D.bottom),
    cName: s.get('cName') ?? '',
    time: pick(s.get('time'), VALID_TIMES, undefined as unknown as TimeOfDay) || undefined,
  }
}
