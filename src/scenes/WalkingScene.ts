import type { Scene } from '../engine/types'
import type { InputManager } from '../engine/InputManager'
import type { SoundManager } from '../engine/SoundManager'
import type { Palette } from '../rendering/palette'
import { clearCanvas } from '../engine/Renderer'
import { drawSky } from '../rendering/sky'
import { drawWater, drawSand } from '../rendering/beach'
import { drawMat, drawSittingCharacter, drawWalkingFeet } from '../rendering/characters'
import type { Companion } from '../types'

const WALK_DURATION = 4500
const WALK_SPEED = 1 / WALK_DURATION

interface WalkingSceneConfig {
  input: InputManager
  sound: SoundManager
  palette: Palette
  companion: Companion
  onComplete: () => void
}

export class WalkingScene implements Scene {
  id = 'walking' as const
  private progress = 0
  private totalTime = 0
  private config: WalkingSceneConfig

  constructor(config: WalkingSceneConfig) {
    this.config = config
  }

  enter = () => {
    this.progress = 0
    this.totalTime = 0
    this.config.sound.play('waves', true)
  }

  update = (dt: number) => {
    this.totalTime += dt

    if (this.config.input.isForwardHeld() && this.progress < 1) {
      this.progress = Math.min(this.progress + WALK_SPEED * dt, 1)
      this.config.sound.play('sand-footstep', true)
    } else {
      this.config.sound.stop('sand-footstep')
    }

    if (this.progress >= 1) {
      this.config.onComplete()
    }
  }

  render = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const palette = this.config.palette
    const horizonY = height * (0.25 + this.progress * 0.05)
    const shoreY = height * (0.45 - this.progress * 0.1)

    clearCanvas(ctx, width, height, palette.sandDry)
    drawSky(ctx, width, height, palette, horizonY)
    drawWater(ctx, width, horizonY, shoreY, palette, this.totalTime)
    drawSand(ctx, width, height, shoreY, palette)

    // Companion + mat getting closer as we walk
    const scale = 0.3 + this.progress * 0.7
    const matY = shoreY + (height - shoreY) * (0.2 + this.progress * 0.15)
    const matX = width / 2 - 32 * scale

    ctx.save()
    ctx.translate(matX, matY)
    ctx.scale(scale, scale)
    drawMat(ctx, 0, 0, palette)
    drawSittingCharacter(ctx, 40, 0, this.config.companion)
    ctx.restore()

    // Walking feet (1st person)
    if (this.progress < 1) {
      drawWalkingFeet(ctx, width, height, this.totalTime / 1000)
    }

    // Walk prompt
    if (this.progress < 0.1) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
      ctx.font = '14px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('↑ 또는 W를 눌러 걸어가세요', width / 2, height - 40)
      ctx.fillText('화면을 터치해도 됩니다', width / 2, height - 20)
    }
  }

  exit = () => {
    this.config.sound.stop('sand-footstep')
  }
}
