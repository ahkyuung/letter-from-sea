import type { TimeOfDay } from '../types'

export interface Palette {
  skyTop: string
  skyBottom: string
  horizonGlow: string
  waterDeep: string
  waterShallow: string
  sandDry: string
  sandWet: string
  matColor: string
  matStripe: string
  textColor: string
}

const DAY_PALETTE: Palette = {
  skyTop: '#2e6cb8',
  skyBottom: '#87ceeb',
  horizonGlow: '#b8d9f0',
  waterDeep: '#1a5fa8',
  waterShallow: '#3a9fd4',
  sandDry: '#e8d5a3',
  sandWet: '#c4a66a',
  matColor: '#e84040',
  matStripe: '#e86060',
  textColor: '#ffffff',
}

const NIGHT_PALETTE: Palette = {
  skyTop: '#0a0a2a',
  skyBottom: '#1a1a4a',
  horizonGlow: '#2a2a5a',
  waterDeep: '#0a1a3a',
  waterShallow: '#142a4a',
  sandDry: '#8a7a5a',
  sandWet: '#6a5a3a',
  matColor: '#8a2020',
  matStripe: '#9a3030',
  textColor: '#ffe866',
}

export const getPalette = (time: TimeOfDay): Palette =>
  time === 'day' ? DAY_PALETTE : NIGHT_PALETTE
