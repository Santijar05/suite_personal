import { afterEach, describe, expect, it } from 'vitest'
import { formatLocalDay, localDayKey } from './dates'

const testProcess = (globalThis as unknown as { process: { env: { TZ?: string } } }).process
const originalTimeZone = testProcess.env.TZ

afterEach(() => {
  testProcess.env.TZ = originalTimeZone
})

describe('fechas locales del armario', () => {
  it('mantiene el día local a las 11 de la noche en Bogotá, no el día UTC', () => {
    testProcess.env.TZ = 'America/Bogota'
    const instante = new Date('2026-12-31T04:00:00.000Z')

    expect(instante.getHours()).toBe(23)
    expect(localDayKey(instante)).toBe('2026-12-30')
  })

  it('interpreta una fecha guardada al mediodía local para evitar cruzar el día', () => {
    testProcess.env.TZ = 'America/Bogota'

    expect(formatLocalDay('2026-12-30', 'es-CO')).toBe(new Date(2026, 11, 30, 12).toLocaleDateString('es-CO', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }))
  })
})
