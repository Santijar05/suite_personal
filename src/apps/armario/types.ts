export const TIPOS_PRENDA = ['superior', 'inferior', 'calzado', 'capa', 'accesorio'] as const
export const OCASIONES = ['casual', 'universidad', 'trabajo', 'salida', 'formal', 'deporte'] as const
export const CLIMAS = ['calido', 'templado', 'frio'] as const
export const COLORES_PRENDA = [
  'negro',
  'blanco',
  'gris',
  'beige',
  'azul-marino',
  'azul',
  'verde',
  'rojo',
  'rosado',
  'morado',
  'amarillo',
  'cafe',
] as const

export type TipoPrenda = (typeof TIPOS_PRENDA)[number]
export type Ocasion = (typeof OCASIONES)[number]
export type Clima = (typeof CLIMAS)[number]
export type ColorPrenda = (typeof COLORES_PRENDA)[number]
export type Formalidad = 1 | 2 | 3 | 4 | 5

export type Prenda = {
  id: string
  foto: string
  fotoRecortada: boolean
  nombre: string
  tipo: TipoPrenda
  color: ColorPrenda
  ocasiones: Ocasion[]
  climas: Clima[]
  formalidad: Formalidad
  vecesUsada: number
  ultimoUso: number | null
  nota: string
  /** Pesos enteros. Las prendas anteriores a este campo no lo tienen. */
  precio?: number | null
  enLavado?: boolean
  creadoEn: number
  actualizadoEn: number
}

export type Outfit = {
  id: string
  prendaIds: string[]
  /** null: armado a mano y guardado para después. */
  fecha: string | null
  ocasion: Ocasion
  clima?: Clima
  nota: string
  creadoEn: number
  actualizadoEn: number
}
