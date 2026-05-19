export type SoundTrigger =
  | 'waves'
  | 'sand-footstep'
  | 'airplane-engine'
  | 'firework-burst'
  | 'bgm'

export class SoundManager {
  private playing = new Set<SoundTrigger>()

  play = (trigger: SoundTrigger, loop = false) => {
    this.playing.add(trigger)
    if (import.meta.env.DEV) {
      console.log(`[Sound] play: ${trigger}${loop ? ' (loop)' : ''}`)
    }
  }

  stop = (trigger: SoundTrigger) => {
    this.playing.delete(trigger)
    if (import.meta.env.DEV) {
      console.log(`[Sound] stop: ${trigger}`)
    }
  }

  stopAll = () => {
    this.playing.clear()
  }

  isPlaying = (trigger: SoundTrigger): boolean => this.playing.has(trigger)
}
