import { db, TABLE_NAMES, tableFor, type SuiteRecord, type TableName } from './db'

export const CURRENT_SCHEMA_VERSION = 1

export type BackupPayload = {
  schemaVersion: number
  exportedAt: number
  tables: Record<TableName, SuiteRecord[]>
}

export type ValidatedBackup = BackupPayload
export type BackupCounts = Record<TableName, number>
export type ReplaceOptions = { failAfterTable?: TableName }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isTableRecord(value: unknown): value is SuiteRecord {
  return isRecord(value) && typeof value.id === 'string'
}

function validatePayload(value: unknown): BackupPayload {
  if (!isRecord(value) || typeof value.schemaVersion !== 'number' || !isRecord(value.tables)) {
    throw new Error('El archivo de respaldo es inválido o está corrupto.')
  }
  if (value.schemaVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error(`La versión ${value.schemaVersion} del respaldo es más nueva que la versión ${CURRENT_SCHEMA_VERSION} de la app.`)
  }

  const tables = {} as Record<TableName, SuiteRecord[]>
  for (const table of TABLE_NAMES) {
    const records = value.tables[table]
    if (!Array.isArray(records) || !records.every(isTableRecord)) {
      throw new Error(`La tabla ${table} no tiene un formato válido.`)
    }
    const ids = new Set(records.map((record) => record.id))
    if (ids.size !== records.length) {
      throw new Error(`La tabla ${table} contiene un id repetido.`)
    }
    tables[table] = records
  }

  return {
    schemaVersion: value.schemaVersion,
    exportedAt: typeof value.exportedAt === 'number' ? value.exportedAt : 0,
    tables,
  }
}

export function getBackupFilename(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  const localDate = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  return `suite-respaldo-${localDate}.json`
}

export async function exportBackup(): Promise<BackupPayload> {
  const tables = {} as Record<TableName, SuiteRecord[]>
  for (const table of TABLE_NAMES) {
    tables[table] = await tableFor(table).toArray()
  }

  const exportedAt = Date.now()
  const ajustes = tables.ajustes[0] ?? { id: 'ajustes', creadoEn: exportedAt, actualizadoEn: exportedAt }
  const updated = { ...ajustes, ultimaFechaRespaldo: exportedAt }
  tables.ajustes = [updated]
  await tableFor('ajustes').put(updated)

  return { schemaVersion: CURRENT_SCHEMA_VERSION, exportedAt, tables }
}

export async function exportBackupFile(): Promise<Blob> {
  const backup = await exportBackup()
  return new Blob([JSON.stringify(backup)], { type: 'application/json' })
}

export async function parseBackup(input: string | Blob): Promise<ValidatedBackup> {
  const text = typeof input === 'string' ? input : await input.text()
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw new Error('El archivo de respaldo es inválido o está corrupto.')
  }
  return validatePayload(value)
}

export function getBackupCounts(backup: ValidatedBackup): BackupCounts {
  return Object.fromEntries(TABLE_NAMES.map((table) => [table, backup.tables[table].length])) as BackupCounts
}

export async function replaceFromBackup(backup: ValidatedBackup, options: ReplaceOptions = {}): Promise<BackupCounts> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of TABLE_NAMES) {
      await tableFor(table).clear()
      await tableFor(table).bulkAdd(backup.tables[table])
      if (options.failAfterTable === table) {
        throw new Error('fallo de prueba durante la importación')
      }
    }
  })
  return getBackupCounts(backup)
}

const REMINDER_AFTER = 14 * 24 * 60 * 60 * 1000

export type BackupReminder = 'never' | 'stale' | null

export async function getBackupReminder(now = Date.now()): Promise<BackupReminder> {
  const counts = await Promise.all(TABLE_NAMES.filter((table) => table !== 'ajustes').map((table) => tableFor(table).count()))
  if (!counts.some((count) => count > 0)) return null
  const lastBackup = (await db.ajustes.get('ajustes'))?.ultimaFechaRespaldo
  if (!lastBackup) return 'never'
  return now - lastBackup > REMINDER_AFTER ? 'stale' : null
}
