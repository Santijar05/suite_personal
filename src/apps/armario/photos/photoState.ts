import { cropPhoto, initialCrop } from './editor'
import type { Crop } from './geometry'
import type { EncodedPhoto, PhotoSource } from './photo'

/** Lo que se ve en el editor es exactamente lo que se guarda. */
export type PhotoState = {
  source: PhotoSource
  crop: Crop
  recorte: EncodedPhoto | null
  sinFondo: boolean
}

export function startPhoto(source: PhotoSource): PhotoState {
  return { source, crop: initialCrop(source), recorte: null, sinFondo: false }
}

/** El recorte se hizo sobre el encuadre anterior: al moverlo deja de valer. */
export function withCrop(state: PhotoState, crop: Crop): PhotoState {
  const { zoom, offsetX, offsetY } = state.crop
  if (crop.zoom === zoom && crop.offsetX === offsetX && crop.offsetY === offsetY) return state
  return { ...state, crop, recorte: null, sinFondo: false }
}

export function withCutout(state: PhotoState, recorte: EncodedPhoto): PhotoState {
  return { ...state, recorte, sinFondo: true }
}

export async function finalPhoto(state: PhotoState): Promise<{ foto: string; fotoRecortada: boolean }> {
  if (state.sinFondo && state.recorte) return { foto: state.recorte.dataUrl, fotoRecortada: true }
  return { foto: (await cropPhoto(state.source, state.crop)).dataUrl, fotoRecortada: false }
}
