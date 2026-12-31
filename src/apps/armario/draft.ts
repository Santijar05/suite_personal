import type { Clima, ColorPrenda, Formalidad, Ocasion, Prenda, TipoPrenda } from './types'

export type PrendaDraft = {
  nombre: string
  tipo: TipoPrenda | null
  color: ColorPrenda | null
  ocasiones: Ocasion[]
  climas: Clima[]
  formalidad: Formalidad | null
  nota: string
  /** Solo dígitos, como se escribe. */
  precio: string
}

export const emptyDraft: PrendaDraft = {
  nombre: '',
  tipo: null,
  color: null,
  ocasiones: [],
  climas: [],
  formalidad: null,
  nota: '',
  precio: '',
}

export function draftAfterSave(previous: PrendaDraft): PrendaDraft {
  return {
    nombre: '',
    tipo: previous.tipo,
    color: null,
    ocasiones: [...previous.ocasiones],
    climas: [...previous.climas],
    formalidad: previous.formalidad,
    nota: '',
    precio: '',
  }
}

export function draftFromPrenda(prenda: Prenda): PrendaDraft {
  const { nombre, tipo, color, ocasiones, climas, formalidad, nota, precio } = prenda
  return { nombre, tipo, color, ocasiones: [...ocasiones], climas: [...climas], formalidad, nota, precio: precio ? String(precio) : '' }
}
