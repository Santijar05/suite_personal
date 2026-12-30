import { centeredCrop, getCropTransform, CROP_HEIGHT, CROP_WIDTH, type Crop } from './geometry'
import { removeBackgroundOffscreen } from './backgroundClient'
import { encodePhoto, type EncodedPhoto, type PhotoSource } from './photo'

export function loadPhotoImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('No pude volver a leer la foto. Prueba con la original.'))
    image.src = dataUrl
  })
}

export function initialCrop(source: PhotoSource): Crop {
  return centeredCrop(source.width, source.height)
}

export async function cropPhoto(source: PhotoSource, crop: Crop): Promise<EncodedPhoto> {
  const image = await loadPhotoImage(source.dataUrl)
  const canvas = document.createElement('canvas')
  canvas.width = CROP_WIDTH
  canvas.height = CROP_HEIGHT
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Este navegador no pudo encuadrar la foto.')
  const transform = getCropTransform(source.width, source.height, crop)
  context.drawImage(image, transform.offsetX, transform.offsetY, transform.width, transform.height)
  return encodePhoto(canvas)
}

export async function cutOutPhoto(photo: EncodedPhoto, intensity: number): Promise<EncodedPhoto> {
  const image = await loadPhotoImage(photo.dataUrl)
  const canvas = document.createElement('canvas')
  canvas.width = photo.width
  canvas.height = photo.height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Este navegador no pudo leer los píxeles de la foto.')
  context.drawImage(image, 0, 0)
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
  const result = await removeBackgroundOffscreen({
    width: canvas.width,
    height: canvas.height,
    data: pixels.data,
  }, { intensity })
  context.putImageData(new ImageData(result.data, result.width, result.height), 0, 0)
  return encodePhoto(canvas, { transparent: true })
}
