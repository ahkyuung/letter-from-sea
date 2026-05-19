import type { Point } from './textPath'

interface Particle {
  x: number
  y: number
  targetX: number
  targetY: number
  progress: number
  color: string
  size: number
}

interface FireworkBurst {
  launchX: number
  launchY: number
  launchProgress: number
  particles: Particle[]
  burstProgress: number
  settled: boolean
}

interface FireworksState {
  paths: Point[][]
  bursts: FireworkBurst[]
  currentBurstIndex: number
  burstTimer: number
  allSettled: boolean
  settledPoints: Point[][]
}

const FIREWORK_COLORS = ['#ff4466', '#ffaa22', '#44ff88', '#4488ff', '#ff44ff', '#ffe866']
const LAUNCH_DURATION = 600
const BURST_DURATION = 800
const BURST_INTERVAL = 400

export const createFireworksState = (paths: Point[][]): FireworksState => ({
  paths,
  bursts: [],
  currentBurstIndex: 0,
  burstTimer: 0,
  allSettled: false,
  settledPoints: [],
})

export const updateFireworks = (state: FireworksState, dt: number, offsetX: number, offsetY: number) => {
  state.burstTimer += dt

  if (state.currentBurstIndex < state.paths.length && state.burstTimer >= BURST_INTERVAL) {
    state.burstTimer = 0
    const path = state.paths[state.currentBurstIndex]
    const color = FIREWORK_COLORS[state.currentBurstIndex % FIREWORK_COLORS.length]

    const centerX = path.reduce((s, p) => s + p.x, 0) / path.length + offsetX
    const centerY = path.reduce((s, p) => s + p.y, 0) / path.length + offsetY

    const burst: FireworkBurst = {
      launchX: centerX + (Math.random() - 0.5) * 40,
      launchY: offsetY + 300,
      launchProgress: 0,
      particles: path.map((p) => ({
        x: centerX,
        y: centerY,
        targetX: p.x + offsetX,
        targetY: p.y + offsetY,
        progress: 0,
        color,
        size: 2 + Math.random() * 2,
      })),
      burstProgress: 0,
      settled: false,
    }

    state.bursts.push(burst)
    state.currentBurstIndex++
  }

  for (const burst of state.bursts) {
    if (burst.settled) continue

    if (burst.launchProgress < 1) {
      burst.launchProgress = Math.min(burst.launchProgress + dt / LAUNCH_DURATION, 1)
    } else {
      burst.burstProgress = Math.min(burst.burstProgress + dt / BURST_DURATION, 1)
      const ease = 1 - (1 - burst.burstProgress) ** 3

      for (const p of burst.particles) {
        p.x = burst.launchX + (p.targetX - burst.launchX) * ease
        p.y = burst.launchY + (p.targetY - burst.launchY) * ease
        p.progress = burst.burstProgress
      }

      if (burst.burstProgress >= 1) {
        burst.settled = true
        state.settledPoints.push(
          burst.particles.map((p) => ({ x: p.targetX, y: p.targetY })),
        )
      }
    }
  }

  state.allSettled =
    state.currentBurstIndex >= state.paths.length &&
    state.bursts.every((b) => b.settled)
}

export const drawFireworks = (
  ctx: CanvasRenderingContext2D,
  state: FireworksState,
) => {
  // Draw settled residue points (completed text)
  for (const path of state.settledPoints) {
    for (const p of path) {
      ctx.fillStyle = 'rgba(255, 232, 102, 0.8)'
      ctx.fillRect(Math.floor(p.x), Math.floor(p.y), 3, 3)
    }
  }

  // Draw active bursts
  for (const burst of state.bursts) {
    if (burst.settled) continue

    if (burst.launchProgress < 1) {
      const ease = 1 - (1 - burst.launchProgress) ** 2
      const riseY = burst.launchY + (burst.particles[0].targetY - burst.launchY) * ease * 0.5
      const riseX = burst.launchX

      ctx.fillStyle = '#ffe866'
      ctx.fillRect(Math.floor(riseX) - 1, Math.floor(riseY) - 1, 3, 3)

      for (let i = 0; i < 5; i++) {
        const trailY = riseY + i * 6
        const alpha = 1 - i * 0.2
        ctx.fillStyle = `rgba(255, 200, 100, ${alpha})`
        ctx.fillRect(
          Math.floor(riseX) - 1 + (Math.random() - 0.5) * 3,
          Math.floor(trailY),
          2,
          2,
        )
      }
    } else {
      for (const p of burst.particles) {
        const alpha = 0.5 + 0.5 * (1 - p.progress)
        ctx.globalAlpha = alpha
        ctx.fillStyle = p.color
        ctx.fillRect(Math.floor(p.x), Math.floor(p.y), Math.ceil(p.size), Math.ceil(p.size))
        ctx.globalAlpha = 1
      }
    }
  }
}

export const isFireworksComplete = (state: FireworksState): boolean =>
  state.allSettled
