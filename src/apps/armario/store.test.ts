import { beforeEach, describe, expect, it } from 'vitest'
import { exportBackup, parseBackup, replaceFromBackup } from '../../core/backup'
import { db } from '../../core/db'
import { createPrenda, deletePrenda, filterPrendas, listOutfitsForPrenda, updatePrenda, type PrendaInput } from './store'
import type { Outfit, Prenda } from './types'

const photo = 'data:image/jpeg;base64,Zm90by1kZS1wcmV1YmE='
const input: PrendaInput = {
  foto: photo,
  fotoRecortada: false,
  nombre: 'Camiseta azul',
  tipo: 'superior',
  color: 'azul',
  ocasiones: ['casual', 'universidad'],
  climas: ['calido', 'templado'],
  formalidad: 2,
  nota: 'Algodón',
}

function outfit(id: string, prendaIds: string[], fecha: string): Outfit {
  return {
    id,
    prendaIds,
    fecha,
    ocasion: 'casual',
    nota: '',
    creadoEn: 1,
    actualizadoEn: 1,
  }
}

describe('datos del armario', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  it('crea una prenda con historial de uso inicial y marcas de tiempo', async () => {
    const prenda = await createPrenda(input, 1234, 'prenda-1')

    expect(prenda).toEqual({
      ...input,
      id: 'prenda-1',
      vecesUsada: 0,
      ultimoUso: null,
      creadoEn: 1234,
      actualizadoEn: 1234,
    })
    expect(await db.prendas.get('prenda-1')).toEqual(prenda)
  })

  it('combina los filtros activos sin perder prendas con varias ocasiones y climas', () => {
    const prendas = [
      { ...input, id: 'uno', vecesUsada: 0, ultimoUso: null, creadoEn: 1, actualizadoEn: 1 },
      { ...input, id: 'dos', nombre: 'Pantalón negro', tipo: 'inferior', color: 'negro', ocasiones: ['trabajo'], climas: ['frio'], formalidad: 4, vecesUsada: 0, ultimoUso: null, creadoEn: 2, actualizadoEn: 2 },
      { ...input, id: 'tres', nombre: 'Camiseta roja', color: 'rojo', ocasiones: ['deporte'], vecesUsada: 0, ultimoUso: null, creadoEn: 3, actualizadoEn: 3 },
    ] satisfies Prenda[]

    expect(filterPrendas(prendas, { tipo: 'superior', color: 'azul', ocasion: 'universidad', clima: 'templado' }).map((prenda) => prenda.id)).toEqual(['uno'])
    expect(filterPrendas(prendas, { ocasion: 'deporte' }).map((prenda) => prenda.id)).toEqual(['tres'])
    expect(filterPrendas(prendas, {}).map((prenda) => prenda.id)).toEqual(['uno', 'dos', 'tres'])
  })

  it('editar conserva id, fecha de creación e historial de uso', async () => {
    const prenda = await createPrenda(input, 1, 'prenda-1')
    await db.prendas.put({ ...prenda, vecesUsada: 9, ultimoUso: 500 })

    const updated = await updatePrenda('prenda-1', { ...input, nombre: 'Camisa', formalidad: 4 }, 900)

    expect(updated).toEqual({ ...prenda, nombre: 'Camisa', formalidad: 4, vecesUsada: 9, ultimoUso: 500, creadoEn: 1, actualizadoEn: 900 })
    expect(await db.prendas.get('prenda-1')).toEqual(updated)
    await expect(updatePrenda('no-existe', input)).rejects.toThrow('ya no existe')
  })

  it('borra una prenda sin borrar ni alterar los outfits que la usaban', async () => {
    await createPrenda(input, 1, 'prenda-1')
    const guardado = outfit('outfit-1', ['prenda-1', 'otra-prenda'], '2026-12-30')
    await db.outfits.put(guardado)

    await deletePrenda('prenda-1')

    expect(await db.prendas.get('prenda-1')).toBeUndefined()
    expect(await db.outfits.get('outfit-1')).toEqual(guardado)
  })

  it('encuentra solo los outfits de la prenda y los ordena por fecha local descendente', async () => {
    await db.outfits.bulkAdd([
      outfit('antiguo', ['prenda-1'], '2026-10-01'),
      outfit('otro', ['prenda-2'], '2026-12-31'),
      outfit('reciente', ['prenda-1', 'prenda-2'], '2026-12-30'),
    ])

    expect((await listOutfitsForPrenda('prenda-1')).map((item) => item.id)).toEqual(['reciente', 'antiguo'])
  })

  it('respalda y restaura una prenda con foto y su outfit sin cambiar sus campos', async () => {
    const prenda = await createPrenda(input, 1, 'prenda-1')
    const guardado = outfit('outfit-1', ['prenda-1'], '2026-12-30')
    await db.outfits.put(guardado)
    const backup = await exportBackup()

    await db.transaction('rw', [db.prendas, db.outfits], async () => {
      await db.prendas.clear()
      await db.outfits.clear()
    })
    await replaceFromBackup(await parseBackup(JSON.stringify(backup)))

    expect(await db.prendas.get('prenda-1')).toEqual({ ...prenda })
    expect(await db.outfits.get('outfit-1')).toEqual(guardado)
    expect((await db.prendas.get('prenda-1'))?.foto).toBe(photo)
  })
})
