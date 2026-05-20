export type TimeOfDay = 'day' | 'night'
export type Companion = 'male' | 'female'
export type HairColor = 'black' | 'brown' | 'blonde' | 'pink'
export type HairLength = 'short' | 'long'
export type TopColor = 'white' | 'skyblue'
export type BottomColor = 'blue' | 'black'

export interface TopColorDef {
  id: TopColor
  main: string
  shade: string
  name: string
}

export interface BottomColorDef {
  id: BottomColor
  main: string
  shade: string
  name: string
}

export const TOP_COLORS: TopColorDef[] = [
  { id: 'white', main: '#FFFFFF', shade: '#D0D0D0', name: '흰색' },
  { id: 'skyblue', main: '#87CEEB', shade: '#5FAACC', name: '하늘색' },
]

export const BOTTOM_COLORS: BottomColorDef[] = [
  { id: 'blue', main: '#4A90D9', shade: '#3070B0', name: '청색' },
  { id: 'black', main: '#2C2C2C', shade: '#1A1A1A', name: '검은색' },
]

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
  uTop: TopColor
  uBottom: BottomColor
  uName: string
  // Companion (동행자)
  cGender: Companion
  cHair: HairColor
  cHairLen: HairLength
  cTop: TopColor
  cBottom: BottomColor
  cName: string
  // Options
  time?: TimeOfDay
}
