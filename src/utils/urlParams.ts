import type { Companion, HairColor, HairLength, LetterParams, TimeOfDay } from '../types'

const VALID_GENDERS: Companion[] = ['male', 'female']
const VALID_TIMES: TimeOfDay[] = ['day', 'night']
const VALID_HAIRS: HairColor[] = ['black', 'brown', 'blonde', 'pink']
const VALID_LENS: HairLength[] = ['short', 'long']

const defaults = {
  gender: 'female' as Companion,
  hair: 'black' as HairColor,
  hairLen: 'short' as HairLength,
}

export const encodeLetterParams = (p: LetterParams): string => {
  const s = new URLSearchParams()
  s.set('msg', p.msg)
  // User
  s.set('uGender', p.uGender)
  if (p.uHair !== defaults.hair) s.set('uHair', p.uHair)
  if (p.uHairLen !== defaults.hairLen) s.set('uHairLen', p.uHairLen)
  if (p.uName) s.set('uName', p.uName)
  // Companion
  s.set('cGender', p.cGender)
  if (p.cHair !== defaults.hair) s.set('cHair', p.cHair)
  if (p.cHairLen !== defaults.hairLen) s.set('cHairLen', p.cHairLen)
  if (p.cName) s.set('cName', p.cName)
  // Options
  if (p.time) s.set('time', p.time)
  return '?' + s.toString()
}

export const decodeLetterParams = (s: URLSearchParams): LetterParams | null => {
  const msg = s.get('msg')
  if (!msg) return null

  const uGender = s.get('uGender') ?? defaults.gender
  const uHair = s.get('uHair') ?? defaults.hair
  const uHairLen = s.get('uHairLen') ?? defaults.hairLen
  const uName = s.get('uName') ?? ''

  const cGender = s.get('cGender') ?? defaults.gender
  const cHair = s.get('cHair') ?? defaults.hair
  const cHairLen = s.get('cHairLen') ?? defaults.hairLen
  const cName = s.get('cName') ?? ''

  const time = s.get('time')

  if (!VALID_GENDERS.includes(uGender as Companion)) return null
  if (!VALID_GENDERS.includes(cGender as Companion)) return null
  if (!VALID_HAIRS.includes(uHair as HairColor)) return null
  if (!VALID_HAIRS.includes(cHair as HairColor)) return null
  if (time && !VALID_TIMES.includes(time as TimeOfDay)) return null

  return {
    msg,
    uGender: uGender as Companion,
    uHair: uHair as HairColor,
    uHairLen: (VALID_LENS.includes(uHairLen as HairLength) ? uHairLen : defaults.hairLen) as HairLength,
    uName,
    cGender: cGender as Companion,
    cHair: cHair as HairColor,
    cHairLen: (VALID_LENS.includes(cHairLen as HairLength) ? cHairLen : defaults.hairLen) as HairLength,
    cName,
    time: (time as TimeOfDay) ?? undefined,
  }
}
