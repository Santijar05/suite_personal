import { localDayKey, weekDays } from '../../core/dates'
import type { Pausa, Sesion, SesionActiva } from './types'

export const MINUTO = 60_000
export const ENFOQUE_MS = 25 * MINUTO
export const DESCANSO_MS = 5 * MINUTO

export function tiempoPausado(pausas: Pausa[], ahora: number): number {
  return pausas.reduce((total, { pausa, reanuda }) => total + Math.max(0, (reanuda ?? ahora) - pausa), 0)
}

/** Sale de la hora actual y nunca de un contador, para no atrasarse en segundo plano. */
export function transcurrido({ inicio, pausas }: SesionActiva, ahora: number): number {
  return Math.max(0, ahora - inicio - tiempoPausado(pausas, ahora))
}

export function enPausa({ pausas }: SesionActiva): boolean {
  return pausas.length > 0 && pausas[pausas.length - 1].reanuda === null
}

/** Duración del bloque; null cuando no tiene límite. */
export function duracionBloque({ modo, tipo }: Pick<SesionActiva, 'modo' | 'tipo'>): number | null {
  if (tipo === 'descanso') return DESCANSO_MS
  return modo === 'pomodoro' ? ENFOQUE_MS : null
}

/** Momento exacto en que se acaba el bloque; null si está en pausa o no tiene límite. */
export function finDelBloque(activa: SesionActiva): number | null {
  const duracion = duracionBloque(activa)
  if (duracion === null || enPausa(activa)) return null
  return activa.inicio + duracion + tiempoPausado(activa.pausas, activa.inicio)
}

export function duracionSesion({ inicio, fin, pausado }: Sesion): number {
  return Math.max(0, fin - inicio - pausado)
}

/** 24:59, o 1:02:03 al pasar de una hora. */
export function reloj(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  const pad = (value: number) => String(value).padStart(2, '0')
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds % 60)}` : `${pad(minutes)}:${pad(seconds % 60)}`
}

export function textoDuracion(ms: number): string {
  const minutes = Math.floor(ms / MINUTO)
  const hours = Math.floor(minutes / 60)
  if (hours === 0) return `${minutes} min`
  return minutes % 60 ? `${hours} h ${minutes % 60} min` : `${hours} h`
}

/** Forma corta para la gráfica: 2:05 o 0:35. */
export function horasYMinutos(ms: number): string {
  const minutes = Math.floor(ms / MINUTO)
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
}

export type DiaDeSemana = { dia: string; total: number; porProyecto: Map<string | null, number>; sesiones: Sesion[] }

/** Cada sesión cuenta completa en el día en que empezó. Los descansos no suman. */
export function resumenSemana(sesiones: Sesion[], momento: number): DiaDeSemana[] {
  return weekDays(momento).map((dia) => {
    const delDia = sesiones.filter((sesion) => localDayKey(new Date(sesion.inicio)) === dia).sort((a, b) => b.inicio - a.inicio)
    const porProyecto = new Map<string | null, number>()
    let total = 0
    for (const sesion of delDia) {
      if (sesion.tipo !== 'enfoque') continue
      const duracion = duracionSesion(sesion)
      total += duracion
      porProyecto.set(sesion.proyectoId, (porProyecto.get(sesion.proyectoId) ?? 0) + duracion)
    }
    return { dia, total, porProyecto, sesiones: delDia }
  })
}

export function totalesPorProyecto(dias: DiaDeSemana[]): Map<string | null, number> {
  const totals = new Map<string | null, number>()
  for (const { porProyecto } of dias) for (const [id, total] of porProyecto) totals.set(id, (totals.get(id) ?? 0) + total)
  return totals
}
