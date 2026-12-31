import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dataUrlBytes, drawReduced, encodePhoto, MAX_DATA_URL_BYTES, preparePhotoSource } from './photo'

type Encoded = { mimeType: string; size: number }
let encodeAt: (width: number, height: number, mimeType: string, quality?: number) => Encoded

function sizedDataUrl(mimeType: string, size: number): string {
  const prefix = `data:${mimeType};base64,`
  return `${prefix}${'x'.repeat(Math.max(0, size - prefix.length))}`
}

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(function (this: HTMLCanvasElement, mimeType = 'image/png', quality?: number) {
    const result = encodeAt(this.width, this.height, mimeType, quality)
    return sizedDataUrl(result.mimeType, result.size)
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ({ drawImage: vi.fn() }) as unknown as CanvasRenderingContext2D)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('compresión de fotos', () => {
  it('mide los bytes de todo el data URL, incluidos encabezado y base64', () => {
    expect(dataUrlBytes('data:image/jpeg;base64,abcd')).toBe(27)
  })

  it('baja la calidad JPEG antes de reducir el tamaño y cumple 300 KB como data URL', async () => {
    encodeAt = (_width, _height, mimeType, quality) => ({ mimeType, size: (quality ?? 0) > 0.8 ? 400000 : 250000 })
    const canvas = document.createElement('canvas')
    canvas.width = 800
    canvas.height = 1000

    const result = await encodePhoto(canvas)

    expect(result.bytes).toBe(250000)
    expect(result.bytes).toBeLessThanOrEqual(MAX_DATA_URL_BYTES)
    expect(result.mimeType).toBe('image/jpeg')
    expect(result.width).toBe(800)
    expect(result.height).toBe(1000)
  })

  it('reduce dimensiones cuando ninguna calidad baja de 300 KB', async () => {
    encodeAt = (width, _height, mimeType) => ({ mimeType, size: width === 800 ? 400000 : 240000 })
    const canvas = document.createElement('canvas')
    canvas.width = 800
    canvas.height = 1000

    const result = await encodePhoto(canvas)

    expect(result.width).toBeLessThan(800)
    expect(result.height).toBeLessThan(1000)
    expect(result.bytes).toBe(240000)
  })

  it('guarda transparencia como WebP cuando el navegador sí lo genera', async () => {
    encodeAt = (_width, _height, mimeType) => ({ mimeType, size: 180000 })
    const canvas = document.createElement('canvas')
    canvas.width = 800
    canvas.height = 1000

    const result = await encodePhoto(canvas, { transparent: true })

    expect(result.mimeType).toBe('image/webp')
    expect(result.dataUrl.startsWith('data:image/webp;base64,')).toBe(true)
  })

  it('cae a PNG si WebP no está disponible y reduce hasta cumplir el límite', async () => {
    encodeAt = (width, _height, requestedType) => ({ mimeType: 'image/png', size: requestedType === 'image/webp' && width === 800 ? 500000 : 220000 })
    const canvas = document.createElement('canvas')
    canvas.width = 800
    canvas.height = 1000

    const result = await encodePhoto(canvas, { transparent: true })

    expect(result.mimeType).toBe('image/png')
    expect(result.width).toBeLessThan(800)
    expect(result.bytes).toBe(220000)
  })
})

describe('lectura inicial de fotos', () => {
  it('respeta la orientación al decodificar y reduce antes de crear la fuente de trabajo', async () => {
    encodeAt = (_width, _height, mimeType) => ({ mimeType, size: 1000 })
    const close = vi.fn()
    const decode = vi.fn(async () => ({ width: 4000, height: 3000, close }) as unknown as ImageBitmap)
    vi.stubGlobal('createImageBitmap', decode)

    const source = await preparePhotoSource(new File(['foto'], 'prenda.jpg', { type: 'image/jpeg' }))

    expect(decode).toHaveBeenCalledWith(expect.any(File), { imageOrientation: 'from-image' })
    expect(source.width).toBe(2000)
    expect(source.height).toBe(1500)
    expect(source.dataUrl.startsWith('data:image/jpeg;base64,')).toBe(true)
    expect(close).toHaveBeenCalledOnce()
  })

  it('reduce por pasos, nunca más de la mitad de una vez, para no inventar patrones en la tela', () => {
    const widths: number[] = []
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ({ drawImage: (_image: unknown, _x: number, _y: number, width: number) => widths.push(width) }) as unknown as CanvasRenderingContext2D)
    const result = drawReduced(document.createElement('canvas'), 8000, 6000, 2000, 1500)
    expect(widths).toEqual([4000, 2000])
    expect([result.width, result.height]).toEqual([2000, 1500])
  })

  it('explica cuando el navegador no puede leer el archivo', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn(async () => { throw new Error('formato inválido') }))

    await expect(preparePhotoSource(new File(['no es una foto'], 'prenda.jpg', { type: 'image/jpeg' })))
      .rejects.toThrow('No pude leer esta foto')
  })
})
