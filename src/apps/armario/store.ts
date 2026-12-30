import { db } from '../../core/db'
import { createId } from '../../core/id'
import type { Clima, ColorPrenda, Ocasion, Outfit, Prenda, TipoPrenda } from './types'

export type PrendaInput = Pick<
  Prenda,
  'foto' | 'fotoRecortada' | 'nombre' | 'tipo' | 'color' | 'ocasiones' | 'climas' | 'formalidad' | 'nota'
>

export type PrendaFilters = {
  tipo?: TipoPrenda
  color?: ColorPrenda
  ocasion?: Ocasion
  clima?: Clima
}

export function filterPrendas(prendas: Prenda[], filters: PrendaFilters): Prenda[] {
  return prendas.filter((prenda) => (
    (!filters.tipo || prenda.tipo === filters.tipo)
    && (!filters.color || prenda.color === filters.color)
    && (!filters.ocasion || prenda.ocasiones.includes(filters.ocasion))
    && (!filters.clima || prenda.climas.includes(filters.clima))
  ))
}

export async function listPrendas(): Promise<Prenda[]> {
  const records = await db.prendas.toArray() as unknown as Prenda[]
  return records.sort((a, b) => b.creadoEn - a.creadoEn)
}

export async function getPrenda(id: string): Promise<Prenda | undefined> {
  return await db.prendas.get(id) as unknown as Prenda | undefined
}

export async function createPrenda(input: PrendaInput, now = Date.now(), id = createId()): Promise<Prenda> {
  const prenda: Prenda = {
    ...input,
    fotoRecortada: input.fotoRecortada ?? false,
    nota: input.nota ?? '',
    id,
    vecesUsada: 0,
    ultimoUso: null,
    creadoEn: now,
    actualizadoEn: now,
  }
  await db.prendas.put(prenda)
  return prenda
}

/** Cambia los datos de una prenda sin tocar su historial de uso. */
export async function updatePrenda(id: string, input: PrendaInput, now = Date.now()): Promise<Prenda> {
  return db.transaction('rw', db.prendas, async () => {
    const current = await getPrenda(id)
    if (!current) throw new Error('La prenda ya no existe.')
    const updated: Prenda = { ...current, ...input, actualizadoEn: now }
    await db.prendas.put(updated)
    return updated
  })
}

export async function deletePrenda(id: string): Promise<void> {
  await db.prendas.delete(id)
}

export async function listOutfitsForPrenda(prendaId: string): Promise<Outfit[]> {
  const records = await db.outfits.toArray() as unknown as Outfit[]
  return records
    .filter((outfit) => outfit.prendaIds.includes(prendaId))
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
}

export async function listOutfits(): Promise<Outfit[]> {
  const records = await db.outfits.toArray() as unknown as Outfit[]
  return records.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creadoEn - a.creadoEn)
}

export async function updateOutfitNota(id: string, nota: string, now = Date.now()): Promise<void> {
  await db.outfits.update(id, { nota: nota.trim(), actualizadoEn: now })
}
