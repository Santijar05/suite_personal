import { coloresCombinan, formalidadCombina } from './suggest'
import { OCASIONES, TIPOS_PRENDA, type Ocasion, type Prenda } from './types'

/** Una prenda por tipo: tocar otra la reemplaza y tocar la misma la quita. */
export function alternarPrenda(elegidas: Prenda[], prenda: Prenda): Prenda[] {
  if (elegidas.some((item) => item.id === prenda.id)) return elegidas.filter((item) => item.id !== prenda.id)
  return [...elegidas.filter((item) => item.tipo !== prenda.tipo), prenda]
    .sort((a, b) => TIPOS_PRENDA.indexOf(a.tipo) - TIPOS_PRENDA.indexOf(b.tipo))
}

/** La ocasión que comparten todas; si no hay, la primera de la primera prenda. */
export function ocasionComun(prendas: Prenda[]): Ocasion {
  return OCASIONES.find((ocasion) => prendas.every((prenda) => prenda.ocasiones.includes(ocasion))) ?? prendas[0]?.ocasiones[0] ?? 'casual'
}

/** Un consejo, nunca un bloqueo: a mano manda la persona. */
export function consejo(prendas: Prenda[]): string | null {
  if (prendas.length < 2) return null
  if (!coloresCombinan(prendas)) return 'Hay más de dos colores fuertes juntos.'
  if (!formalidadCombina(prendas)) return 'Unas piezas son bastante más formales que otras.'
  return null
}
