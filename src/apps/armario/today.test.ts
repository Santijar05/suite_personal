import { beforeEach, describe, expect, it } from 'vitest'
import { exportBackup, parseBackup, replaceFromBackup } from '../../core/backup'
import { db } from '../../core/db'
import { listOutfits } from './store'
import { makePrenda } from './testPrenda'
import { alternarCandado, cambiarFiltros, deshacerPuesto, loadHoy, marcarPuesto, otraSugerencia } from './today'
import type { Prenda } from './types'

const at = (day: number, hour = 9) => new Date(2026, 11, day, hour).getTime()
const get = async (id: string) => await db.prendas.get(id) as unknown as Prenda

describe('outfit de hoy', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
    await db.prendas.bulkAdd([
      makePrenda('camisa', { vecesUsada: 4, ultimoUso: at(10) }),
      makePrenda('buso'),
      makePrenda('polo'),
      makePrenda('jean', { tipo: 'inferior' }),
      makePrenda('tenis', { tipo: 'calzado' }),
    ])
  })

  it('con el armario vacío no sugiere nada', async () => {
    await db.prendas.clear()
    expect(await loadHoy(at(30))).toBeNull()
  })

  it('se mantiene igual todo el día, hasta las 11 de la noche, y cambia al día siguiente', async () => {
    const morning = await loadHoy(at(30, 7), () => 0)
    expect((await loadHoy(at(30, 23), () => 0.99))?.hoy).toEqual(morning?.hoy)
    expect((await loadHoy(at(31, 0), () => 0.99))?.hoy.fecha).toBe('2026-12-31')
  })

  it('no pisa el tema ni la fecha de respaldo, y usa un solo registro de ajustes', async () => {
    await db.ajustes.put({ id: 'ajustes', tema: 'papel', ultimaFechaRespaldo: 123 })
    await loadHoy(at(30))
    expect(await db.ajustes.count()).toBe(1)
    expect(await db.ajustes.get('ajustes')).toMatchObject({ tema: 'papel', ultimaFechaRespaldo: 123, armarioHoy: { fecha: '2026-12-30' } })
  })

  it('recuerda la última ocasión y el clima al día siguiente, sin los candados', async () => {
    await loadHoy(at(30))
    await db.prendas.toCollection().modify({ ocasiones: ['casual', 'trabajo'], climas: ['templado', 'frio'] })
    await cambiarFiltros({ ocasion: 'trabajo', clima: 'frio' }, at(30))
    await alternarCandado('jean', at(30))
    expect((await loadHoy(at(31)))?.hoy).toMatchObject({ ocasion: 'trabajo', clima: 'frio', fijadas: [] })
  })

  it('"Me lo puse" suma un uso por prenda y guarda el outfit; el doble toque no cuenta dos veces', async () => {
    const view = await loadHoy(at(30))
    const ids = view!.hoy.prendaIds
    const before = await Promise.all(ids.map(get))
    await Promise.all([marcarPuesto(at(30, 23)), marcarPuesto(at(30, 23))])

    const outfits = await listOutfits()
    expect(outfits).toHaveLength(1)
    expect(outfits[0]).toMatchObject({ prendaIds: ids, fecha: '2026-12-30', ocasion: 'casual', clima: 'templado' })
    for (const prenda of before) expect(await get(prenda.id)).toMatchObject({ vecesUsada: prenda.vecesUsada + 1, ultimoUso: at(30, 23) })
  })

  it('después de "Me lo puse" el outfit sigue en pantalla ese día', async () => {
    const view = await loadHoy(at(30))
    await marcarPuesto(at(30, 10))
    const later = await loadHoy(at(30, 20))
    expect(later?.hoy.prendaIds).toEqual(view?.hoy.prendaIds)
    expect(later?.hoy.usado).not.toBeNull()
    expect(later?.falta).toBeNull()
  })

  it('si falla algo a mitad de camino, no queda nada a medias', async () => {
    await loadHoy(at(30))
    await db.outfits.add({ id: 'repetido' })
    await expect(marcarPuesto(at(30), 'repetido')).rejects.toThrow()
    expect((await get('jean')).vecesUsada).toBe(0)
    expect((await loadHoy(at(30)))?.hoy.usado).toBeNull()
  })

  it('"Deshacer" borra el outfit y devuelve el uso y la fecha anteriores', async () => {
    await loadHoy(at(30))
    await db.prendas.bulkDelete(['buso', 'polo'])
    await loadHoy(at(30))
    const before = await db.prendas.toArray()
    await marcarPuesto(at(30))
    const view = await deshacerPuesto(at(30))

    expect(await db.outfits.count()).toBe(0)
    expect(await get('camisa')).toMatchObject({ vecesUsada: 4, ultimoUso: at(10) })
    expect(await get('jean')).toMatchObject({ vecesUsada: 0, ultimoUso: null })
    expect((await db.prendas.toArray()).map((prenda) => prenda.id)).toEqual(before.map((prenda) => prenda.id))
    expect(view?.hoy.usado).toBeNull()
  })

  it('"Otra" respeta el candado y, si ya no queda nada, conserva lo que había', async () => {
    const first = await loadHoy(at(30))
    await alternarCandado('jean', at(30))
    const second = await otraSugerencia(at(30))
    expect(second?.hoy.prendaIds[0]).not.toBe(first?.hoy.prendaIds[0])
    expect(second?.hoy.fijadas).toEqual(['jean'])

    await alternarCandado('jean', at(30))
    await marcarPuesto(at(30))
    const stuck = await otraSugerencia(at(30))
    expect(stuck?.falta?.mensaje).toContain('últimos 3 días')
    expect(stuck?.hoy.usado).not.toBeNull()
  })

  it('si se borra una prenda sugerida o fijada, quita el candado y sugiere otra', async () => {
    const first = await loadHoy(at(30))
    const gone = first!.hoy.prendaIds[0]
    await alternarCandado(gone, at(30))
    await db.prendas.delete(gone)
    const next = await loadHoy(at(30))
    expect(next?.hoy.prendaIds).toHaveLength(3)
    expect(next?.hoy.prendaIds).not.toContain(gone)
    expect(next?.hoy.fijadas).toEqual([])
  })

  it('el outfit de hoy, las fotos y los guardados sobreviven al respaldo', async () => {
    await loadHoy(at(30))
    await marcarPuesto(at(30))
    const backup = await parseBackup(JSON.stringify(await exportBackup()))
    const [prendas, outfits, view] = [await db.prendas.toArray(), await db.outfits.toArray(), await loadHoy(at(30))]
    await db.delete()
    await db.open()
    await replaceFromBackup(backup)
    expect(await db.prendas.toArray()).toEqual(prendas)
    expect(await db.outfits.toArray()).toEqual(outfits)
    expect((await loadHoy(at(30)))?.hoy).toEqual(view?.hoy)
  })
})
