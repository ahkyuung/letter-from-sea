import type { HairColorDef } from '../types'

export interface CompanionState {
  gender: 'male' | 'female'
  hair: HairColorDef
  shirt?: string
  shirtSh?: string
  pants?: string
  pantsSh?: string
}

export interface SceneState {
  isDay: boolean
  walkProgress: number
  companion: CompanionState
  you: CompanionState
  nickname: string
  companionNickname: string
  letterShow: LetterShow | null
  letterAnimDuration: number
  mode: 'auto' | 'contrail' | 'firework' | 'drone' | 'balloon'
}

export interface LetterShow {
  points: Array<{ x: number; y: number; gridX: number; gridY: number; line: number }>
  gridPoints: Array<{ gx: number; gy: number; line: number; x: number; y: number; _burst?: unknown; _gpAssigned?: boolean }>
  grid: Uint8Array
  width: number
  height: number
  lineHeight: number
  lineCount: number
  offsetX: number
  offsetY: number
  scale: number
  scaledWidth: number
  scaledHeight: number
  _bursts?: unknown
  _gpAssigned?: boolean
}
