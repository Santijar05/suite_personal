import type { Clima, ColorPrenda, Ocasion, TipoPrenda } from './types'
import { CLIMAS, COLORES_PRENDA, OCASIONES, TIPOS_PRENDA } from './types'

export const TIPO_LABELS: Record<TipoPrenda, string> = {
  superior: 'Superior',
  inferior: 'Inferior',
  calzado: 'Calzado',
  capa: 'Capa',
  accesorio: 'Accesorio',
}

export const OCASION_LABELS: Record<Ocasion, string> = {
  casual: 'Casual',
  universidad: 'Universidad',
  trabajo: 'Trabajo',
  salida: 'Salida',
  formal: 'Formal',
  deporte: 'Deporte',
}

export const CLIMA_LABELS: Record<Clima, string> = {
  calido: 'Cálido',
  templado: 'Templado',
  frio: 'Frío',
}

export const COLORES = [
  { id: 'negro', nombre: 'Negro', token: '--color-prenda-negro', neutro: true },
  { id: 'blanco', nombre: 'Blanco', token: '--color-prenda-blanco', neutro: true },
  { id: 'gris', nombre: 'Gris', token: '--color-prenda-gris', neutro: true },
  { id: 'beige', nombre: 'Beige', token: '--color-prenda-beige', neutro: true },
  { id: 'azul-marino', nombre: 'Azul marino', token: '--color-prenda-azul-marino', neutro: true },
  { id: 'azul', nombre: 'Azul', token: '--color-prenda-azul', neutro: false },
  { id: 'verde', nombre: 'Verde', token: '--color-prenda-verde', neutro: false },
  { id: 'rojo', nombre: 'Rojo', token: '--color-prenda-rojo', neutro: false },
  { id: 'rosado', nombre: 'Rosado', token: '--color-prenda-rosado', neutro: false },
  { id: 'morado', nombre: 'Morado', token: '--color-prenda-morado', neutro: false },
  { id: 'amarillo', nombre: 'Amarillo', token: '--color-prenda-amarillo', neutro: false },
  { id: 'cafe', nombre: 'Café', token: '--color-prenda-cafe', neutro: false },
] as const satisfies readonly { id: ColorPrenda; nombre: string; token: string; neutro: boolean }[]

export function colorPrenda(id: ColorPrenda) {
  return COLORES.find((color) => color.id === id) ?? COLORES[0]
}

export const CATALOG = {
  tipos: TIPOS_PRENDA,
  ocasiones: OCASIONES,
  climas: CLIMAS,
  colores: COLORES_PRENDA,
}
