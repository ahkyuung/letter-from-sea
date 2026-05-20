export type SoundTrigger =
  | 'day-walk'
  | 'day-write'
  | 'night-walk'
  | 'night-write'

const SOUND_FILES: Record<SoundTrigger, string> = {
  'day-walk': '/sounds/day-walk.wav',
  'day-write': '/sounds/day-write.wav',
  'night-walk': '/sounds/night-walk.wav',
  'night-write': '/sounds/night-write.wav',
}

interface PlayingSound {
  source: AudioBufferSourceNode
  gain: GainNode
  loop: boolean
}

export class SoundManager {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private buffers = new Map<SoundTrigger, AudioBuffer>()
  private playing = new Map<SoundTrigger, PlayingSound>()
  private _muted = false

  get muted() { return this._muted }

  private ensureContext() {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.masterGain = this.ctx.createGain()
      this.masterGain.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume()
    }
    return this.ctx
  }

  private async loadBuffer(trigger: SoundTrigger): Promise<AudioBuffer | null> {
    if (this.buffers.has(trigger)) return this.buffers.get(trigger)!

    const ctx = this.ensureContext()
    try {
      const res = await fetch(SOUND_FILES[trigger])
      if (!res.ok) return null
      const arrayBuf = await res.arrayBuffer()
      const audioBuf = await ctx.decodeAudioData(arrayBuf)
      this.buffers.set(trigger, audioBuf)
      return audioBuf
    } catch {
      if (import.meta.env.DEV) {
        console.warn(`[Sound] failed to load: ${trigger}`)
      }
      return null
    }
  }

  play = async (trigger: SoundTrigger, loop = false) => {
    // Stop existing instance of this trigger
    this.stop(trigger)

    const ctx = this.ensureContext()
    const buffer = await this.loadBuffer(trigger)
    if (!buffer || !this.masterGain) return

    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = loop

    const gain = ctx.createGain()
    gain.gain.value = this._muted ? 0 : 1
    source.connect(gain)
    gain.connect(this.masterGain)

    source.start()
    this.playing.set(trigger, { source, gain, loop })

    source.onended = () => {
      if (this.playing.get(trigger)?.source === source) {
        this.playing.delete(trigger)
      }
    }
  }

  stop = (trigger: SoundTrigger) => {
    const entry = this.playing.get(trigger)
    if (entry) {
      try { entry.source.stop() } catch { /* already stopped */ }
      this.playing.delete(trigger)
    }
  }

  stopAll = () => {
    for (const [trigger] of this.playing) {
      this.stop(trigger)
    }
  }

  isPlaying = (trigger: SoundTrigger): boolean => this.playing.has(trigger)

  setMuted = (muted: boolean) => {
    this._muted = muted
    // Resume AudioContext on unmute (requires user gesture context)
    if (!muted && this.ctx?.state === 'suspended') {
      this.ctx.resume()
    }
    for (const [, entry] of this.playing) {
      entry.gain.gain.value = muted ? 0 : 1
    }
  }

  toggleMute = (): boolean => {
    this.setMuted(!this._muted)
    return this._muted
  }
}
