import { db } from '../../core/db'
import { createId } from '../../core/id'
import { enPausa, finDelBloque, MINUTO, tiempoPausado } from './time'
import type { AjustesEnfoque, BloqueTerminado, ColorProyecto, Modo, Proyecto, Sesion, SesionActiva, Tipo } from './types'

const AJUSTES_INICIALES: AjustesEnfoque = { proyectoId: null, modo: 'pomodoro', bloqueTerminado: null }

export async function getActiva(): Promise<SesionActiva | null> {
  return (await db.sesionActiva.get('activa') as unknown as SesionActiva | undefined) ?? null
}

export async function getAjustesEnfoque(): Promise<AjustesEnfoque> {
  return { ...AJUSTES_INICIALES, ...((await db.ajustes.get('ajustes'))?.enfoque as Partial<AjustesEnfoque> | undefined) }
}

async function patchAjustes(patch: Partial<AjustesEnfoque>, now: number): Promise<void> {
  const settings = await db.ajustes.get('ajustes')
  const enfoque = { ...(await getAjustesEnfoque()), ...patch }
  await db.ajustes.put({ creadoEn: now, ...settings, id: 'ajustes', actualizadoEn: now, enfoque })
}

export function guardarPreferencias(patch: Partial<Pick<AjustesEnfoque, 'proyectoId' | 'modo'>>, now = Date.now()): Promise<void> {
  return db.transaction('rw', db.ajustes, () => patchAjustes(patch, now))
}

/** Si ya hay una sesión corriendo, no la reemplaza. */
export function iniciar({ proyectoId, modo, tipo = 'enfoque' }: { proyectoId: string | null; modo: Modo; tipo?: Tipo }, now = Date.now()): Promise<SesionActiva> {
  return db.transaction('rw', db.sesionActiva, db.ajustes, async () => {
    const current = await getActiva()
    if (current) return current
    const activa: SesionActiva = { id: 'activa', proyectoId, inicio: now, modo, tipo, pausas: [] }
    await db.sesionActiva.put(activa)
    await patchAjustes({ proyectoId, modo, bloqueTerminado: null }, now)
    return activa
  })
}

export function pausar(now = Date.now()): Promise<void> {
  return db.transaction('rw', db.sesionActiva, async () => {
    const activa = await getActiva()
    if (!activa || enPausa(activa)) return
    await db.sesionActiva.put({ ...activa, pausas: [...activa.pausas, { pausa: now, reanuda: null }] })
  })
}

export function reanudar(now = Date.now()): Promise<void> {
  return db.transaction('rw', db.sesionActiva, async () => {
    const activa = await getActiva()
    if (!activa || !enPausa(activa)) return
    await db.sesionActiva.put({ ...activa, pausas: activa.pausas.map((pausa) => ({ ...pausa, reanuda: pausa.reanuda ?? now })) })
  })
}

async function cerrar(activa: SesionActiva, fin: number, now: number): Promise<Sesion | null> {
  await db.sesionActiva.delete('activa')
  const pausado = tiempoPausado(activa.pausas, fin)
  if (fin - activa.inicio - pausado < MINUTO) return null
  const { proyectoId, inicio, tipo } = activa
  const sesion: Sesion = { id: createId(), proyectoId, inicio, fin, pausado, tipo, nota: '', creadoEn: now, actualizadoEn: now }
  await db.sesiones.add(sesion)
  return sesion
}

/** Devuelve la sesión guardada, o null si duró menos de un minuto y se descartó. */
export function terminar(now = Date.now()): Promise<Sesion | null> {
  return db.transaction('rw', db.sesionActiva, db.sesiones, async () => {
    const activa = await getActiva()
    if (!activa) return null
    // Terminar estando en pausa cierra en el momento en que se pausó.
    const fin = enPausa(activa) ? activa.pausas[activa.pausas.length - 1].pausa : Math.min(now, finDelBloque(activa) ?? now)
    return cerrar(activa, fin, now)
  })
}

/** Cierra el bloque si ya se cumplió, aunque la app estuviera cerrada en ese momento. */
export function cerrarBloqueCumplido(now = Date.now()): Promise<BloqueTerminado | null> {
  return db.transaction('rw', db.sesionActiva, db.sesiones, db.ajustes, async () => {
    const activa = await getActiva()
    const fin = activa && finDelBloque(activa)
    if (!activa || !fin || fin > now) return null
    await cerrar(activa, fin, now)
    const bloque: BloqueTerminado = { tipo: activa.tipo, fin }
    await patchAjustes({ bloqueTerminado: bloque }, now)
    return bloque
  })
}

export async function listProyectos(): Promise<Proyecto[]> {
  const records = await db.proyectos.toArray() as unknown as Proyecto[]
  return records.sort((a, b) => a.creadoEn - b.creadoEn)
}

export type ProyectoInput = { nombre: string; color: ColorProyecto; metaSemanal: number | null; archivado: boolean }

export function guardarProyecto(input: ProyectoInput, id?: string, now = Date.now()): Promise<Proyecto> {
  return db.transaction('rw', db.proyectos, async () => {
    const current = id ? await db.proyectos.get(id) as unknown as Proyecto | undefined : undefined
    const proyecto: Proyecto = { creadoEn: now, ...current, ...input, id: id ?? createId(), actualizadoEn: now }
    await db.proyectos.put(proyecto)
    return proyecto
  })
}

export async function listSesiones(): Promise<Sesion[]> {
  return await db.sesiones.toArray() as unknown as Sesion[]
}

export type SesionInput = Pick<Sesion, 'proyectoId' | 'inicio' | 'fin' | 'nota'>

/** Registra una sesión a mano o edita una existente. Conserva la pausa si todavía cabe. */
export function guardarSesion(input: SesionInput, id?: string, now = Date.now()): Promise<Sesion> {
  return db.transaction('rw', db.sesiones, async () => {
    const current = id ? await db.sesiones.get(id) as unknown as Sesion | undefined : undefined
    const pausado = current && input.fin - input.inicio - current.pausado >= MINUTO ? current.pausado : 0
    const sesion: Sesion = { tipo: 'enfoque', creadoEn: now, ...current, ...input, pausado, nota: input.nota.trim(), id: id ?? createId(), actualizadoEn: now }
    await db.sesiones.put(sesion)
    return sesion
  })
}

export async function borrarSesion(id: string): Promise<void> {
  await db.sesiones.delete(id)
}
