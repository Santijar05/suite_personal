import { db } from '../../core/db'
import { createId } from '../../core/id'
import { localDayKey } from '../../core/dates'
import { sirvePara, suggestOutfit, type Falta, type Filtros } from './suggest'
import type { Outfit, Prenda } from './types'

/**
 * El outfit del día vive dentro del registro único de ajustes. Así entra en el
 * respaldo y se mantiene igual al salir y volver.
 */
export type OutfitDeHoy = Filtros & {
  fecha: string
  prendaIds: string[]
  fijadas: string[]
  usado: { outfitId: string; momento: number; previos: { id: string; ultimoUso: number | null }[] } | null
}

export type HoyVista = { hoy: OutfitDeHoy; prendas: Prenda[]; falta: Falta | null }

const FILTROS_INICIALES: Filtros = { ocasion: 'casual', clima: 'templado' }

async function readHoy(): Promise<OutfitDeHoy | undefined> {
  return (await db.ajustes.get('ajustes'))?.armarioHoy as OutfitDeHoy | undefined
}

async function writeHoy(armarioHoy: OutfitDeHoy, now: number): Promise<void> {
  const settings = await db.ajustes.get('ajustes')
  await db.ajustes.put({ creadoEn: now, ...settings, id: 'ajustes', actualizadoEn: now, armarioHoy })
}

async function allPrendas(): Promise<Prenda[]> {
  return await db.prendas.toArray() as unknown as Prenda[]
}

function recompute(hoy: OutfitDeHoy, prendas: Prenda[], now: number, random: () => number, anterior: string[] = []): HoyVista {
  const fijadas = hoy.fijadas.filter((id) => prendas.some((prenda) => prenda.id === id && !prenda.enLavado && sirvePara(prenda, hoy)))
  const result = suggestOutfit({ prendas, filtros: hoy, fijadas, anterior, ahora: now, random })
  return {
    hoy: { ...hoy, fecha: localDayKey(new Date(now)), fijadas, usado: null, prendaIds: result.ok ? result.prendaIds : [] },
    prendas,
    falta: result.ok ? null : result.falta,
  }
}

/** La sugerencia guardada si aún vale; si no, una nueva. Devuelve null con el armario vacío. */
export function loadHoy(now = Date.now(), random = Math.random): Promise<HoyVista | null> {
  return db.transaction('rw', db.ajustes, db.prendas, async () => {
    const prendas = await allPrendas()
    if (prendas.length === 0) return null
    const saved = await readHoy()
    if (saved && saved.fecha === localDayKey(new Date(now))) {
      const complete = saved.prendaIds.length > 0 && saved.prendaIds.every((id) => prendas.some((prenda) => prenda.id === id && !prenda.enLavado))
      if (complete || saved.usado) return { hoy: saved, prendas, falta: null }
      const view = recompute(saved, prendas, now, random)
      await writeHoy(view.hoy, now)
      return view
    }
    const { ocasion, clima } = saved ?? FILTROS_INICIALES
    const view = recompute({ ocasion, clima, fecha: '', prendaIds: [], fijadas: [], usado: null }, prendas, now, random)
    await writeHoy(view.hoy, now)
    return view
  })
}

function change(now: number, update: (hoy: OutfitDeHoy, prendas: Prenda[]) => HoyVista): Promise<HoyVista | null> {
  return db.transaction('rw', db.ajustes, db.prendas, async () => {
    const [hoy, prendas] = [await readHoy(), await allPrendas()]
    if (!hoy || prendas.length === 0) return null
    const view = update(hoy, prendas)
    await writeHoy(view.hoy, now)
    return view
  })
}

/** Pide otra combinación. Si no hay ninguna, deja la que estaba y explica por qué. */
export function otraSugerencia(now = Date.now(), random = Math.random): Promise<HoyVista | null> {
  return change(now, (hoy, prendas) => {
    const view = recompute(hoy, prendas, now, random, hoy.prendaIds)
    return view.falta && hoy.prendaIds.length > 0 ? { hoy, prendas, falta: view.falta } : view
  })
}

export function cambiarFiltros(filtros: Filtros, now = Date.now(), random = Math.random): Promise<HoyVista | null> {
  return change(now, (hoy, prendas) => recompute({ ...hoy, ...filtros }, prendas, now, random))
}

export function alternarCandado(id: string, now = Date.now()): Promise<HoyVista | null> {
  return change(now, (hoy, prendas) => ({
    hoy: { ...hoy, fijadas: hoy.fijadas.includes(id) ? hoy.fijadas.filter((item) => item !== id) : [...hoy.fijadas, id] },
    prendas,
    falta: null,
  }))
}

/** Pone una combinación elegida por la persona como outfit de hoy. No revisa las reglas de la sugerencia. */
export function ponerHoy(prendaIds: string[], filtros: Partial<Filtros>, now = Date.now()): Promise<void> {
  return db.transaction('rw', db.ajustes, async () => {
    const { ocasion, clima } = (await readHoy()) ?? FILTROS_INICIALES
    await writeHoy({ ocasion: filtros.ocasion ?? ocasion, clima: filtros.clima ?? clima, fecha: localDayKey(new Date(now)), prendaIds, fijadas: [], usado: null }, now)
  })
}

/** Suma un uso a cada prenda y guarda el outfit. Repetirlo sobre la misma sugerencia no hace nada. */
export function marcarPuesto(now = Date.now(), outfitId = createId()): Promise<HoyVista | null> {
  return db.transaction('rw', db.ajustes, db.prendas, db.outfits, async () => {
    const [hoy, prendas] = [await readHoy(), await allPrendas()]
    if (!hoy) return null
    if (hoy.usado || hoy.prendaIds.length === 0) return { hoy, prendas, falta: null }

    const puestas = prendas.filter((prenda) => hoy.prendaIds.includes(prenda.id))
    const fecha = localDayKey(new Date(now))
    const outfit: Outfit = { id: outfitId, prendaIds: hoy.prendaIds, fecha, ocasion: hoy.ocasion, clima: hoy.clima, nota: '', creadoEn: now, actualizadoEn: now }
    await db.outfits.add(outfit)
    await db.prendas.bulkPut(puestas.map((prenda) => ({ ...prenda, vecesUsada: prenda.vecesUsada + 1, ultimoUso: now, actualizadoEn: now })))
    const next: OutfitDeHoy = { ...hoy, fecha, usado: { outfitId, momento: now, previos: puestas.map(({ id, ultimoUso }) => ({ id, ultimoUso })) } }
    await writeHoy(next, now)
    return { hoy: next, prendas: await allPrendas(), falta: null }
  })
}

/** Borra el outfit creado y devuelve a cada prenda el uso que tenía. */
export function deshacerPuesto(now = Date.now()): Promise<HoyVista | null> {
  return db.transaction('rw', db.ajustes, db.prendas, db.outfits, async () => {
    const hoy = await readHoy()
    if (!hoy) return null
    if (hoy.usado) {
      const { outfitId, momento, previos } = hoy.usado
      await db.outfits.delete(outfitId)
      for (const { id, ultimoUso } of previos) {
        const prenda = await db.prendas.get(id) as unknown as Prenda | undefined
        if (!prenda) continue
        await db.prendas.put({
          ...prenda,
          // Salió limpia: si se marcó para lavar después de usarla, también se deshace.
          enLavado: false,
          vecesUsada: Math.max(0, prenda.vecesUsada - 1),
          ultimoUso: prenda.ultimoUso === momento ? ultimoUso : prenda.ultimoUso,
          actualizadoEn: now,
        })
      }
    }
    const next = { ...hoy, usado: null }
    await writeHoy(next, now)
    return { hoy: next, prendas: await allPrendas(), falta: null }
  })
}
