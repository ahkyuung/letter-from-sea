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
