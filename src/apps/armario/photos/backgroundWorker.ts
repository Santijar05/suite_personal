import { removeBackground, type BackgroundOptions, type CutoutImage, type PixelImage } from './backgroundRemoval'

type Request = {
  image: PixelImage
  options: BackgroundOptions
}

type Response =
  | { ok: true; image: CutoutImage }
  | { ok: false; message: string }

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<Request>) => void) | null
  postMessage: (message: Response, transfer: Transferable[]) => void
}

scope.onmessage = ({ data }) => {
  try {
    const image = removeBackground(data.image, data.options)
    scope.postMessage({ ok: true, image }, [image.data.buffer])
  } catch {
    scope.postMessage({ ok: false, message: 'No pude procesar el fondo de esta foto.' }, [])
  }
}
