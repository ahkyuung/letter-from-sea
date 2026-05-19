import type { TimeOfDay } from '../types'

const DAY_START_HOUR = 6
const NIGHT_START_HOUR = 19

export const detectTimeOfDay = (): TimeOfDay => {
  const hour = new Date().getHours()
  return hour >= DAY_START_HOUR && hour < NIGHT_START_HOUR ? 'day' : 'night'
}
