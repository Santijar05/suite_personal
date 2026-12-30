import { beforeEach, describe, expect, it } from 'vitest'
import { exportBackup } from '../core/backup'
import { db } from '../core/db'
import { importBackup } from './importBackup'

describe('importación desde ajustes', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  it('devuelve un mensaje claro y conserva la integridad si falla el reemplazo', async () => {
    const backup = await exportBackup()
    const result = await importBackup(backup, async () => {
      throw new Error('fallo de prueba')
    })

    expect(result).toEqual({
      ok: false,
      message: 'No se pudo importar el respaldo; los datos anteriores siguen intactos.',
    })
  })
})
