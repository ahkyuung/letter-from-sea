export type SceneId = 'walking' | 'sit' | 'pullback' | 'skyshow' | 'ending'

export interface Scene {
  id: SceneId
  enter: () => void
  update: (dt: number) => void
  render: (ctx: CanvasRenderingContext2D, width: number, height: number) => void
  exit: () => void
}

export interface GameContext {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  width: number
  height: number
}
