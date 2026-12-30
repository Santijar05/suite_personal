import type { Prenda } from './types'

/** Prenda de prueba; no se usa en la app. */
export function makePrenda(id: string, overrides: Partial<Prenda> = {}): Prenda {
  return {
    id,
    foto: 'data:image/png;base64,AAAA',
    fotoRecortada: true,
    nombre: id,
    tipo: 'superior',
    color: 'negro',
    ocasiones: ['casual'],
    climas: ['templado'],
    formalidad: 2,
    vecesUsada: 0,
    ultimoUso: null,
    nota: '',
    creadoEn: 1,
    actualizadoEn: 1,
    ...overrides,
  }
}
