export interface Point {
  x: number
  y: number
}

export const generateTextPaths = (
  lines: string[],
  areaWidth: number,
  areaHeight: number,
): Point[][] => {
  const offscreen = document.createElement('canvas')
  const scale = 2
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

  const imageData = ctx.getImageData(0, 0, offscreen.width, offscreen.height)
  return tracePixels(imageData, areaWidth, areaHeight)
}

const tracePixels = (
  imageData: ImageData,
  areaWidth: number,
  areaHeight: number,
): Point[][] => {
  const { data, width, height } = imageData
  const step = Math.max(4, Math.floor(6))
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
          x: (x / width) * areaWidth,
          y: (y / height) * areaHeight,
        })
        wasInk = true
      } else if (wasInk) {
        if (currentPath.length > 2) {
          paths.push(currentPath)
        }
        currentPath = []
        wasInk = false
      }
    }

    if (currentPath.length > 2) {
      paths.push(currentPath)
    }
    currentPath = []
  }

  return paths
}
