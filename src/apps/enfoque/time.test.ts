import { describe, expect, it } from 'vitest'
import { localDayKey } from '../../core/dates'
import { duracionSesion, finDelBloque, horasYMinutos, MINUTO, reloj, resumenSemana, textoDuracion, totalesPorProyecto, transcurrido } from './time'
import type { Sesion, SesionActiva } from './types'

const inicio = new Date(2026, 11, 31, 9).getTime()
const activa = (overrides: Partial<SesionActiva> = {}): SesionActiva => ({ id: 'activa', proyectoId: 'tesis', inicio, modo: 'pomodoro', tipo: 'enfoque', pausas: [], ...overrides })
const min = (value: number) => inicio + value * MINUTO

function sesion(id: string, desde: number, minutos: number, overrides: Partial<Sesion> = {}): Sesion {
  return { id, proyectoId: 'tesis', inicio: desde, fin: desde + minutos * MINUTO, pausado: 0, tipo: 'enfoque', nota: '', creadoEn: 1, actualizadoEn: 1, ...overrides }
}

describe('tiempo transcurrido', () => {
  it('sale de la hora actual: diez minutos cerrada son diez minutos más', () => {
    expect(transcurrido(activa(), min(3))).toBe(3 * MINUTO)
    expect(transcurrido(activa(), min(13))).toBe(13 * MINUTO)
  })

  it('descuenta varias pausas y se queda quieto mientras está en pausa', () => {
    const pausas = [{ pausa: min(5), reanuda: min(8) }, { pausa: min(10), reanuda: null }]
    expect(transcurrido(activa({ pausas }), min(10))).toBe(7 * MINUTO)
    expect(transcurrido(activa({ pausas }), min(50))).toBe(7 * MINUTO)
  })

  it('nunca es negativo si el reloj del dispositivo se atrasa', () => {
    expect(transcurrido(activa(), inicio - MINUTO)).toBe(0)
  })

  it('el bloque termina a los 25 minutos más las pausas; el descanso, a los 5', () => {
    expect(finDelBloque(activa())).toBe(min(25))
    expect(finDelBloque(activa({ pausas: [{ pausa: min(5), reanuda: min(9) }] }))).toBe(min(29))
    expect(finDelBloque(activa({ tipo: 'descanso', modo: 'libre' }))).toBe(min(5))
    expect(finDelBloque(activa({ modo: 'libre' }))).toBeNull()
    expect(finDelBloque(activa({ pausas: [{ pausa: min(5), reanuda: null }] }))).toBeNull()
  })

  it('escribe el tiempo', () => {
    expect([reloj(0), reloj(1_499_999), reloj(3_723_000)]).toEqual(['00:00', '24:59', '1:02:03'])
    expect([textoDuracion(59_000), textoDuracion(45 * MINUTO), textoDuracion(60 * MINUTO), textoDuracion(80 * MINUTO)]).toEqual(['0 min', '45 min', '1 h', '1 h 20 min'])
    expect([horasYMinutos(35 * MINUTO), horasYMinutos(125 * MINUTO)]).toEqual(['0:35', '2:05'])
  })
})

describe('semana', () => {
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime()
  const sesiones = [
    sesion('lunes', at(28, 8), 60),
    sesion('noche', at(30, 23), 90),
    sesion('jueves', at(31, 9), 30, { proyectoId: null, pausado: 10 * MINUTO }),
    sesion('descanso', at(31, 10), 5, { tipo: 'descanso' }),
    sesion('domingo-anterior', at(27, 20), 40),
  ]

  it('va de lunes a domingo, también al cruzar de año', () => {
    expect(resumenSemana([], inicio).map(({ dia }) => dia)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
  })

  it('el total de cada día es la suma de sus sesiones de enfoque, sin pausas ni descansos', () => {
    const semana = resumenSemana(sesiones, inicio)
    expect(semana.map(({ total }) => total / MINUTO)).toEqual([60, 0, 90, 20, 0, 0, 0])
    for (const { total, sesiones: lista } of semana) {
      expect(lista.filter(({ tipo }) => tipo === 'enfoque').reduce((sum, item) => sum + duracionSesion(item), 0)).toBe(total)
    }
    expect(semana[2].sesiones.map(({ inicio: start }) => localDayKey(new Date(start)))).toEqual(['2026-12-30'])
  })

  it('suma por proyecto', () => {
    const totals = totalesPorProyecto(resumenSemana(sesiones, inicio))
    expect([totals.get('tesis'), totals.get(null)].map((value) => (value ?? 0) / MINUTO)).toEqual([150, 20])
  })
})
