import type { Scene, SceneId } from './types'

export class SceneManager {
  private scenes = new Map<SceneId, Scene>()
  activeScene: Scene | null = null

  register = (scene: Scene) => {
    this.scenes.set(scene.id, scene)
  }

  transitionTo = (id: SceneId) => {
    const next = this.scenes.get(id)
    if (!next) throw new Error(`Scene "${id}" not registered`)
    this.activeScene?.exit()
    this.activeScene = next
    next.enter()
  }

  update = (dt: number) => {
    this.activeScene?.update(dt)
  }

  render = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    this.activeScene?.render(ctx, width, height)
  }
}
