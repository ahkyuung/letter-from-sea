import type { Scene } from '../engine/types'
import type { SceneState } from './sceneState'
import { paintSkyShow } from './SkyShowScene'

interface EndingSceneConfig {
  state: SceneState
  onReplay: () => void
}

export class EndingScene implements Scene {
  id = 'ending' as const
  private elapsed = 0
  private totalTime = 0
  private config: EndingSceneConfig

  constructor(config: EndingSceneConfig) {
    this.config = config
  }

  enter = (): void => {
    this.elapsed = 0
    this.totalTime = 0
  }

  update = (dt: number): void => {
    this.elapsed += dt / 1000
    this.totalTime += dt
  }

  render = (ctx: CanvasRenderingContext2D, width: number, height: number): void => {
    // exactly like sky show at progress = 1 + small subtle motion
    paintSkyShow(ctx, this.totalTime, this.config.state, 999, width, height)
  }

  exit = (): void => {}
}
