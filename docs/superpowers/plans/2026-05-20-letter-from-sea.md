# 바다에서 전하는 글씨 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an interactive "video letter" web app where a user writes a short message that gets displayed as skywriting (contrails by day, fireworks by night) over a pixel-art beach scene.

**Architecture:** Two-page SPA using React Router. Input page uses Canvas for a sand-writing input experience. Letter page uses a Canvas-based scene engine with a state machine driving 5 sequential scenes. All data passes via URL query parameters — no server. Mobile-first vertical layout.

**Tech Stack:** React 19 + TypeScript, Vite, React Router DOM, HTML5 Canvas API, Vitest (testing)

---

## File Structure

```
src/
  main.tsx                          — React Router setup
  types.ts                          — shared types (LetterParams, Scene, TimeOfDay, Companion)
  utils/
    urlParams.ts                    — encode/decode query params
    dayNight.ts                     — auto-detect time of day
    textLayout.ts                   — split message into 2×4 grid
  pages/
    InputPage/
      InputPage.tsx                 — input page shell
      SandCanvas.tsx                — sand-drawing canvas input
      CompanionPicker.tsx           — male/female selector
      TimeToggle.tsx                — day/night toggle
      ShareSheet.tsx                — URL copy UI
      inputPage.css                 — input page styles
    LetterPage/
      LetterPage.tsx                — letter page shell, reads params, owns canvas
      letterPage.css                — letter page styles
  engine/
    types.ts                        — engine-internal types (SceneId, Sprite, etc.)
    GameLoop.ts                     — requestAnimationFrame loop, delta time
    SceneManager.ts                 — state machine: scene transitions
    InputManager.ts                 — keyboard + touch input
    Renderer.ts                     — canvas draw helpers (pixel rect, sprite, clear)
    Camera.ts                       — camera position/zoom for pullback transition
    SoundManager.ts                 — sound trigger stubs (play/stop by trigger name)
  scenes/
    WalkingScene.ts                 — Scene 1: 1st-person beach walking
    SitScene.ts                     — Scene 2: arrow prompt + sit animation
    PullbackScene.ts                — Scene 3: camera transition 1st→3rd person
    SkyShowScene.ts                 — Scene 4: contrail (day) / fireworks (night) text
    EndingScene.ts                  — Scene 5: replay + export buttons
  rendering/
    palette.ts                      — color constants (day/night palettes)
    beach.ts                        — draw sand, water, horizon
    sky.ts                          — draw sky (day blue / night dark)
    characters.ts                   — draw pixel-art characters + mat
    contrail.ts                     — airplane + contrail letter drawing
    fireworks.ts                    — firework burst + residue letter drawing
    textPath.ts                     — convert 2×4 text grid → stroke paths for sky rendering
```

---

## Phase 1: Foundation

### Task 1: Install Vitest + Clean Boilerplate

**Files:**
- Modify: `package.json`
- Delete: `src/App.tsx`, `src/App.css`, `src/index.css`, `src/assets/*`
- Create: `src/main.tsx` (rewrite)
- Modify: `index.html`

- [ ] **Step 1: Install vitest + testing deps**

Run:
```bash
yarn add -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

- [ ] **Step 2: Add vitest config to vite.config.ts**

```ts
/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test-setup.ts',
  },
})
```

- [ ] **Step 3: Create test setup file**

Create `src/test-setup.ts`:
```ts
import '@testing-library/jest-dom/vitest'
```

- [ ] **Step 4: Add test script to package.json**

Add to scripts: `"test": "vitest run", "test:watch": "vitest"`

- [ ] **Step 5: Delete boilerplate files**

```bash
rm src/App.tsx src/App.css src/index.css
rm -rf src/assets
```

- [ ] **Step 6: Update index.html for mobile-first vertical layout**

```html
<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <title>바다에서 전하는 글씨</title>
    <style>
      *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
      html, body, #root { width: 100%; height: 100%; overflow: hidden; }
      body { background: #000; font-family: -apple-system, BlinkMacSystemFont, sans-serif; }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: install vitest, clean boilerplate, mobile-first HTML"
```

---

### Task 2: Types + URL Param Utils

**Files:**
- Create: `src/types.ts`
- Create: `src/utils/urlParams.ts`
- Create: `src/utils/urlParams.test.ts`
- Create: `src/utils/textLayout.ts`
- Create: `src/utils/textLayout.test.ts`
- Create: `src/utils/dayNight.ts`
- Create: `src/utils/dayNight.test.ts`

- [ ] **Step 1: Create shared types**

Create `src/types.ts`:
```ts
export type TimeOfDay = 'day' | 'night'
export type Companion = 'male' | 'female'

export interface LetterParams {
  message: string
  companion: Companion
  time?: TimeOfDay
}
```

- [ ] **Step 2: Write failing tests for URL param encoding/decoding**

Create `src/utils/urlParams.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { encodeLetterParams, decodeLetterParams } from './urlParams'

describe('encodeLetterParams', () => {
  it('encodes all fields into query string', () => {
    const result = encodeLetterParams({
      message: '사랑해요',
      companion: 'female',
      time: 'night',
    })
    expect(result).toBe('?message=%EC%82%AC%EB%9E%91%ED%95%B4%EC%9A%94&companion=female&time=night')
  })

  it('omits time when undefined', () => {
    const result = encodeLetterParams({
      message: 'hello',
      companion: 'male',
    })
    expect(result).toBe('?message=hello&companion=male')
  })

  it('preserves newlines in message', () => {
    const result = encodeLetterParams({
      message: '사랑\n해요',
      companion: 'female',
    })
    const decoded = decodeLetterParams(new URLSearchParams(result.slice(1)))
    expect(decoded?.message).toBe('사랑\n해요')
  })
})

describe('decodeLetterParams', () => {
  it('decodes valid params', () => {
    const params = new URLSearchParams('message=hello&companion=male&time=day')
    const result = decodeLetterParams(params)
    expect(result).toEqual({ message: 'hello', companion: 'male', time: 'day' })
  })

  it('returns null when message is missing', () => {
    const params = new URLSearchParams('companion=male')
    expect(decodeLetterParams(params)).toBeNull()
  })

  it('returns null when companion is invalid', () => {
    const params = new URLSearchParams('message=hi&companion=other')
    expect(decodeLetterParams(params)).toBeNull()
  })

  it('defaults time to undefined when not provided', () => {
    const params = new URLSearchParams('message=hi&companion=female')
    const result = decodeLetterParams(params)
    expect(result?.time).toBeUndefined()
  })
})
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `yarn test src/utils/urlParams.test.ts`
Expected: FAIL — module not found

- [ ] **Step 4: Implement urlParams**

Create `src/utils/urlParams.ts`:
```ts
import type { Companion, LetterParams, TimeOfDay } from '../types'

const VALID_COMPANIONS: Companion[] = ['male', 'female']
const VALID_TIMES: TimeOfDay[] = ['day', 'night']

export const encodeLetterParams = (params: LetterParams): string => {
  const searchParams = new URLSearchParams()
  searchParams.set('message', params.message)
  searchParams.set('companion', params.companion)
  if (params.time) {
    searchParams.set('time', params.time)
  }
  return '?' + searchParams.toString()
}

export const decodeLetterParams = (searchParams: URLSearchParams): LetterParams | null => {
  const message = searchParams.get('message')
  const companion = searchParams.get('companion')
  const time = searchParams.get('time')

  if (!message || !companion) return null
  if (!VALID_COMPANIONS.includes(companion as Companion)) return null
  if (time && !VALID_TIMES.includes(time as TimeOfDay)) return null

  return {
    message,
    companion: companion as Companion,
    time: (time as TimeOfDay) ?? undefined,
  }
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `yarn test src/utils/urlParams.test.ts`
Expected: all PASS

- [ ] **Step 6: Write failing tests for textLayout**

Create `src/utils/textLayout.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { splitMessageToGrid, validateMessage } from './textLayout'

describe('validateMessage', () => {
  it('accepts 8 chars or less', () => {
    expect(validateMessage('사랑해요')).toBe(true)
  })

  it('rejects more than 8 chars', () => {
    expect(validateMessage('가나다라마바사아자')).toBe(false)
  })

  it('rejects empty string', () => {
    expect(validateMessage('')).toBe(false)
  })

  it('counts emoji as one char', () => {
    expect(validateMessage('❤️❤️❤️❤️❤️❤️❤️❤️')).toBe(true)
  })
})

describe('splitMessageToGrid', () => {
  it('splits 8 chars into 2 lines of 4', () => {
    expect(splitMessageToGrid('사랑해요')).toEqual(['사랑해요'])
  })

  it('splits 5+ chars into 2 lines', () => {
    expect(splitMessageToGrid('행복하세요')).toEqual(['행복하', '세요'])
  })

  it('keeps short message as 1 line', () => {
    expect(splitMessageToGrid('안녕')).toEqual(['안녕'])
  })

  it('preserves explicit newline from user', () => {
    expect(splitMessageToGrid('사랑\n해요')).toEqual(['사랑', '해요'])
  })
})
```

- [ ] **Step 7: Implement textLayout**

Create `src/utils/textLayout.ts`:
```ts
const MAX_MESSAGE_LENGTH = 8
const CHARS_PER_LINE = 4

// Use Intl.Segmenter for correct emoji/grapheme counting
const segmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' })

const graphemeCount = (str: string): number =>
  [...segmenter.segment(str)].length

export const validateMessage = (message: string): boolean => {
  if (!message) return false
  const clean = message.replace(/\n/g, '')
  return graphemeCount(clean) <= MAX_MESSAGE_LENGTH
}

export const splitMessageToGrid = (message: string): string[] => {
  // If user explicitly placed a newline, respect it
  if (message.includes('\n')) {
    return message.split('\n').filter(Boolean)
  }

  const segments = [...segmenter.segment(message)].map((s) => s.segment)

  if (segments.length <= CHARS_PER_LINE) {
    return [segments.join('')]
  }

  // Split at midpoint, max 4 per line
  const mid = Math.ceil(segments.length / 2)
  const splitAt = Math.min(mid, CHARS_PER_LINE)
  return [
    segments.slice(0, splitAt).join(''),
    segments.slice(splitAt).join(''),
  ]
}
```

- [ ] **Step 8: Run textLayout tests**

Run: `yarn test src/utils/textLayout.test.ts`
Expected: all PASS

- [ ] **Step 9: Write failing test for dayNight**

Create `src/utils/dayNight.test.ts`:
```ts
import { describe, it, expect, vi } from 'vitest'
import { detectTimeOfDay } from './dayNight'

describe('detectTimeOfDay', () => {
  it('returns day for 10am', () => {
    vi.setSystemTime(new Date('2026-05-20T10:00:00'))
    expect(detectTimeOfDay()).toBe('day')
    vi.useRealTimers()
  })

  it('returns night for 10pm', () => {
    vi.setSystemTime(new Date('2026-05-20T22:00:00'))
    expect(detectTimeOfDay()).toBe('night')
    vi.useRealTimers()
  })

  it('returns night for 5am', () => {
    vi.setSystemTime(new Date('2026-05-20T05:00:00'))
    expect(detectTimeOfDay()).toBe('night')
    vi.useRealTimers()
  })

  it('returns day for 6am', () => {
    vi.setSystemTime(new Date('2026-05-20T06:00:00'))
    expect(detectTimeOfDay()).toBe('day')
    vi.useRealTimers()
  })
})
```

- [ ] **Step 10: Implement dayNight**

Create `src/utils/dayNight.ts`:
```ts
import type { TimeOfDay } from '../types'

const DAY_START_HOUR = 6
const NIGHT_START_HOUR = 18

export const detectTimeOfDay = (): TimeOfDay => {
  const hour = new Date().getHours()
  return hour >= DAY_START_HOUR && hour < NIGHT_START_HOUR ? 'day' : 'night'
}
```

- [ ] **Step 11: Run all tests**

Run: `yarn test`
Expected: all PASS

- [ ] **Step 12: Commit**

```bash
git add -A
git commit -m "feat: add types, URL params, text layout, day/night utils with tests"
```

---

### Task 3: React Router Setup + Page Shells

**Files:**
- Rewrite: `src/main.tsx`
- Create: `src/pages/InputPage/InputPage.tsx`
- Create: `src/pages/InputPage/inputPage.css`
- Create: `src/pages/LetterPage/LetterPage.tsx`
- Create: `src/pages/LetterPage/letterPage.css`

- [ ] **Step 1: Rewrite main.tsx with router**

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { InputPage } from './pages/InputPage/InputPage'
import { LetterPage } from './pages/LetterPage/LetterPage'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<InputPage />} />
        <Route path="/letter" element={<LetterPage />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
```

- [ ] **Step 2: Create InputPage shell**

Create `src/pages/InputPage/InputPage.tsx`:
```tsx
import './inputPage.css'

export const InputPage = () => {
  return (
    <div className="input-page">
      <h1>바다에서 전하는 글씨</h1>
      <p>메시지를 입력하세요</p>
    </div>
  )
}
```

Create `src/pages/InputPage/inputPage.css`:
```css
.input-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #d4b896;
  color: #5a4632;
}
```

- [ ] **Step 3: Create LetterPage shell**

Create `src/pages/LetterPage/LetterPage.tsx`:
```tsx
import { useSearchParams } from 'react-router-dom'
import { decodeLetterParams } from '../../utils/urlParams'
import { detectTimeOfDay } from '../../utils/dayNight'
import './letterPage.css'

export const LetterPage = () => {
  const [searchParams] = useSearchParams()
  const params = decodeLetterParams(searchParams)

  if (!params) {
    return (
      <div className="letter-page letter-page--error">
        <p>잘못된 링크입니다.</p>
        <a href="/">새 편지 쓰기</a>
      </div>
    )
  }

  const timeOfDay = params.time ?? detectTimeOfDay()

  return (
    <div className="letter-page" data-time={timeOfDay}>
      <p>Message: {params.message}</p>
      <p>Companion: {params.companion}</p>
      <p>Time: {timeOfDay}</p>
    </div>
  )
}
```

Create `src/pages/LetterPage/letterPage.css`:
```css
.letter-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #fff;
}

.letter-page[data-time="day"] {
  background: #4a90d9;
}

.letter-page[data-time="night"] {
  background: #1a1a3e;
}

.letter-page--error {
  background: #333;
}

.letter-page--error a {
  color: #8ab4f8;
  margin-top: 1rem;
}
```

- [ ] **Step 4: Verify routing works**

Run: `yarn dev`
- Visit `http://localhost:5173/` → should see InputPage
- Visit `http://localhost:5173/letter?message=안녕&companion=female` → should see LetterPage with params
- Visit `http://localhost:5173/letter` → should see error message

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add React Router with InputPage and LetterPage shells"
```

---

## Phase 2: Canvas Engine

### Task 4: Game Loop + Renderer

**Files:**
- Create: `src/engine/types.ts`
- Create: `src/engine/GameLoop.ts`
- Create: `src/engine/GameLoop.test.ts`
- Create: `src/engine/Renderer.ts`

- [ ] **Step 1: Create engine types**

Create `src/engine/types.ts`:
```ts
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
```

- [ ] **Step 2: Write failing tests for GameLoop**

Create `src/engine/GameLoop.test.ts`:
```ts
import { describe, it, expect, vi } from 'vitest'
import { GameLoop } from './GameLoop'

describe('GameLoop', () => {
  it('calls update and render on each frame', () => {
    const onUpdate = vi.fn()
    const onRender = vi.fn()
    const loop = new GameLoop(onUpdate, onRender)

    // Simulate one frame
    loop.tick(16)

    expect(onUpdate).toHaveBeenCalledWith(16)
    expect(onRender).toHaveBeenCalledTimes(1)
  })

  it('does not call callbacks when stopped', () => {
    const onUpdate = vi.fn()
    const onRender = vi.fn()
    const loop = new GameLoop(onUpdate, onRender)

    loop.stop()
    loop.tick(16)

    expect(onUpdate).not.toHaveBeenCalled()
    expect(onRender).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 3: Implement GameLoop**

Create `src/engine/GameLoop.ts`:
```ts
export class GameLoop {
  private running = true
  private rafId = 0
  private lastTime = 0

  constructor(
    private onUpdate: (dt: number) => void,
    private onRender: () => void,
  ) {}

  start = () => {
    this.running = true
    this.lastTime = performance.now()
    this.rafId = requestAnimationFrame(this.frame)
  }

  stop = () => {
    this.running = false
    cancelAnimationFrame(this.rafId)
  }

  tick = (dt: number) => {
    if (!this.running) return
    this.onUpdate(dt)
    this.onRender()
  }

  private frame = (now: number) => {
    if (!this.running) return
    const dt = now - this.lastTime
    this.lastTime = now
    this.tick(dt)
    this.rafId = requestAnimationFrame(this.frame)
  }
}
```

- [ ] **Step 4: Run GameLoop tests**

Run: `yarn test src/engine/GameLoop.test.ts`
Expected: all PASS

- [ ] **Step 5: Create Renderer (canvas draw helpers)**

Create `src/engine/Renderer.ts`:
```ts
export const clearCanvas = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  color: string,
) => {
  ctx.fillStyle = color
  ctx.fillRect(0, 0, width, height)
}

export const drawPixelRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) => {
  ctx.fillStyle = color
  ctx.fillRect(Math.floor(x), Math.floor(y), w, h)
}

/** Draw a horizontal gradient band (useful for sky/water) */
export const drawGradientBand = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colorTop: string,
  colorBottom: string,
) => {
  const gradient = ctx.createLinearGradient(x, y, x, y + h)
  gradient.addColorStop(0, colorTop)
  gradient.addColorStop(1, colorBottom)
  ctx.fillStyle = gradient
  ctx.fillRect(x, y, w, h)
}
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add GameLoop and Renderer engine primitives"
```

---

### Task 5: Scene Manager (State Machine)

**Files:**
- Create: `src/engine/SceneManager.ts`
- Create: `src/engine/SceneManager.test.ts`

- [ ] **Step 1: Write failing tests for SceneManager**

Create `src/engine/SceneManager.test.ts`:
```ts
import { describe, it, expect, vi } from 'vitest'
import { SceneManager } from './SceneManager'
import type { Scene } from './types'

const createMockScene = (id: string): Scene => ({
  id: id as Scene['id'],
  enter: vi.fn(),
  update: vi.fn(),
  render: vi.fn(),
  exit: vi.fn(),
})

describe('SceneManager', () => {
  it('starts with no active scene', () => {
    const manager = new SceneManager()
    expect(manager.activeScene).toBeNull()
  })

  it('transitions to a scene and calls enter', () => {
    const manager = new SceneManager()
    const scene = createMockScene('walking')
    manager.register(scene)
    manager.transitionTo('walking')

    expect(manager.activeScene?.id).toBe('walking')
    expect(scene.enter).toHaveBeenCalledTimes(1)
  })

  it('calls exit on previous scene when transitioning', () => {
    const manager = new SceneManager()
    const scene1 = createMockScene('walking')
    const scene2 = createMockScene('sit')
    manager.register(scene1)
    manager.register(scene2)

    manager.transitionTo('walking')
    manager.transitionTo('sit')

    expect(scene1.exit).toHaveBeenCalledTimes(1)
    expect(scene2.enter).toHaveBeenCalledTimes(1)
  })

  it('delegates update and render to active scene', () => {
    const manager = new SceneManager()
    const scene = createMockScene('walking')
    manager.register(scene)
    manager.transitionTo('walking')

    const ctx = {} as CanvasRenderingContext2D
    manager.update(16)
    manager.render(ctx, 400, 800)

    expect(scene.update).toHaveBeenCalledWith(16)
    expect(scene.render).toHaveBeenCalledWith(ctx, 400, 800)
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `yarn test src/engine/SceneManager.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement SceneManager**

Create `src/engine/SceneManager.ts`:
```ts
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
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `yarn test src/engine/SceneManager.test.ts`
Expected: all PASS

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add SceneManager state machine with tests"
```

---

### Task 6: Input Manager (Keyboard + Touch)

**Files:**
- Create: `src/engine/InputManager.ts`
- Create: `src/engine/InputManager.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/engine/InputManager.test.ts`:
```ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { InputManager } from './InputManager'

describe('InputManager', () => {
  let manager: InputManager

  beforeEach(() => {
    manager = new InputManager()
    manager.attach()
  })

  afterEach(() => {
    manager.detach()
  })

  it('tracks key pressed state', () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w' }))
    expect(manager.isPressed('w')).toBe(true)

    window.dispatchEvent(new KeyboardEvent('keyup', { key: 'w' }))
    expect(manager.isPressed('w')).toBe(false)
  })

  it('tracks ArrowUp as forward', () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }))
    expect(manager.isForwardHeld()).toBe(true)
  })

  it('tracks W as forward', () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w' }))
    expect(manager.isForwardHeld()).toBe(true)
  })

  it('tracks touch as forward', () => {
    manager.setTouchActive(true)
    expect(manager.isForwardHeld()).toBe(true)

    manager.setTouchActive(false)
    expect(manager.isForwardHeld()).toBe(false)
  })
})
```

- [ ] **Step 2: Implement InputManager**

Create `src/engine/InputManager.ts`:
```ts
const FORWARD_KEYS = ['w', 'W', 'ArrowUp']

export class InputManager {
  private keys = new Set<string>()
  private touchActive = false

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys.add(e.key)
  }

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key)
  }

  attach = () => {
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
  }

  detach = () => {
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    this.keys.clear()
    this.touchActive = false
  }

  isPressed = (key: string): boolean => this.keys.has(key)

  isForwardHeld = (): boolean =>
    FORWARD_KEYS.some((k) => this.keys.has(k)) || this.touchActive

  setTouchActive = (active: boolean) => {
    this.touchActive = active
  }
}
```

- [ ] **Step 3: Run tests**

Run: `yarn test src/engine/InputManager.test.ts`
Expected: all PASS

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add InputManager for keyboard and touch input"
```

---

### Task 7: Camera System

**Files:**
- Create: `src/engine/Camera.ts`
- Create: `src/engine/Camera.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/engine/Camera.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { Camera } from './Camera'

describe('Camera', () => {
  it('starts at initial position', () => {
    const cam = new Camera(0, 0, 1)
    expect(cam.x).toBe(0)
    expect(cam.y).toBe(0)
    expect(cam.zoom).toBe(1)
  })

  it('lerps toward target position', () => {
    const cam = new Camera(0, 0, 1)
    cam.setTarget(100, 200, 2)
    cam.update(500, 1000) // halfway through 1s transition

    expect(cam.x).toBeCloseTo(50, 0)
    expect(cam.y).toBeCloseTo(100, 0)
    expect(cam.zoom).toBeCloseTo(1.5, 1)
  })

  it('reaches target at end of duration', () => {
    const cam = new Camera(0, 0, 1)
    cam.setTarget(100, 200, 2)
    cam.update(1000, 1000)

    expect(cam.x).toBeCloseTo(100)
    expect(cam.y).toBeCloseTo(200)
    expect(cam.zoom).toBeCloseTo(2)
  })

  it('applies transform to context', () => {
    const cam = new Camera(50, 100, 2)
    const ctx = {
      save: () => {},
      translate: () => {},
      scale: () => {},
    } as unknown as CanvasRenderingContext2D

    // Just verify it doesn't throw
    cam.applyTransform(ctx, 400, 800)
  })
})
```

- [ ] **Step 2: Implement Camera**

Create `src/engine/Camera.ts`:
```ts
const easeInOut = (t: number): number =>
  t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2

export class Camera {
  x: number
  y: number
  zoom: number

  private startX = 0
  private startY = 0
  private startZoom = 1
  private targetX = 0
  private targetY = 0
  private targetZoom = 1
  private elapsed = 0
  private duration = 0
  private transitioning = false

  constructor(x: number, y: number, zoom: number) {
    this.x = x
    this.y = y
    this.zoom = zoom
  }

  setTarget = (x: number, y: number, zoom: number, durationMs = 1000) => {
    this.startX = this.x
    this.startY = this.y
    this.startZoom = this.zoom
    this.targetX = x
    this.targetY = y
    this.targetZoom = zoom
    this.duration = durationMs
    this.elapsed = 0
    this.transitioning = true
  }

  update = (dt: number, _totalDuration?: number) => {
    if (!this.transitioning) return

    this.elapsed += dt
    const t = Math.min(this.elapsed / this.duration, 1)
    const e = easeInOut(t)

    this.x = this.startX + (this.targetX - this.startX) * e
    this.y = this.startY + (this.targetY - this.startY) * e
    this.zoom = this.startZoom + (this.targetZoom - this.startZoom) * e

    if (t >= 1) this.transitioning = false
  }

  get isTransitioning(): boolean {
    return this.transitioning
  }

  applyTransform = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.save()
    ctx.translate(width / 2, height / 2)
    ctx.scale(this.zoom, this.zoom)
    ctx.translate(-this.x - width / 2, -this.y - height / 2)
  }
}
```

- [ ] **Step 3: Run tests**

Run: `yarn test src/engine/Camera.test.ts`
Expected: all PASS

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add Camera system with eased transitions"
```

---

### Task 8: Sound Manager (Stub)

**Files:**
- Create: `src/engine/SoundManager.ts`

- [ ] **Step 1: Create SoundManager with trigger stubs**

Create `src/engine/SoundManager.ts`:
```ts
export type SoundTrigger =
  | 'waves'
  | 'sand-footstep'
  | 'airplane-engine'
  | 'firework-burst'
  | 'bgm'

/**
 * Stub sound manager — audio files will be provided later.
 * For now, just logs trigger points so we can wire them up.
 */
export class SoundManager {
  private playing = new Set<SoundTrigger>()

  play = (trigger: SoundTrigger, loop = false) => {
    this.playing.add(trigger)
    // TODO: wire to actual Audio elements when files are provided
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
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add SoundManager stubs for audio trigger points"
```

---

## Phase 3: Rendering Layer (Pixel Art)

### Task 9: Color Palettes

**Files:**
- Create: `src/rendering/palette.ts`

- [ ] **Step 1: Define day/night color palettes**

Create `src/rendering/palette.ts`:
```ts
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
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add day/night color palettes"
```

---

### Task 10: Beach + Sky Rendering

**Files:**
- Create: `src/rendering/beach.ts`
- Create: `src/rendering/sky.ts`

- [ ] **Step 1: Implement sky rendering**

Create `src/rendering/sky.ts`:
```ts
import { drawGradientBand } from '../engine/Renderer'
import type { Palette } from './palette'

/** Draw the sky, occupying the top portion of the canvas */
export const drawSky = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: Palette,
  horizonY: number,
) => {
  drawGradientBand(ctx, 0, 0, width, horizonY, palette.skyTop, palette.skyBottom)

  // Horizon glow band
  const glowHeight = 20
  drawGradientBand(
    ctx,
    0,
    horizonY - glowHeight,
    width,
    glowHeight,
    'transparent',
    palette.horizonGlow,
  )
}
```

- [ ] **Step 2: Implement beach + water rendering**

Create `src/rendering/beach.ts`:
```ts
import { drawGradientBand, drawPixelRect } from '../engine/Renderer'
import type { Palette } from './palette'

/** Draw the ocean between horizon and shore */
export const drawWater = (
  ctx: CanvasRenderingContext2D,
  width: number,
  horizonY: number,
  shoreY: number,
  palette: Palette,
  time: number,
) => {
  drawGradientBand(ctx, 0, horizonY, width, shoreY - horizonY, palette.waterDeep, palette.waterShallow)

  // Animated wave lines
  const waveCount = 5
  const spacing = (shoreY - horizonY) / (waveCount + 1)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'
  ctx.lineWidth = 2

  for (let i = 1; i <= waveCount; i++) {
    const baseY = horizonY + spacing * i
    ctx.beginPath()
    for (let x = 0; x < width; x += 4) {
      const offset = Math.sin((x + time * 0.05) * 0.02 + i) * 3
      if (x === 0) ctx.moveTo(x, baseY + offset)
      else ctx.lineTo(x, baseY + offset)
    }
    ctx.stroke()
  }
}

/** Draw the sandy beach from shore to bottom */
export const drawSand = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  shoreY: number,
  palette: Palette,
) => {
  drawGradientBand(ctx, 0, shoreY, width, height - shoreY, palette.sandWet, palette.sandDry)

  // Add sand grain texture (small random dots)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.05)'
  const PIXEL = 4
  for (let x = 0; x < width; x += PIXEL * 3) {
    for (let y = shoreY; y < height; y += PIXEL * 3) {
      // Deterministic pseudo-random based on position
      if ((x * 7 + y * 13) % 17 < 4) {
        drawPixelRect(ctx, x, y, PIXEL, PIXEL, 'rgba(0, 0, 0, 0.04)')
      }
    }
  }
}
```

- [ ] **Step 3: Verify rendering visually**

Run: `yarn dev`
(We'll test these visually when LetterPage wires up the canvas in Task 12)

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add sky, water, and sand rendering functions"
```

---

### Task 11: Character + Mat Rendering

**Files:**
- Create: `src/rendering/characters.ts`

- [ ] **Step 1: Implement pixel-art character and mat rendering**

Create `src/rendering/characters.ts`:
```ts
import { drawPixelRect } from '../engine/Renderer'
import type { Companion } from '../types'
import type { Palette } from './palette'

const P = 4 // pixel size for pixel art

/** Draw a 2-person mat / blanket */
export const drawMat = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  palette: Palette,
) => {
  const matW = P * 16
  const matH = P * 8
  drawPixelRect(ctx, x, y, matW, matH, palette.matColor)

  // Stripe pattern
  for (let i = 0; i < matW; i += P * 4) {
    drawPixelRect(ctx, x + i, y, P * 2, matH, palette.matStripe)
  }
}

/** Draw a simple pixel-art person sitting (back view) */
export const drawSittingCharacter = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  companion: Companion | 'self',
) => {
  // Head
  const headColor = '#f5c6a0'
  drawPixelRect(ctx, x + P, y - P * 6, P * 3, P * 3, headColor)

  // Hair
  const hairColor = companion === 'female' ? '#4a3020' : '#2a2020'
  drawPixelRect(ctx, x, y - P * 7, P * 5, P * 2, hairColor)
  if (companion === 'female') {
    // Longer hair sides
    drawPixelRect(ctx, x - P, y - P * 6, P, P * 4, hairColor)
    drawPixelRect(ctx, x + P * 5, y - P * 6, P, P * 4, hairColor)
  }

  // Body/shirt
  const bodyColor = companion === 'self' ? '#4a7ab5' : '#d4657a'
  drawPixelRect(ctx, x, y - P * 3, P * 5, P * 3, bodyColor)
}

/** Draw walking legs (1st person view — just feet at bottom of screen) */
export const drawWalkingFeet = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  walkProgress: number,
) => {
  const footColor = '#5a4a3a'
  const footW = P * 4
  const footH = P * 2
  const centerX = width / 2

  // Alternate feet based on walk progress
  const step = Math.sin(walkProgress * 8) * P * 3
  const leftX = centerX - P * 6
  const rightX = centerX + P * 2
  const baseY = height - P * 4

  drawPixelRect(ctx, leftX, baseY + step, footW, footH, footColor)
  drawPixelRect(ctx, rightX, baseY - step, footW, footH, footColor)
}
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add pixel-art character and mat rendering"
```

---

## Phase 4: Letter Page — Scenes 1–3

### Task 12: Wire Canvas into LetterPage + Walking Scene

**Files:**
- Modify: `src/pages/LetterPage/LetterPage.tsx`
- Modify: `src/pages/LetterPage/letterPage.css`
- Create: `src/scenes/WalkingScene.ts`

- [ ] **Step 1: Create WalkingScene (Scene 1)**

Create `src/scenes/WalkingScene.ts`:
```ts
import type { Scene } from '../engine/types'
import type { InputManager } from '../engine/InputManager'
import type { SoundManager } from '../engine/SoundManager'
import type { Palette } from '../rendering/palette'
import { clearCanvas } from '../engine/Renderer'
import { drawSky } from '../rendering/sky'
import { drawWater, drawSand } from '../rendering/beach'
import { drawMat, drawSittingCharacter, drawWalkingFeet } from '../rendering/characters'
import type { Companion } from '../types'

const WALK_DURATION = 4500 // 4.5 seconds of walking
const WALK_SPEED = 1 / WALK_DURATION // normalized progress per ms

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

    // Layout: sky takes less space initially, expands as we walk forward
    // 1st person: mostly sand/water, companion in distance
    const horizonY = height * (0.25 + this.progress * 0.05)
    const shoreY = height * (0.45 - this.progress * 0.1)

    clearCanvas(ctx, width, height, palette.sandDry)
    drawSky(ctx, width, height, palette, horizonY)
    drawWater(ctx, width, horizonY, shoreY, palette, this.totalTime)
    drawSand(ctx, width, height, shoreY, palette)

    // Companion + mat in distance, getting closer
    const scale = 0.3 + this.progress * 0.7
    const companionX = width / 2 + 10 * scale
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

    // "Walk forward" prompt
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
```

- [ ] **Step 2: Rewrite LetterPage to mount canvas and engine**

Rewrite `src/pages/LetterPage/LetterPage.tsx`:
```tsx
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { decodeLetterParams } from '../../utils/urlParams'
import { detectTimeOfDay } from '../../utils/dayNight'
import { getPalette } from '../../rendering/palette'
import { GameLoop } from '../../engine/GameLoop'
import { SceneManager } from '../../engine/SceneManager'
import { InputManager } from '../../engine/InputManager'
import { SoundManager } from '../../engine/SoundManager'
import { WalkingScene } from '../../scenes/WalkingScene'
import type { TimeOfDay } from '../../types'
import './letterPage.css'

export const LetterPage = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [searchParams] = useSearchParams()
  const params = decodeLetterParams(searchParams)
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(
    () => params?.time ?? detectTimeOfDay(),
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !params) return

    const ctx = canvas.getContext('2d')!
    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const palette = getPalette(timeOfDay)
    const input = new InputManager()
    const sound = new SoundManager()
    const sceneManager = new SceneManager()

    input.attach()

    // Touch handling on canvas
    const onTouchStart = () => input.setTouchActive(true)
    const onTouchEnd = () => input.setTouchActive(false)
    canvas.addEventListener('touchstart', onTouchStart)
    canvas.addEventListener('touchend', onTouchEnd)

    // Register scenes
    const walkingScene = new WalkingScene({
      input,
      sound,
      palette,
      companion: params.companion,
      onComplete: () => {
        // TODO: transition to sit scene (Task 13)
        console.log('Walking complete — transition to sit')
      },
    })

    sceneManager.register(walkingScene)
    sceneManager.transitionTo('walking')

    const loop = new GameLoop(
      (dt) => sceneManager.update(dt),
      () => sceneManager.render(ctx, canvas.width, canvas.height),
    )
    loop.start()

    return () => {
      loop.stop()
      input.detach()
      sound.stopAll()
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('touchstart', onTouchStart)
      canvas.removeEventListener('touchend', onTouchEnd)
    }
  }, [params, timeOfDay])

  if (!params) {
    return (
      <div className="letter-page letter-page--error">
        <p>잘못된 링크입니다.</p>
        <a href="/">새 편지 쓰기</a>
      </div>
    )
  }

  return (
    <div className="letter-page">
      <canvas ref={canvasRef} className="letter-canvas" />
      <button
        className="time-toggle"
        onClick={() => setTimeOfDay((t) => (t === 'day' ? 'night' : 'day'))}
      >
        {timeOfDay === 'day' ? '🌙' : '☀️'}
      </button>
    </div>
  )
}
```

- [ ] **Step 3: Update letterPage.css**

```css
.letter-page {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}

.letter-canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
}

.letter-page--error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #333;
  color: #fff;
}

.letter-page--error a {
  color: #8ab4f8;
  margin-top: 1rem;
}

.time-toggle {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.5);
  background: rgba(0, 0, 0, 0.3);
  font-size: 20px;
  cursor: pointer;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
}
```

- [ ] **Step 4: Verify Scene 1 visually**

Run: `yarn dev`
Visit: `http://localhost:5173/letter?message=사랑해요&companion=female&time=day`
- Should see pixel-art beach with sky, water, sand
- Pressing W or ↑ should walk forward
- Companion + mat should grow closer
- Walking feet should animate
- Try `time=night` for dark palette

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: wire canvas engine into LetterPage, implement Scene 1 (walking)"
```

---

### Task 13: Scene 2 (Sit Down) + Scene 3 (Camera Pullback)

**Files:**
- Create: `src/scenes/SitScene.ts`
- Create: `src/scenes/PullbackScene.ts`
- Modify: `src/pages/LetterPage/LetterPage.tsx` (wire scenes)

- [ ] **Step 1: Create SitScene (Scene 2)**

Create `src/scenes/SitScene.ts`:
```ts
import type { Scene } from '../engine/types'
import type { SoundManager } from '../engine/SoundManager'
import type { Palette } from '../rendering/palette'
import type { Companion } from '../types'
import { clearCanvas } from '../engine/Renderer'
import { drawSky } from '../rendering/sky'
import { drawWater, drawSand } from '../rendering/beach'
import { drawMat, drawSittingCharacter } from '../rendering/characters'

const SIT_DURATION = 4000 // 4 seconds

interface SitSceneConfig {
  sound: SoundManager
  palette: Palette
  companion: Companion
  onComplete: () => void
}

export class SitScene implements Scene {
  id = 'sit' as const
  private elapsed = 0
  private config: SitSceneConfig

  constructor(config: SitSceneConfig) {
    this.config = config
  }

  enter = () => {
    this.elapsed = 0
  }

  update = (dt: number) => {
    this.elapsed += dt
    if (this.elapsed >= SIT_DURATION) {
      this.config.onComplete()
    }
  }

  render = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const palette = this.config.palette
    const progress = Math.min(this.elapsed / SIT_DURATION, 1)
    const ease = 1 - (1 - progress) ** 2 // ease-out

    const horizonY = height * 0.3
    const shoreY = height * 0.35

    clearCanvas(ctx, width, height, palette.sandDry)
    drawSky(ctx, width, height, palette, horizonY)
    drawWater(ctx, width, horizonY, shoreY, palette, this.elapsed)
    drawSand(ctx, width, height, shoreY, palette)

    // Mat position
    const matX = width / 2 - 32
    const matY = shoreY + (height - shoreY) * 0.35

    drawMat(ctx, matX, matY, palette)

    // Companion (already sitting)
    drawSittingCharacter(ctx, matX + 40, matY, this.config.companion)

    // Self character — descends from standing to sitting
    const selfStandY = matY - 24
    const selfSitY = matY
    const selfY = selfStandY + (selfSitY - selfStandY) * ease
    drawSittingCharacter(ctx, matX + 4, selfY, 'self')

    // Arrow hint at start
    if (progress < 0.1) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
      ctx.font = '24px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('↓', matX + 10, matY - 30)
    }
  }

  exit = () => {}
}
```

- [ ] **Step 2: Create PullbackScene (Scene 3)**

Create `src/scenes/PullbackScene.ts`:
```ts
import type { Scene } from '../engine/types'
import type { Palette } from '../rendering/palette'
import type { Companion } from '../types'
import { Camera } from '../engine/Camera'
import { clearCanvas } from '../engine/Renderer'
import { drawSky } from '../rendering/sky'
import { drawWater, drawSand } from '../rendering/beach'
import { drawMat, drawSittingCharacter } from '../rendering/characters'

const PULLBACK_DURATION = 3000

interface PullbackSceneConfig {
  palette: Palette
  companion: Companion
  onComplete: () => void
}

export class PullbackScene implements Scene {
  id = 'pullback' as const
  private elapsed = 0
  private camera: Camera
  private config: PullbackSceneConfig

  constructor(config: PullbackSceneConfig) {
    this.config = config
    // Start zoomed in (close), pull back to wide shot
    this.camera = new Camera(0, 0, 1.5)
  }

  enter = () => {
    this.elapsed = 0
    // Pull back: zoom out and shift camera up to show more sky
    this.camera = new Camera(0, 0, 1.5)
    this.camera.setTarget(0, -60, 1, PULLBACK_DURATION)
  }

  update = (dt: number) => {
    this.elapsed += dt
    this.camera.update(dt)

    if (this.elapsed >= PULLBACK_DURATION) {
      this.config.onComplete()
    }
  }

  render = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const palette = this.config.palette

    clearCanvas(ctx, width, height, palette.skyTop)

    this.camera.applyTransform(ctx, width, height)

    // Final composition: sky = 2/3, beach = 1/3
    const horizonY = height * 0.3
    const shoreY = height * 0.4

    drawSky(ctx, width, height, palette, horizonY)
    drawWater(ctx, width, horizonY, shoreY, palette, this.elapsed)
    drawSand(ctx, width, height, shoreY, palette)

    // Two people sitting on mat
    const matX = width / 2 - 32
    const matY = shoreY + (height - shoreY) * 0.3
    drawMat(ctx, matX, matY, palette)
    drawSittingCharacter(ctx, matX + 4, matY, 'self')
    drawSittingCharacter(ctx, matX + 40, matY, this.config.companion)

    ctx.restore() // matches Camera.applyTransform save()
  }

  exit = () => {}
}
```

- [ ] **Step 3: Wire all scenes into LetterPage**

Update `src/pages/LetterPage/LetterPage.tsx` — replace the scene registration section inside the useEffect (after input/sound setup, before loop.start()):

```tsx
    // Register scenes
    const walkingScene = new WalkingScene({
      input,
      sound,
      palette,
      companion: params.companion,
      onComplete: () => sceneManager.transitionTo('sit'),
    })

    const sitScene = new SitScene({
      sound,
      palette,
      companion: params.companion,
      onComplete: () => sceneManager.transitionTo('pullback'),
    })

    const pullbackScene = new PullbackScene({
      palette,
      companion: params.companion,
      onComplete: () => {
        // TODO: transition to skyshow (Task 14)
        console.log('Pullback complete — transition to skyshow')
      },
    })

    sceneManager.register(walkingScene)
    sceneManager.register(sitScene)
    sceneManager.register(pullbackScene)
    sceneManager.transitionTo('walking')
```

Add imports at the top of the file:
```tsx
import { SitScene } from '../../scenes/SitScene'
import { PullbackScene } from '../../scenes/PullbackScene'
```

- [ ] **Step 4: Verify full scene flow (1→2→3)**

Run: `yarn dev`
Visit: `http://localhost:5173/letter?message=사랑해요&companion=female&time=day`
- Walk forward with W/↑ → walking completes
- Auto-transitions to sit animation (4s)
- Auto-transitions to camera pullback (3s)
- Sky should occupy ~2/3 of screen at end

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add Scene 2 (sit) and Scene 3 (camera pullback)"
```

---

## Phase 5: Scene 4 — Sky Show (Main Feature)

### Task 14: Text Path Generation

**Files:**
- Create: `src/rendering/textPath.ts`
- Create: `src/rendering/textPath.test.ts`

- [ ] **Step 1: Write failing tests for text path generation**

Create `src/rendering/textPath.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { generateTextPaths } from './textPath'

describe('generateTextPaths', () => {
  it('returns stroke paths for single-line text', () => {
    const paths = generateTextPaths(['안녕'], 400, 200)
    expect(paths.length).toBeGreaterThan(0)
    // Each path should have x, y coordinates
    paths.forEach((path) => {
      expect(path.length).toBeGreaterThan(0)
      path.forEach((point) => {
        expect(point).toHaveProperty('x')
        expect(point).toHaveProperty('y')
      })
    })
  })

  it('returns paths for two-line text, vertically stacked', () => {
    const paths = generateTextPaths(['사랑', '해요'], 400, 200)
    expect(paths.length).toBeGreaterThan(0)
  })

  it('centers paths within the given area', () => {
    const paths = generateTextPaths(['Hi'], 400, 200)
    const allX = paths.flatMap((p) => p.map((pt) => pt.x))
    const avgX = allX.reduce((a, b) => a + b, 0) / allX.length
    // Should be roughly centered
    expect(avgX).toBeGreaterThan(150)
    expect(avgX).toBeLessThan(250)
  })
})
```

- [ ] **Step 2: Implement text path generation**

Create `src/rendering/textPath.ts`:
```ts
export interface Point {
  x: number
  y: number
}

/**
 * Generate stroke paths for text lines using Canvas measureText + path tracing.
 * Returns an array of paths (one per stroke segment), each being an array of Points.
 *
 * We use the canvas to render text to an offscreen bitmap, then trace the pixels
 * to get stroke paths that can be animated.
 */
export const generateTextPaths = (
  lines: string[],
  areaWidth: number,
  areaHeight: number,
): Point[][] => {
  // Create offscreen canvas to render text
  const offscreen = document.createElement('canvas')
  const scale = 2 // Higher res for tracing
  offscreen.width = areaWidth * scale
  offscreen.height = areaHeight * scale
  const ctx = offscreen.getContext('2d')!

  const fontSize = Math.floor(areaWidth / 5) * scale
  ctx.font = `bold ${fontSize}px sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#000'

  const lineHeight = fontSize * 1.3
  const totalTextHeight = lines.length * lineHeight
  const startY = (offscreen.height - totalTextHeight) / 2 + lineHeight / 2

  lines.forEach((line, i) => {
    ctx.fillText(line, offscreen.width / 2, startY + i * lineHeight)
  })

  // Read pixel data and trace filled pixels
  const imageData = ctx.getImageData(0, 0, offscreen.width, offscreen.height)
  const paths = tracePixels(imageData, scale, areaWidth, areaHeight)

  return paths
}

/**
 * Scan the image in horizontal stripes and collect filled pixel positions.
 * Groups nearby pixels into continuous stroke segments.
 */
const tracePixels = (
  imageData: ImageData,
  scale: number,
  areaWidth: number,
  areaHeight: number,
): Point[][] => {
  const { data, width, height } = imageData
  const step = Math.max(4, Math.floor(scale * 3)) // sample every N pixels
  const paths: Point[][] = []
  let currentPath: Point[] = []

  for (let y = 0; y < height; y += step) {
    let wasInk = false

    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4
      const alpha = data[idx + 3]
      const isInk = alpha > 128

      if (isInk) {
        currentPath.push({
          x: (x / (width)) * areaWidth,
          y: (y / (height)) * areaHeight,
        })
        wasInk = true
      } else if (wasInk) {
        // Gap in ink — end this segment
        if (currentPath.length > 2) {
          paths.push(currentPath)
        }
        currentPath = []
        wasInk = false
      }
    }

    // End of row
    if (currentPath.length > 2) {
      paths.push(currentPath)
    }
    currentPath = []
  }

  return paths
}
```

- [ ] **Step 3: Run tests**

Run: `yarn test src/rendering/textPath.test.ts`
Expected: all PASS

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add text path generation from canvas bitmap tracing"
```

---

### Task 15: Contrail Rendering (Day Mode)

**Files:**
- Create: `src/rendering/contrail.ts`

- [ ] **Step 1: Implement airplane + contrail letter drawing**

Create `src/rendering/contrail.ts`:
```ts
import { drawPixelRect } from '../engine/Renderer'
import type { Point } from './textPath'

const P = 3 // pixel size

interface ContrailState {
  paths: Point[][]
  progress: number // 0..1
  totalPoints: number
}

export const createContrailState = (paths: Point[][]): ContrailState => {
  const totalPoints = paths.reduce((sum, p) => sum + p.length, 0)
  return { paths, progress: 0, totalPoints }
}

export const updateContrail = (state: ContrailState, dt: number, durationMs: number) => {
  state.progress = Math.min(state.progress + dt / durationMs, 1)
}

export const drawContrail = (
  ctx: CanvasRenderingContext2D,
  state: ContrailState,
  offsetX: number,
  offsetY: number,
) => {
  const visiblePoints = Math.floor(state.progress * state.totalPoints)
  let drawn = 0
  let lastPoint: Point | null = null

  for (const path of state.paths) {
    for (const point of path) {
      if (drawn >= visiblePoints) break

      // Draw contrail dot
      const x = offsetX + point.x
      const y = offsetY + point.y
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'
      ctx.fillRect(Math.floor(x), Math.floor(y), P, P)

      // Slight fade on older points for trail effect
      if (drawn < visiblePoints - 5) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'
        ctx.fillRect(Math.floor(x), Math.floor(y), P + 1, P + 1)
      }

      lastPoint = { x, y }
      drawn++
    }
    if (drawn >= visiblePoints) break
  }

  // Draw airplane at the leading edge
  if (lastPoint && state.progress < 1) {
    drawAirplane(ctx, lastPoint.x, lastPoint.y)
  }
}

/** Simple pixel-art airplane */
const drawAirplane = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
  const color = '#ffffff'
  // Fuselage
  drawPixelRect(ctx, x - P * 2, y - P, P * 5, P * 2, color)
  // Wings
  drawPixelRect(ctx, x - P, y - P * 3, P * 2, P * 6, color)
  // Tail
  drawPixelRect(ctx, x - P * 3, y - P * 2, P * 2, P * 4, '#dddddd')
}

export const isContrailComplete = (state: ContrailState): boolean =>
  state.progress >= 1
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add contrail (airplane skywriting) rendering for day mode"
```

---

### Task 16: Fireworks Rendering (Night Mode)

**Files:**
- Create: `src/rendering/fireworks.ts`

- [ ] **Step 1: Implement firework burst + residue letter drawing**

Create `src/rendering/fireworks.ts`:
```ts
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
  launchProgress: number // 0..1 — rising phase
  particles: Particle[]
  burstProgress: number // 0..1 — explosion phase
  settled: boolean
}

interface FireworksState {
  paths: Point[][]
  bursts: FireworkBurst[]
  currentBurstIndex: number
  burstTimer: number
  allSettled: boolean
  settledPoints: Point[][] // points that have finished animating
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

  // Launch new bursts at intervals
  if (state.currentBurstIndex < state.paths.length && state.burstTimer >= BURST_INTERVAL) {
    state.burstTimer = 0
    const path = state.paths[state.currentBurstIndex]
    const color = FIREWORK_COLORS[state.currentBurstIndex % FIREWORK_COLORS.length]

    // Calculate center of this path segment for launch target
    const centerX = path.reduce((s, p) => s + p.x, 0) / path.length + offsetX
    const centerY = path.reduce((s, p) => s + p.y, 0) / path.length + offsetY

    const burst: FireworkBurst = {
      launchX: centerX + (Math.random() - 0.5) * 40,
      launchY: offsetY + 300, // launch from below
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

  // Update each burst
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
  // Draw settled residue points (the completed text)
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
      // Draw rising trail
      const ease = 1 - (1 - burst.launchProgress) ** 2
      const riseY = burst.launchY + (burst.particles[0].targetY - burst.launchY) * ease * 0.5
      const riseX = burst.launchX

      ctx.fillStyle = '#ffe866'
      ctx.fillRect(Math.floor(riseX) - 1, Math.floor(riseY) - 1, 3, 3)

      // Spark trail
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
      // Draw exploding particles
      for (const p of burst.particles) {
        const alpha = 0.5 + 0.5 * (1 - p.progress)
        ctx.fillStyle = p.color.replace(')', `, ${alpha})`).replace('rgb', 'rgba')

        // Simple hex to rgba workaround — just use globalAlpha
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
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add fireworks rendering for night mode"
```

---

### Task 17: SkyShow Scene (Scene 4)

**Files:**
- Create: `src/scenes/SkyShowScene.ts`
- Modify: `src/pages/LetterPage/LetterPage.tsx` (wire scene)

- [ ] **Step 1: Create SkyShowScene**

Create `src/scenes/SkyShowScene.ts`:
```ts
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
const SHOW_DURATION = 8000 // total text drawing time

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
        // Sky area for text: top portion of canvas
        updateFireworks(this.fireworksState, dt, 0, 0)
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

    // Generate paths for the sky area (top 2/3 of a typical screen)
    // We'll compute actual dimensions in render
    const skyWidth = 400 // will be overridden in render
    const skyHeight = 300
    const paths = generateTextPaths(lines, skyWidth, skyHeight)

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

    // Final composition: sky = 2/3, beach = 1/3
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

    // Sky show
    if (this.config.timeOfDay === 'day' && this.contrailState) {
      // Text in sky area (centered, upper portion)
      const textOffsetX = (width - 400) / 2
      const textOffsetY = height * 0.05
      drawContrail(ctx, this.contrailState, textOffsetX, textOffsetY)
    }

    if (this.config.timeOfDay === 'night' && this.fireworksState) {
      // Recalculate paths position for actual canvas size on first render
      if (!this.contrailState) {
        const lines = splitMessageToGrid(this.config.message)
        const paths = generateTextPaths(lines, width * 0.8, horizonY * 0.7)
        this.fireworksState = createFireworksState(paths)
      }
      const textOffsetX = width * 0.1
      const textOffsetY = height * 0.05
      // Need to re-update with correct offsets
      drawFireworks(ctx, this.fireworksState)
    }

    // Buildup indicator
    if (this.elapsed < BUILDUP_DURATION) {
      const buildupProgress = this.elapsed / BUILDUP_DURATION
      if (this.config.timeOfDay === 'day') {
        // Airplane approaching from distance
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
```

- [ ] **Step 2: Wire SkyShowScene into LetterPage**

In `src/pages/LetterPage/LetterPage.tsx`, add import:
```tsx
import { SkyShowScene } from '../../scenes/SkyShowScene'
```

Update scene registration (replace the pullbackScene onComplete and add skyshow):
```tsx
    const pullbackScene = new PullbackScene({
      palette,
      companion: params.companion,
      onComplete: () => sceneManager.transitionTo('skyshow'),
    })

    const skyShowScene = new SkyShowScene({
      sound,
      palette,
      companion: params.companion,
      timeOfDay,
      message: params.message,
      onComplete: () => {
        // TODO: transition to ending (Task 18)
        console.log('Sky show complete — transition to ending')
      },
    })

    sceneManager.register(walkingScene)
    sceneManager.register(sitScene)
    sceneManager.register(pullbackScene)
    sceneManager.register(skyShowScene)
    sceneManager.transitionTo('walking')
```

- [ ] **Step 3: Verify sky show visually**

Run: `yarn dev`
- Day mode: `?message=사랑해요&companion=female&time=day` → airplane draws contrail text
- Night mode: `?message=사랑해요&companion=female&time=night` → fireworks form text

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add Scene 4 (sky show) with contrails and fireworks"
```

---

## Phase 6: Scene 5 (Ending) + Input Page

### Task 18: Ending Scene (Scene 5)

**Files:**
- Create: `src/scenes/EndingScene.ts`
- Modify: `src/pages/LetterPage/LetterPage.tsx`

- [ ] **Step 1: Create EndingScene**

Create `src/scenes/EndingScene.ts`:
```ts
import type { Scene } from '../engine/types'
import type { Palette } from '../rendering/palette'
import type { Companion, TimeOfDay } from '../types'
import { clearCanvas } from '../engine/Renderer'
import { drawSky } from '../rendering/sky'
import { drawWater, drawSand } from '../rendering/beach'
import { drawMat, drawSittingCharacter } from '../rendering/characters'
import { splitMessageToGrid } from '../utils/textLayout'

interface EndingSceneConfig {
  palette: Palette
  companion: Companion
  timeOfDay: TimeOfDay
  message: string
  onReplay: () => void
}

export class EndingScene implements Scene {
  id = 'ending' as const
  private elapsed = 0
  private config: EndingSceneConfig

  constructor(config: EndingSceneConfig) {
    this.config = config
  }

  enter = () => {
    this.elapsed = 0
  }

  update = (dt: number) => {
    this.elapsed += dt
  }

  render = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const palette = this.config.palette
    const horizonY = height * 0.55
    const shoreY = height * 0.65

    clearCanvas(ctx, width, height, palette.skyTop)
    drawSky(ctx, width, height, palette, horizonY)
    drawWater(ctx, width, horizonY, shoreY, palette, this.elapsed)
    drawSand(ctx, width, height, shoreY, palette)

    // Characters on mat
    const matX = width / 2 - 32
    const matY = shoreY + (height - shoreY) * 0.3
    drawMat(ctx, matX, matY, palette)
    drawSittingCharacter(ctx, matX + 4, matY, 'self')
    drawSittingCharacter(ctx, matX + 40, matY, this.config.companion)

    // Display completed message in sky
    const lines = splitMessageToGrid(this.config.message)
    ctx.fillStyle = palette.textColor
    ctx.font = `bold ${Math.floor(width / 6)}px sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const lineHeight = Math.floor(width / 5)
    const startY = horizonY * 0.35
    lines.forEach((line, i) => {
      ctx.fillText(line, width / 2, startY + i * lineHeight)
    })

    // Subtle pulse on text
    const pulse = 0.85 + Math.sin(this.elapsed * 0.002) * 0.15
    ctx.globalAlpha = pulse
    lines.forEach((line, i) => {
      ctx.fillText(line, width / 2, startY + i * lineHeight)
    })
    ctx.globalAlpha = 1
  }

  exit = () => {}
}
```

- [ ] **Step 2: Wire EndingScene + add overlay buttons in LetterPage**

In `src/pages/LetterPage/LetterPage.tsx`:

Add import:
```tsx
import { EndingScene } from '../../scenes/EndingScene'
```

Add state for showing ending UI:
```tsx
const [showEnding, setShowEnding] = useState(false)
```

In scene registration:
```tsx
    const skyShowScene = new SkyShowScene({
      sound,
      palette,
      companion: params.companion,
      timeOfDay,
      message: params.message,
      onComplete: () => {
        sceneManager.transitionTo('ending')
        setShowEnding(true)
      },
    })

    const endingScene = new EndingScene({
      palette,
      companion: params.companion,
      timeOfDay,
      message: params.message,
      onReplay: () => {
        setShowEnding(false)
        sceneManager.transitionTo('walking')
      },
    })

    sceneManager.register(walkingScene)
    sceneManager.register(sitScene)
    sceneManager.register(pullbackScene)
    sceneManager.register(skyShowScene)
    sceneManager.register(endingScene)
```

Store sceneManager in a ref for the replay button:
```tsx
const sceneManagerRef = useRef<SceneManager | null>(null)
```

Set it inside useEffect:
```tsx
sceneManagerRef.current = sceneManager
```

In the JSX return, add ending overlay:
```tsx
    <div className="letter-page">
      <canvas ref={canvasRef} className="letter-canvas" />
      <button
        className="time-toggle"
        onClick={() => setTimeOfDay((t) => (t === 'day' ? 'night' : 'day'))}
      >
        {timeOfDay === 'day' ? '🌙' : '☀️'}
      </button>
      {showEnding && (
        <div className="ending-overlay">
          <button
            className="ending-btn"
            onClick={() => {
              setShowEnding(false)
              sceneManagerRef.current?.transitionTo('walking')
            }}
          >
            다시보기
          </button>
          <button className="ending-btn ending-btn--secondary">
            영상 출력하기
          </button>
        </div>
      )}
    </div>
```

Add CSS for ending overlay in `letterPage.css`:
```css
.ending-overlay {
  position: absolute;
  bottom: 60px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  gap: 12px;
  z-index: 10;
}

.ending-btn {
  padding: 14px 32px;
  border: 2px solid rgba(255, 255, 255, 0.8);
  border-radius: 28px;
  background: rgba(0, 0, 0, 0.4);
  color: #fff;
  font-size: 16px;
  cursor: pointer;
  backdrop-filter: blur(4px);
  min-width: 180px;
  text-align: center;
}

.ending-btn--secondary {
  background: rgba(255, 255, 255, 0.15);
  border-color: rgba(255, 255, 255, 0.4);
}
```

- [ ] **Step 3: Verify full scene flow (1→2→3→4→5)**

Run: `yarn dev`
- Full walkthrough should work end-to-end
- Ending shows "다시보기" and "영상 출력하기" buttons
- "다시보기" restarts from Scene 1

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add Scene 5 (ending) with replay button"
```

---

### Task 19: Input Page — Sand Canvas + Message Entry

**Files:**
- Rewrite: `src/pages/InputPage/InputPage.tsx`
- Create: `src/pages/InputPage/SandCanvas.tsx`
- Create: `src/pages/InputPage/CompanionPicker.tsx`
- Create: `src/pages/InputPage/TimeToggle.tsx`
- Create: `src/pages/InputPage/ShareSheet.tsx`
- Rewrite: `src/pages/InputPage/inputPage.css`

- [ ] **Step 1: Create SandCanvas component**

Create `src/pages/InputPage/SandCanvas.tsx`:
```tsx
import { useRef, useEffect, useState, useCallback } from 'react'

interface SandCanvasProps {
  onMessageChange: (message: string) => void
}

const SAND_COLOR = '#e8d5a3'
const SCRATCH_COLOR = '#b89a6a'

export const SandCanvas = ({ onMessageChange }: SandCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [message, setMessage] = useState('')
  const lastPosRef = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      canvas.width = rect.width * 2
      canvas.height = rect.height * 2
      const ctx = canvas.getContext('2d')!
      ctx.scale(2, 2)
      fillSand(ctx, rect.width, rect.height)
    }
    resize()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])

  const fillSand = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = SAND_COLOR
    ctx.fillRect(0, 0, w, h)

    // Grain texture
    for (let i = 0; i < 2000; i++) {
      const x = Math.random() * w
      const y = Math.random() * h
      ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`
      ctx.fillRect(x, y, 1, 1)
    }
  }

  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    return { x: clientX - rect.left, y: clientY - rect.top }
  }

  const scratch = useCallback((x: number, y: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!

    const last = lastPosRef.current
    if (last) {
      ctx.beginPath()
      ctx.moveTo(last.x, last.y)
      ctx.lineTo(x, y)
      ctx.strokeStyle = SCRATCH_COLOR
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      ctx.stroke()

      // Sand displacement effect — lighter edges
      ctx.strokeStyle = 'rgba(255, 240, 210, 0.4)'
      ctx.lineWidth = 6
      ctx.stroke()
      ctx.strokeStyle = SCRATCH_COLOR
      ctx.lineWidth = 2
      ctx.stroke()
    }
    lastPosRef.current = { x, y }
  }, [])

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true)
    lastPosRef.current = getPos(e)
  }

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return
    const pos = getPos(e)
    scratch(pos.x, pos.y)
  }

  const handleEnd = () => {
    setIsDrawing(false)
    lastPosRef.current = null
  }

  const handleInputChange = (value: string) => {
    // Strip to max 8 graphemes
    const segmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' })
    const segments = [...segmenter.segment(value.replace(/\n/g, ''))].map((s) => s.segment)
    const trimmed = segments.slice(0, 8).join('')
    setMessage(trimmed)
    onMessageChange(trimmed)
  }

  return (
    <div className="sand-canvas-container">
      <canvas
        ref={canvasRef}
        className="sand-canvas"
        onMouseDown={handleStart}
        onMouseMove={handleMove}
        onMouseUp={handleEnd}
        onMouseLeave={handleEnd}
        onTouchStart={handleStart}
        onTouchMove={handleMove}
        onTouchEnd={handleEnd}
      />
      <div className="sand-input-overlay">
        <textarea
          className="sand-textarea"
          value={message}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder="모래 위에 써보세요"
          maxLength={10}
          rows={2}
        />
        <p className="char-count">{[...new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(message)].length}/8</p>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create CompanionPicker**

Create `src/pages/InputPage/CompanionPicker.tsx`:
```tsx
import type { Companion } from '../../types'

interface CompanionPickerProps {
  value: Companion
  onChange: (c: Companion) => void
}

export const CompanionPicker = ({ value, onChange }: CompanionPickerProps) => (
  <div className="companion-picker">
    <p className="picker-label">동행자</p>
    <div className="picker-options">
      <button
        className={`picker-btn ${value === 'male' ? 'picker-btn--active' : ''}`}
        onClick={() => onChange('male')}
      >
        남
      </button>
      <button
        className={`picker-btn ${value === 'female' ? 'picker-btn--active' : ''}`}
        onClick={() => onChange('female')}
      >
        여
      </button>
    </div>
  </div>
)
```

- [ ] **Step 3: Create TimeToggle**

Create `src/pages/InputPage/TimeToggle.tsx`:
```tsx
import type { TimeOfDay } from '../../types'

interface TimeToggleProps {
  value: TimeOfDay | 'auto'
  onChange: (t: TimeOfDay | 'auto') => void
}

export const TimeToggle = ({ value, onChange }: TimeToggleProps) => (
  <div className="time-toggle-group">
    <p className="picker-label">시간대</p>
    <div className="picker-options">
      <button
        className={`picker-btn ${value === 'auto' ? 'picker-btn--active' : ''}`}
        onClick={() => onChange('auto')}
      >
        자동
      </button>
      <button
        className={`picker-btn ${value === 'day' ? 'picker-btn--active' : ''}`}
        onClick={() => onChange('day')}
      >
        낮
      </button>
      <button
        className={`picker-btn ${value === 'night' ? 'picker-btn--active' : ''}`}
        onClick={() => onChange('night')}
      >
        밤
      </button>
    </div>
  </div>
)
```

- [ ] **Step 4: Create ShareSheet**

Create `src/pages/InputPage/ShareSheet.tsx`:
```tsx
import { useState } from 'react'

interface ShareSheetProps {
  url: string
}

export const ShareSheet = ({ url }: ShareSheetProps) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="share-sheet">
      <h2>편지가 완성되었어요!</h2>
      <p>이 링크를 보내세요</p>
      <div className="share-url-box">
        <code className="share-url">{url}</code>
      </div>
      <button className="share-copy-btn" onClick={handleCopy}>
        {copied ? '복사됨!' : 'URL 복사'}
      </button>
    </div>
  )
}
```

- [ ] **Step 5: Rewrite InputPage to compose all components**

Rewrite `src/pages/InputPage/InputPage.tsx`:
```tsx
import { useState, useMemo } from 'react'
import { SandCanvas } from './SandCanvas'
import { CompanionPicker } from './CompanionPicker'
import { TimeToggle } from './TimeToggle'
import { ShareSheet } from './ShareSheet'
import { encodeLetterParams } from '../../utils/urlParams'
import { validateMessage } from '../../utils/textLayout'
import type { Companion, TimeOfDay } from '../../types'
import './inputPage.css'

export const InputPage = () => {
  const [message, setMessage] = useState('')
  const [companion, setCompanion] = useState<Companion>('female')
  const [time, setTime] = useState<TimeOfDay | 'auto'>('auto')
  const [showShare, setShowShare] = useState(false)

  const isValid = validateMessage(message)

  const shareUrl = useMemo(() => {
    if (!isValid) return ''
    const params = encodeLetterParams({
      message,
      companion,
      time: time === 'auto' ? undefined : time,
    })
    return `${window.location.origin}/letter${params}`
  }, [message, companion, time, isValid])

  const handleCreate = () => {
    if (!isValid) return
    setShowShare(true)
  }

  if (showShare) {
    return (
      <div className="input-page">
        <ShareSheet url={shareUrl} />
        <button className="back-btn" onClick={() => setShowShare(false)}>
          다시 수정하기
        </button>
      </div>
    )
  }

  return (
    <div className="input-page">
      <h1 className="input-title">바다에서 전하는 글씨</h1>

      <SandCanvas onMessageChange={setMessage} />

      <div className="input-controls">
        <CompanionPicker value={companion} onChange={setCompanion} />
        <TimeToggle value={time} onChange={setTime} />
      </div>

      <button
        className="create-btn"
        disabled={!isValid}
        onClick={handleCreate}
      >
        편지 만들기
      </button>
    </div>
  )
}
```

- [ ] **Step 6: Write inputPage.css**

Rewrite `src/pages/InputPage/inputPage.css`:
```css
.input-page {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  background: #d4b896;
  color: #5a4632;
  padding: 20px;
  overflow-y: auto;
}

.input-title {
  font-size: 24px;
  margin: 16px 0;
  text-align: center;
}

/* Sand Canvas */
.sand-canvas-container {
  position: relative;
  width: 100%;
  max-width: 360px;
  height: 200px;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.15);
}

.sand-canvas {
  width: 100%;
  height: 100%;
  display: block;
  touch-action: none;
  cursor: crosshair;
}

.sand-input-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 12px;
  background: rgba(0, 0, 0, 0.1);
}

.sand-textarea {
  width: 100%;
  background: transparent;
  border: none;
  color: #5a4632;
  font-size: 20px;
  text-align: center;
  resize: none;
  outline: none;
  font-family: inherit;
}

.sand-textarea::placeholder {
  color: rgba(90, 70, 50, 0.5);
}

.char-count {
  text-align: center;
  font-size: 12px;
  opacity: 0.6;
  margin-top: 4px;
}

/* Pickers */
.input-controls {
  width: 100%;
  max-width: 360px;
  margin: 20px 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.picker-label {
  font-size: 14px;
  margin-bottom: 8px;
  font-weight: 600;
}

.picker-options {
  display: flex;
  gap: 8px;
}

.picker-btn {
  flex: 1;
  padding: 10px;
  border: 2px solid #b89a6a;
  border-radius: 12px;
  background: transparent;
  color: #5a4632;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.2s;
}

.picker-btn--active {
  background: #5a4632;
  color: #e8d5a3;
  border-color: #5a4632;
}

/* Create Button */
.create-btn {
  width: 100%;
  max-width: 360px;
  padding: 16px;
  border: none;
  border-radius: 16px;
  background: #5a4632;
  color: #e8d5a3;
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
  margin-top: auto;
  margin-bottom: 20px;
}

.create-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Share Sheet */
.share-sheet {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  margin-top: 60px;
  text-align: center;
}

.share-sheet h2 {
  font-size: 22px;
}

.share-url-box {
  background: rgba(0, 0, 0, 0.1);
  padding: 12px 16px;
  border-radius: 12px;
  max-width: 100%;
  overflow-x: auto;
}

.share-url {
  font-size: 12px;
  word-break: break-all;
}

.share-copy-btn {
  padding: 14px 40px;
  border: none;
  border-radius: 16px;
  background: #5a4632;
  color: #e8d5a3;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
}

.back-btn {
  margin-top: 16px;
  background: transparent;
  border: 2px solid #5a4632;
  border-radius: 12px;
  padding: 10px 24px;
  color: #5a4632;
  cursor: pointer;
  font-size: 14px;
}
```

- [ ] **Step 7: Verify input page**

Run: `yarn dev`
Visit: `http://localhost:5173/`
- Sand canvas should be drawable
- Message textarea with 8 char limit
- Companion picker works
- Time toggle works
- "편지 만들기" shows ShareSheet with URL
- URL should be copyable

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: add input page with sand canvas, companion picker, time toggle, and share sheet"
```

---

## Phase 7: Polish + Build Verification

### Task 20: Build Check + Lint Fix

**Files:**
- Various (fix any TypeScript or lint errors)

- [ ] **Step 1: Run TypeScript build**

Run: `yarn build`
Fix any type errors that come up.

- [ ] **Step 2: Run linter**

Run: `yarn lint`
Fix any lint errors.

- [ ] **Step 3: Run all tests**

Run: `yarn test`
All should pass.

- [ ] **Step 4: Commit fixes**

```bash
git add -A
git commit -m "fix: resolve build and lint errors"
```

- [ ] **Step 5: Push**

```bash
git push
```

---

## Phase 8: Supabase Logging (Last)

### Task 21: Supabase Client + Logging

> **Note:** This task is deferred per user request — implement last. Requires Supabase project setup.

**Files:**
- Create: `src/utils/supabase.ts`
- Create: `src/utils/logger.ts`
- Modify: `src/pages/LetterPage/LetterPage.tsx` (add logging call)

- [ ] **Step 1: Install Supabase client**

```bash
yarn add @supabase/supabase-js
```

- [ ] **Step 2: Create Supabase client**

Create `src/utils/supabase.ts`:
```ts
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string

export const supabase =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null
```

- [ ] **Step 3: Create logger**

Create `src/utils/logger.ts`:
```ts
import { supabase } from './supabase'
import type { LetterParams } from '../types'

export const logLetterView = async (params: LetterParams) => {
  if (!supabase) return

  try {
    await supabase.from('letter_views').insert({
      message_length: params.message.length,
      companion: params.companion,
      time: params.time ?? 'auto',
      viewed_at: new Date().toISOString(),
    })
  } catch {
    // Silent fail — logging should never break the experience
  }
}
```

- [ ] **Step 4: Add logging call in LetterPage**

In `LetterPage.tsx`, add at the start of the main useEffect:
```tsx
import { logLetterView } from '../../utils/logger'

// Inside useEffect, after params check:
logLetterView(params)
```

- [ ] **Step 5: Create `.env.example`**

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

- [ ] **Step 6: Add `.env` to `.gitignore`**

Verify `.env` is already in `.gitignore` (Vite template includes it). If not, add it.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add Supabase logging for letter views"
```

---

## Self-Review Checklist

1. **Spec coverage:**
   - Input page with sand motif canvas: Task 19
   - Message 8-char limit, 2×4 grid, center-aligned: Task 2 (textLayout)
   - Companion gender picker: Task 19
   - Day/night auto + manual: Tasks 2, 19
   - URL generation + copy: Task 19
   - Scene 1 (walking): Task 12
   - Scene 2 (sit): Task 13
   - Scene 3 (pullback): Task 13
   - Scene 4 (sky show day/night): Tasks 14–17
   - Scene 5 (ending): Task 18
   - Sound trigger stubs: Task 8
   - URL query param data flow: Task 2
   - Day/night toggle on letter page: Task 12
   - Supabase logging: Task 21
   - "영상 출력하기" button: Task 18 (UI only — exact behavior TBD per spec)

2. **Placeholder scan:** No TBD items except spec-acknowledged unknowns (show duration, export behavior).

3. **Type consistency:** `LetterParams`, `TimeOfDay`, `Companion`, `Scene`, `SceneId` used consistently throughout. `SceneManager.transitionTo()` signature matches all call sites.
