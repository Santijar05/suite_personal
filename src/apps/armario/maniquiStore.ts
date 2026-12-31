import { db } from '../../core/db'
import type { Cuerpo } from './maniqui'
import type { AjusteManiqui, Prenda } from './types'

export type VistaOutfit = 'collage' | 'maniqui'
export type AjustesManiqui = { vista: VistaOutfit; cuerpo: Cuerpo }

/** Van en el registro único de ajustes, para entrar en el respaldo. */
export async function getAjustesManiqui(): Promise<AjustesManiqui> {
  return { vista: 'collage', cuerpo: 'recta', ...((await db.ajustes.get('ajustes'))?.armarioManiqui as Partial<AjustesManiqui> | undefined) }
}

export function guardarAjustesManiqui(patch: Partial<AjustesManiqui>, now = Date.now()): Promise<void> {
  return db.transaction('rw', db.ajustes, async () => {
    const settings = await db.ajustes.get('ajustes')
    await db.ajustes.put({ creadoEn: now, ...settings, id: 'ajustes', actualizadoEn: now, armarioManiqui: { ...(await getAjustesManiqui()), ...patch } })
  })
}

/** Guarda cómo le queda una prenda; null vuelve al lugar automático. */
export async function guardarAjustePrenda(id: string, maniqui: AjusteManiqui | null, now = Date.now()): Promise<void> {
  await db.prendas.where('id').equals(id).modify((record) => {
    const prenda = record as unknown as Prenda
    if (maniqui) prenda.maniqui = maniqui
    else delete prenda.maniqui
    prenda.actualizadoEn = now
  })
}

export async function getAjustesPrendas(ids: string[]): Promise<Map<string, AjusteManiqui | undefined>> {
  const records = await db.prendas.bulkGet(ids) as unknown as (Prenda | undefined)[]
  return new Map(records.flatMap((prenda) => (prenda ? [[prenda.id, prenda.maniqui] as const] : [])))
}
