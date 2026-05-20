export type TimeOfDay = 'day' | 'night'
export type Companion = 'male' | 'female'
export type HairColor = 'black' | 'brown' | 'blonde' | 'pink'
export type HairLength = 'short' | 'long'

export interface HairColorDef {
  id: HairColor
  hi: string
  lo: string
  name: string
}

export const HAIR_COLORS: HairColorDef[] = [
  { id: 'black', hi: '#2C2018', lo: '#150E08', name: '검정' },
  { id: 'brown', hi: '#7A4A22', lo: '#3D2410', name: '갈색' },
  { id: 'blonde', hi: '#E8C16A', lo: '#A7833A', name: '금발' },
  { id: 'pink', hi: '#E07AAE', lo: '#9C3E6C', name: '핑크' },
]

export interface LetterParams {
  msg: string
  // User (본인)
  uGender: Companion
  uHair: HairColor
  uHairLen: HairLength
  uName: string
  // Companion (동행자)
  cGender: Companion
  cHair: HairColor
  cHairLen: HairLength
  cName: string
  // Options
  time?: TimeOfDay
}
