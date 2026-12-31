import { fitWithin } from './geometry'

export const MAX_DATA_URL_BYTES = 300 * 1024
const QUALITIES = [0.92, 0.86, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3]

export type EncodedPhoto = {
  dataUrl: string
  mimeType: 'image/jpeg' | 'image/webp' | 'image/png'
  width: number
  height: number
  bytes: number
}

export type PhotoSource = {
  dataUrl: string
  width: number
  height: number
}

/**
 * Reduce a la mitad por pasos. Un solo salto desde el tamaño de la cámara
 * inventa rayas y manchas en las telas con trama.
 */
export function drawReduced(source: CanvasImageSource, sourceWidth: number, sourceHeight: number, width: number, height: number): HTMLCanvasElement {
  let current = source
  let currentWidth = sourceWidth
  let currentHeight = sourceHeight
  for (;;) {
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(width, Math.ceil(currentWidth / 2))
    canvas.height = Math.max(height, Math.ceil(currentHeight / 2))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas no disponible')
    context.imageSmoothingQuality = 'high'
    context.drawImage(current, 0, 0, canvas.width, canvas.height)
    // Safari guarda poca memoria para canvas: se libera cada paso intermedio.
    if (current instanceof HTMLCanvasElement) current.width = 0
    if (canvas.width === width && canvas.height === height) return canvas
    current = canvas
    currentWidth = canvas.width
    currentHeight = canvas.height
  }
}

export async function preparePhotoSource(file: File): Promise<PhotoSource> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('No pude leer esta foto. Prueba con otro archivo de imagen.')
  }

  try {
    const dimensions = fitWithin(bitmap.width, bitmap.height)
    const canvas = drawReduced(bitmap, bitmap.width, bitmap.height, dimensions.width, dimensions.height)
    return { ...dimensions, dataUrl: canvas.toDataURL('image/jpeg', 0.96) }
  } catch {
    throw new Error('No pude preparar esta foto. Prueba con otra imagen.')
  } finally {
    bitmap.close()
  }
}

export function dataUrlBytes(dataUrl: string): number {
  return new TextEncoder().encode(dataUrl).byteLength
}

function mimeFromDataUrl(dataUrl: string): EncodedPhoto['mimeType'] {
  if (dataUrl.startsWith('data:image/webp')) return 'image/webp'
  if (dataUrl.startsWith('data:image/jpeg')) return 'image/jpeg'
  return 'image/png'
}

function resultFrom(canvas: HTMLCanvasElement, dataUrl: string): EncodedPhoto {
  return {
    dataUrl,
    mimeType: mimeFromDataUrl(dataUrl),
    width: canvas.width,
    height: canvas.height,
    bytes: dataUrlBytes(dataUrl),
  }
}

function nextTurn(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

function smallerCopy(source: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(64, Math.round(source.width * 0.85))
  canvas.height = Math.max(64, Math.round(source.height * 0.85))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Este navegador no pudo preparar la foto.')
  context.imageSmoothingQuality = 'high'
  context.drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas
}

export async function encodePhoto(
  source: HTMLCanvasElement,
  { transparent = false, maxBytes = MAX_DATA_URL_BYTES }: { transparent?: boolean; maxBytes?: number } = {},
): Promise<EncodedPhoto> {
  let canvas = source

  for (let resizeAttempt = 0; resizeAttempt < 14; resizeAttempt += 1) {
    const requestedType = transparent ? 'image/webp' : 'image/jpeg'
    for (const quality of QUALITIES) {
      const dataUrl = canvas.toDataURL(requestedType, quality)
      const result = resultFrom(canvas, dataUrl)
      if (result.bytes <= maxBytes) return result
      // Un navegador sin WebP devuelve PNG: la calidad no cambia ese resultado.
      if (transparent && result.mimeType === 'image/png') break
      await nextTurn()
    }

    if (canvas.width <= 64 && canvas.height <= 64) break
    canvas = smallerCopy(canvas)
    await nextTurn()
  }

  throw new Error('No pude dejar la foto por debajo de 300 KB. Prueba con otro encuadre.')
}
