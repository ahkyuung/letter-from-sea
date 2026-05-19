import type { Scene } from '../engine/types'
import type { SoundManager } from '../engine/SoundManager'
import type { Palette } from '../rendering/palette'
import type { Companion, TimeOfDay } from '../types'
import { clearCanvas } from '../engine/Renderer'
import { drawSky } from '../rendering/sky'
import { drawWater, drawSand } from '../rendering/beach'
import { drawMat, drawSittingCharacter } from '../rendering/characters'
import { generateTextPaths } from '../rendering/textPath'
import { splitMessageToGrid } from '../utils/textLayout'
import {
  createContrailState,
  updateContrail,
  drawContrail,
  isContrailComplete,
} from '../rendering/contrail'
import {
  createFireworksState,
  updateFireworks,
  drawFireworks,
  isFireworksComplete,
} from '../rendering/fireworks'

const BUILDUP_DURATION = 3000
const SHOW_DURATION = 8000

interface SkyShowConfig {
  sound: SoundManager
  palette: Palette
  companion: Companion
  timeOfDay: TimeOfDay
  message: string
  onComplete: () => void
}

export class SkyShowScene implements Scene {
  id = 'skyshow' as const
  private elapsed = 0
  private config: SkyShowConfig
  private contrailState: ReturnType<typeof createContrailState> | null = null
  private fireworksState: ReturnType<typeof createFireworksState> | null = null
  private showStarted = false
  private completed = false
  private textWidth = 0
  private textHeight = 0
  private textOffsetX = 0
  private textOffsetY = 0

  constructor(config: SkyShowConfig) {
    this.config = config
  }

  enter = () => {
    this.elapsed = 0
    this.showStarted = false
    this.completed = false
    this.contrailState = null
    this.fireworksState = null
  }

  update = (dt: number) => {
    this.elapsed += dt

    if (this.elapsed >= BUILDUP_DURATION && !this.showStarted) {
      this.startShow()
    }

    if (this.showStarted) {
      if (this.config.timeOfDay === 'day' && this.contrailState) {
        updateContrail(this.contrailState, dt, SHOW_DURATION)
        if (isContrailComplete(this.contrailState) && !this.completed) {
          this.completed = true
          this.config.onComplete()
        }
      }

      if (this.config.timeOfDay === 'night' && this.fireworksState) {
        updateFireworks(this.fireworksState, dt, this.textOffsetX, this.textOffsetY)
        if (isFireworksComplete(this.fireworksState) && !this.completed) {
          this.completed = true
          this.config.onComplete()
        }
      }
    }
  }

  private startShow = () => {
    this.showStarted = true
    const lines = splitMessageToGrid(this.config.message)

    // Use reasonable defaults — will be updated on first render
    this.textWidth = 300
    this.textHeight = 200
    const paths = generateTextPaths(lines, this.textWidth, this.textHeight)

    if (this.config.timeOfDay === 'day') {
      this.contrailState = createContrailState(paths)
      this.config.sound.play('airplane-engine')
    } else {
      this.fireworksState = createFireworksState(paths)
      this.config.sound.play('firework-burst')
    }
  }

  render = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const palette = this.config.palette
    const horizonY = height * 0.55
    const shoreY = height * 0.65

    clearCanvas(ctx, width, height, palette.skyTop)
    drawSky(ctx, width, height, palette, horizonY)
    drawWater(ctx, width, horizonY, shoreY, palette, this.elapsed)
    drawSand(ctx, width, height, shoreY, palette)

    // Two people on mat
    const matX = width / 2 - 32
    const matY = shoreY + (height - shoreY) * 0.3
    drawMat(ctx, matX, matY, palette)
    drawSittingCharacter(ctx, matX + 4, matY, 'self')
    drawSittingCharacter(ctx, matX + 40, matY, this.config.companion)

    // Update text position based on actual canvas size
    this.textOffsetX = (width - this.textWidth) / 2
    this.textOffsetY = height * 0.05

    // Sky show effects
    if (this.config.timeOfDay === 'day' && this.contrailState) {
      drawContrail(ctx, this.contrailState, this.textOffsetX, this.textOffsetY)
    }

    if (this.config.timeOfDay === 'night' && this.fireworksState) {
      drawFireworks(ctx, this.fireworksState)
    }

    // Buildup indicator
    if (this.elapsed < BUILDUP_DURATION) {
      const buildupProgress = this.elapsed / BUILDUP_DURATION
      if (this.config.timeOfDay === 'day') {
        const planeX = -50 + buildupProgress * (width * 0.3)
        const planeY = height * 0.15
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(Math.floor(planeX), Math.floor(planeY), 12, 4)
        ctx.fillRect(Math.floor(planeX) + 2, Math.floor(planeY) - 4, 4, 12)
      }
    }
  }

  exit = () => {
    this.config.sound.stop('airplane-engine')
    this.config.sound.stop('firework-burst')
  }
}
