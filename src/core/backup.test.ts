import { beforeEach, describe, expect, it } from 'vitest'
import {
  exportBackup,
  getBackupFilename,
  getBackupReminder,
  parseBackup,
  replaceFromBackup,
} from './backup'
import { db, TABLE_NAMES } from './db'

const photo = 'data:image/jpeg;base64,ZmFrZS1waG90bw=='

function fixtureFor(table: string): Record<string, unknown> {
  const record = {
    id: `${table}-1`,
    creadoEn: 1,
    actualizadoEn: 1,
    nombre: `${table} de prueba`,
    foto: photo,
  }

  if (table === 'ajustes') return { ...record, id: 'ajustes', tema: 'papel', ultimaFechaRespaldo: 1 }
  if (table === 'sesionActiva') return { ...record, id: 'activa', proyectoId: 'proyectos-1', inicio: 1 }
  return record
}

async function snapshot() {
  return Object.fromEntries(
    await Promise.all(TABLE_NAMES.map(async (table) => [table, await db.table(table).toArray()])),
  )
}

async function seed(value = 'original') {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(TABLE_NAMES.map((table) => db.table(table).put({ ...fixtureFor(table), nombre: value })))
  })
}

describe('respaldo completo', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  it('exporta, vacía, importa y conserva todos los datos, incluidas fotos', async () => {
    await seed('restaurado')
    const backup = await exportBackup()
    const before = await snapshot()

    await db.transaction('rw', db.tables, async () => {
      await Promise.all(TABLE_NAMES.map((table) => db.table(table).clear()))
    })
    expect(await snapshot()).toEqual(Object.fromEntries(TABLE_NAMES.map((table) => [table, []])))

    await replaceFromBackup(await parseBackup(JSON.stringify(backup)))
    expect(await snapshot()).toEqual(before)
    expect((await db.table('prendas').get('prendas-1'))?.foto).toBe(photo)
  })

  it('rechaza un archivo corrupto sin tocar los datos existentes', async () => {
    await seed()
    const before = await snapshot()

    await expect(parseBackup('{"schemaVersion":')).rejects.toThrow(/inválido|corrupto/i)
    expect(await snapshot()).toEqual(before)
  })

  it('rechaza una versión futura y conserva los datos existentes', async () => {
    await seed()
    const backup = await exportBackup()
    const before = await snapshot()

    await expect(parseBackup(JSON.stringify({ ...backup, schemaVersion: 999 }))).rejects.toThrow(/versión/i)
    expect(await snapshot()).toEqual(before)
  })

  it('rechaza ids repetidos dentro de una misma tabla', async () => {
    const backup = await exportBackup()
    backup.tables.personas = [
      { id: 'persona-repetida', nombre: 'Una' },
      { id: 'persona-repetida', nombre: 'Dos' },
    ]

    await expect(parseBackup(JSON.stringify(backup))).rejects.toThrow(/id.*repetido/i)
  })

  it('usa la fecha local para nombrar el respaldo', () => {
    expect(getBackupFilename(new Date(2026, 11, 29, 19))).toBe('suite-respaldo-2026-12-29.json')
  })

  it('revierte toda la importación si falla después de reemplazar una tabla', async () => {
    await seed('original')
    const before = await snapshot()
    const backup = await exportBackup()
    await seed('otra cosa')

    await expect(replaceFromBackup(await parseBackup(JSON.stringify(backup)), { failAfterTable: 'personas' })).rejects.toThrow(
      /fallo de prueba/,
    )
    expect(await snapshot()).not.toEqual(before)
    expect((await db.table('personas').get('personas-1'))?.nombre).toBe('otra cosa')
    expect((await db.table('ajustes').get('ajustes'))?.nombre).toBe('otra cosa')
  })
})

describe('recordatorio de respaldo', () => {
  const day = 24 * 60 * 60 * 1000

  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  it('no aparece mientras no haya datos en las apps', async () => {
    await db.ajustes.put({ id: 'ajustes', tema: 'papel' })
    expect(await getBackupReminder()).toBeNull()
  })

  it('aparece si hay datos y nunca se ha guardado un respaldo', async () => {
    await db.personas.put({ id: 'persona-1' })
    expect(await getBackupReminder()).toBe('never')
  })

  it('aparece solo cuando el último respaldo tiene más de 14 días', async () => {
    await db.prendas.put({ id: 'prenda-1' })
    await db.ajustes.put({ id: 'ajustes', ultimaFechaRespaldo: 0 + day })
    expect(await getBackupReminder(15 * day)).toBeNull()
    expect(await getBackupReminder(15 * day + 1)).toBe('stale')
  })
})
