import type { BackgroundOptions, CutoutImage, PixelImage } from './backgroundRemoval'

type Response =
  | { ok: true; image: CutoutImage }
  | { ok: false; message: string }

export function removeBackgroundOffscreen(image: PixelImage, options: BackgroundOptions): Promise<CutoutImage> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./backgroundWorker.ts', import.meta.url), { type: 'module' })
    const data = new Uint8ClampedArray(image.data)

    worker.onmessage = ({ data: response }: MessageEvent<Response>) => {
      worker.terminate()
      if (response.ok) {
        resolve({
          ...response.image,
          data: new Uint8ClampedArray(response.image.data),
        })
      } else {
        reject(new Error(response.message))
      }
    }
    worker.onerror = () => {
      worker.terminate()
      reject(new Error('No pude procesar el fondo. Puedes seguir con la foto original.'))
    }
    worker.postMessage({ image: { ...image, data }, options }, [data.buffer])
  })
}
