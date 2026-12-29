import Dexie, { type Table } from 'dexie'

export const TABLE_NAMES = [
  'ajustes',
  'personas',
  'prendas',
  'outfits',
  'proyectos',
  'sesiones',
  'sesionActiva',
  'prestamos',
  'amigos',
  'contactos',
  'mezclas',
] as const

export type TableName = (typeof TABLE_NAMES)[number]

export type SuiteRecord = {
  id: string
  creadoEn?: number
  actualizadoEn?: number
  [key: string]: unknown
}

export type AjustesRecord = SuiteRecord & {
  id: 'ajustes'
  tema?: string
  ultimaFechaRespaldo?: number
}

export type TableRecord = SuiteRecord | AjustesRecord

export class SuiteDatabase extends Dexie {
  [key: string]: unknown

  ajustes!: Table<AjustesRecord, string>
  personas!: Table<SuiteRecord, string>
  prendas!: Table<SuiteRecord, string>
  outfits!: Table<SuiteRecord, string>
  proyectos!: Table<SuiteRecord, string>
  sesiones!: Table<SuiteRecord, string>
  sesionActiva!: Table<SuiteRecord, string>
  prestamos!: Table<SuiteRecord, string>
  amigos!: Table<SuiteRecord, string>
  contactos!: Table<SuiteRecord, string>
  mezclas!: Table<SuiteRecord, string>

  constructor() {
    super('suite')

    // Future schema changes belong in version(2).stores(...).upgrade(...).
    this.version(1).stores({
      ajustes: 'id',
      personas: 'id, actualizadoEn',
      prendas: 'id, actualizadoEn',
      outfits: 'id, actualizadoEn',
      proyectos: 'id, actualizadoEn',
      sesiones: 'id, actualizadoEn',
      sesionActiva: 'id',
      prestamos: 'id, actualizadoEn',
      amigos: 'id, actualizadoEn',
      contactos: 'id, actualizadoEn',
      mezclas: 'id, actualizadoEn',
    })
  }
}

export const db = new SuiteDatabase()

export function tableFor(name: TableName): Table<TableRecord, string> {
  return db.table(name) as Table<TableRecord, string>
}
