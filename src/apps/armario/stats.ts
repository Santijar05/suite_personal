import { daysBetween, localDayKey } from '../../core/dates'
import type { Outfit, Prenda } from './types'

export const DIAS_OLVIDADA = 60

export type PrendaOlvidada = { prenda: Prenda; dias: number }

/** Prendas con más de 60 días sin salir. Si nunca se usó, cuenta desde que se agregó. */
export function prendasOlvidadas(prendas: Prenda[], now: number): PrendaOlvidada[] {
  return prendas
    .map((prenda) => ({ prenda, dias: daysBetween(prenda.ultimoUso ?? prenda.creadoEn, now) }))
    .filter(({ dias }) => dias > DIAS_OLVIDADA)
    .sort((a, b) => b.dias - a.dias)
}

export function masUsadas(prendas: Prenda[], limit = 5): Prenda[] {
  return prendas.filter((prenda) => prenda.vecesUsada > 0).sort((a, b) => b.vecesUsada - a.vecesUsada).slice(0, limit)
}

/** Lo que ha costado cada puesta. null si no tiene precio o todavía no se estrena. */
export function costoPorUso({ precio, vecesUsada }: Prenda): number | null {
  return precio && vecesUsada > 0 ? Math.round(precio / vecesUsada) : null
}

export function resumenCosto(prendas: Prenda[]) {
  const conPrecio = prendas.filter((prenda) => prenda.precio)
  const usadas = conPrecio.flatMap((prenda) => {
    const costo = costoPorUso(prenda)
    return costo === null ? [] : [{ prenda, costo }]
  }).sort((a, b) => a.costo - b.costo)
  return {
    total: conPrecio.reduce((sum, prenda) => sum + (prenda.precio ?? 0), 0),
    conPrecio: conPrecio.length,
    usadas,
    sinEstrenar: conPrecio.filter((prenda) => prenda.vecesUsada === 0),
  }
}

export function resumenUso(prendas: Prenda[], outfits: Outfit[], now: number) {
  const month = localDayKey(new Date(now)).slice(0, 7)
  const activas = prendas.filter((prenda) => prenda.ultimoUso !== null && daysBetween(prenda.ultimoUso, now) <= DIAS_OLVIDADA).length
  return {
    outfitsDelMes: outfits.filter((outfit) => outfit.fecha?.startsWith(month)).length,
    porcentajeActivo: prendas.length ? Math.round((activas / prendas.length) * 100) : 0,
  }
}
