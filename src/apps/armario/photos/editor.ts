import { contentBounds, cutoutProblem } from './backgroundRemoval'
import { removeBackgroundOffscreen } from './backgroundClient'
import { centeredCrop, CROP_HEIGHT, CROP_WIDTH, fitContent, getCropTransform, type Crop } from './geometry'
import { encodePhoto, type EncodedPhoto, type PhotoSource } from './photo'

export function loadPhotoImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('No pude volver a leer la foto. Elígela otra vez.'))
    image.src = dataUrl
  })
}

/** Permite volver a encuadrar o recortar una foto ya guardada. */
export async function sourceFromSaved(dataUrl: string): Promise<PhotoSource> {
  const image = await loadPhotoImage(dataUrl)
  return { dataUrl, width: image.naturalWidth, height: image.naturalHeight }
}

export function initialCrop(source: PhotoSource): Crop {
  return centeredCrop(source.width, source.height)
}

function createFrame(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = CROP_WIDTH
  canvas.height = CROP_HEIGHT
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Este navegador no pudo preparar la foto.')
  return [canvas, context]
}

async function renderCrop(source: PhotoSource, crop: Crop): Promise<[HTMLCanvasElement, CanvasRenderingContext2D]> {
  const image = await loadPhotoImage(source.dataUrl)
  const [canvas, context] = createFrame()
  const transform = getCropTransform(source.width, source.height, crop)
  context.drawImage(image, transform.offsetX, transform.offsetY, transform.width, transform.height)
  return [canvas, context]
}

export async function cropPhoto(source: PhotoSource, crop: Crop): Promise<EncodedPhoto> {
  const [canvas] = await renderCrop(source, crop)
  return encodePhoto(canvas)
}

export async function cutOutPhoto(source: PhotoSource, crop: Crop, intensity: number): Promise<EncodedPhoto> {
  const [canvas, context] = await renderCrop(source, crop)
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
  const result = await removeBackgroundOffscreen({ width: canvas.width, height: canvas.height, data: pixels.data }, { intensity })

  const problem = cutoutProblem(result.conservado)
  const bounds = contentBounds(result)
  if (problem === 'sin-prenda' || !bounds) {
    throw new Error('La prenda se parece demasiado al fondo y se borró casi toda. Baja la intensidad o ponla sobre un fondo de otro color.')
  }
  if (problem === 'sin-cambios') {
    throw new Error('No encontré un fondo liso para quitar. Sube la intensidad o prueba con otro fondo.')
  }

  context.putImageData(new ImageData(new Uint8ClampedArray(result.data), result.width, result.height), 0, 0)
  const [frame, frameContext] = createFrame()
  const target = fitContent(bounds.width, bounds.height)
  frameContext.imageSmoothingQuality = 'high'
  frameContext.drawImage(canvas, bounds.x, bounds.y, bounds.width, bounds.height, target.x, target.y, target.width, target.height)
  return encodePhoto(frame, { transparent: true })
}
