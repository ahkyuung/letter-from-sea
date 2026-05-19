export type TimeOfDay = 'day' | 'night'
export type Companion = 'male' | 'female'

export interface LetterParams {
  message: string
  companion: Companion
  time?: TimeOfDay
}
