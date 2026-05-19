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

  const scratch = useCallback((_x: number, _y: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!

    const last = lastPosRef.current
    if (last) {
      ctx.beginPath()
      ctx.moveTo(last.x, last.y)
      ctx.lineTo(_x, _y)
      ctx.strokeStyle = SCRATCH_COLOR
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      ctx.stroke()

      ctx.strokeStyle = 'rgba(255, 240, 210, 0.4)'
      ctx.lineWidth = 6
      ctx.stroke()
      ctx.strokeStyle = SCRATCH_COLOR
      ctx.lineWidth = 2
      ctx.stroke()
    }
    lastPosRef.current = { x: _x, y: _y }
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
        <p className="char-count">
          {[...new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(message)].length}/8
        </p>
      </div>
    </div>
  )
}
