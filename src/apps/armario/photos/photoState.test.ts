import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cropPhoto } from './editor'
import type { EncodedPhoto } from './photo'
import { finalPhoto, startPhoto, withCrop, withCutout } from './photoState'

vi.mock('./editor', () => ({
  initialCrop: () => ({ zoom: 1, offsetX: 0, offsetY: 0 }),
  cropPhoto: vi.fn(async (_source, crop) => ({ dataUrl: `encuadre-${crop.zoom}` })),
}))

const source = { dataUrl: 'fuente', width: 800, height: 1000 }
const recorte = { dataUrl: 'recorte' } as EncodedPhoto

describe('lo que se ve es lo que se guarda', () => {
  beforeEach(() => { vi.mocked(cropPhoto).mockClear() })

  it('guarda el encuadre visible, sin tener que aplicarlo antes', async () => {
    const moved = withCrop(startPhoto(source), { zoom: 3, offsetX: -10, offsetY: -10 })
    expect(await finalPhoto(moved)).toEqual({ foto: 'encuadre-3', fotoRecortada: false })
  })

  it('al quitar el fondo, el recorte queda elegido', async () => {
    expect(await finalPhoto(withCutout(startPhoto(source), recorte))).toEqual({ foto: 'recorte', fotoRecortada: true })
  })

  it('se puede volver a la foto con fondo sin perder el recorte', async () => {
    const back = { ...withCutout(startPhoto(source), recorte), sinFondo: false }
    expect(await finalPhoto(back)).toEqual({ foto: 'encuadre-1', fotoRecortada: false })
    expect(back.recorte).toBe(recorte)
  })

  it('mover la foto descarta el recorte anterior', async () => {
    const moved = withCrop(withCutout(startPhoto(source), recorte), { zoom: 2, offsetX: 0, offsetY: 0 })
    expect(moved.recorte).toBeNull()
    expect(await finalPhoto(moved)).toEqual({ foto: 'encuadre-2', fotoRecortada: false })
  })
})
