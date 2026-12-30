export const CROP_WIDTH = 800
export const CROP_HEIGHT = 1000

export type Crop = {
  zoom: number
  offsetX: number
  offsetY: number
}

export type CropTransform = Crop & {
  scale: number
  width: number
  height: number
}

export function fitWithin(width: number, height: number, maxEdge = 1000): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

export function getCropTransform(
  sourceWidth: number,
  sourceHeight: number,
  crop: Crop,
  outputWidth = CROP_WIDTH,
  outputHeight = CROP_HEIGHT,
): CropTransform {
  const zoom = Math.max(1, crop.zoom)
  const scale = Math.max(outputWidth / sourceWidth, outputHeight / sourceHeight) * zoom
  const width = sourceWidth * scale
  const height = sourceHeight * scale
  const maxOffsetX = Math.max(0, width - outputWidth)
  const maxOffsetY = Math.max(0, height - outputHeight)

  return {
    zoom,
    scale,
    width,
    height,
    offsetX: Math.min(0, Math.max(-maxOffsetX, crop.offsetX)),
    offsetY: Math.min(0, Math.max(-maxOffsetY, crop.offsetY)),
  }
}

export function centeredCrop(sourceWidth: number, sourceHeight: number, zoom = 1): Crop {
  const transform = getCropTransform(sourceWidth, sourceHeight, { zoom, offsetX: 0, offsetY: 0 })
  return {
    zoom,
    offsetX: -(transform.width - CROP_WIDTH) / 2 || 0,
    offsetY: -(transform.height - CROP_HEIGHT) / 2 || 0,
  }
}
