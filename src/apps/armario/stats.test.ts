import { describe, expect, it } from 'vitest'
import { monthWeeks } from '../../core/dates'
import { masUsadas, prendasOlvidadas, resumenUso } from './stats'
import { makePrenda } from './testPrenda'

const now = new Date(2026, 11, 30, 9).getTime()
const hace = (dias: number) => new Date(2026, 11, 30 - dias, 20).getTime()

describe('uso del armario', () => {
  it('pone primero las que llevan más de 60 días sin salir; las nuevas no cuentan', () => {
    const result = prendasOlvidadas([
      makePrenda('justo', { ultimoUso: hace(60) }),
      makePrenda('olvidada', { ultimoUso: hace(61) }),
      makePrenda('nueva', { creadoEn: hace(5) }),
      makePrenda('sin-estrenar', { creadoEn: hace(90) }),
    ], now)
    expect(result.map(({ prenda, dias }) => [prenda.id, dias])).toEqual([['sin-estrenar', 90], ['olvidada', 61]])
  })

  it('resume el mes y ordena las más usadas', () => {
    const prendas = [makePrenda('a', { vecesUsada: 2, ultimoUso: hace(1) }), makePrenda('b', { vecesUsada: 7, ultimoUso: hace(80) }), makePrenda('c')]
    const outfit = { prendaIds: [], ocasion: 'casual' as const, nota: '', creadoEn: 1, actualizadoEn: 1 }
    expect(masUsadas(prendas).map((prenda) => prenda.id)).toEqual(['b', 'a'])
    expect(resumenUso(prendas, [{ ...outfit, id: '1', fecha: '2026-12-01' }, { ...outfit, id: '2', fecha: '2026-11-30' }], now)).toEqual({ outfitsDelMes: 1, porcentajeActivo: 33 })
  })

  it('el calendario empieza en lunes y trae todos los días', () => {
    const weeks = monthWeeks(2026, 11)
    expect(weeks[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
    expect(weeks.flat().filter(Boolean)).toHaveLength(31)
    expect(weeks.every((week) => week.length === 7)).toBe(true)
  })
})
