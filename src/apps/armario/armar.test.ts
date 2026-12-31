import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../core/db'
import { alternarPrenda, consejo, ocasionComun } from './armar'
import { costoPorUso, resumenCosto } from './stats'
import { borrarArmado, filterPrendas, guardarArmado, listOutfits, listPrendas, setEnLavado, updatePrenda } from './store'
import { suggestOutfit } from './suggest'
import { makePrenda } from './testPrenda'
import { deshacerPuesto, loadHoy, marcarPuesto, ponerHoy } from './today'

const at = (day: number, hour = 9) => new Date(2026, 11, day, hour).getTime()
const camisa = makePrenda('camisa')
const buso = makePrenda('buso', { color: 'rojo' })
const jean = makePrenda('jean', { tipo: 'inferior', color: 'azul' })
const tenis = makePrenda('tenis', { tipo: 'calzado', color: 'verde', formalidad: 5 })

beforeEach(async () => {
  await db.delete()
  await db.open()
  await db.prendas.bulkAdd([camisa, buso, jean, { ...tenis, formalidad: 2, color: 'negro' }])
})

describe('armar a mano', () => {
  it('lleva una prenda por tipo, en el orden del collage', () => {
    const outfit = [tenis, camisa, jean].reduce(alternarPrenda, [])
    expect(outfit.map(({ id }) => id)).toEqual(['camisa', 'jean', 'tenis'])
    expect(alternarPrenda(outfit, buso).map(({ id }) => id)).toEqual(['buso', 'jean', 'tenis'])
    expect(alternarPrenda(outfit, camisa).map(({ id }) => id)).toEqual(['jean', 'tenis'])
  })

  it('aconseja sin bloquear y busca la ocasión que comparten', () => {
    expect(consejo([buso, jean, tenis])).toContain('colores fuertes')
    expect(consejo([camisa, { ...tenis, color: 'negro' }])).toContain('formales')
    expect(consejo([camisa, jean])).toBeNull()
    expect(ocasionComun([makePrenda('a', { ocasiones: ['casual', 'salida'] }), makePrenda('b', { ocasiones: ['salida'] })])).toBe('salida')
  })

  it('usarlo hoy se mantiene, y al marcarlo suma uso y queda con fecha', async () => {
    await loadHoy(at(30))
    await ponerHoy(['buso', 'jean'], { ocasion: 'salida' }, at(30, 10))
    expect((await loadHoy(at(30, 20)))?.hoy).toMatchObject({ prendaIds: ['buso', 'jean'], ocasion: 'salida', clima: 'templado' })
    await marcarPuesto(at(30, 21))
    expect(await listOutfits()).toMatchObject([{ fecha: '2026-12-30', prendaIds: ['buso', 'jean'] }])
  })

  it('guardado para después no suma uso, y borrar no toca los usados', async () => {
    const armado = await guardarArmado([camisa, jean], 5)
    expect(armado).toMatchObject({ fecha: null, ocasion: 'casual' })
    expect((await listPrendas()).every(({ vecesUsada }) => vecesUsada === 0)).toBe(true)
    await loadHoy(at(30))
    await marcarPuesto(at(30), 'usado')
    expect((await listOutfits()).map(({ id }) => id)).toEqual(['usado', armado.id])
    await borrarArmado(armado.id)
    await borrarArmado('usado')
    expect((await listOutfits()).map(({ id }) => id)).toEqual(['usado'])
  })
})

describe('ropa en lavado', () => {
  it('no sale en las sugerencias, ni con candado, y lo explica', async () => {
    const filtros = { ocasion: 'casual', clima: 'templado' } as const
    const base = [camisa, { ...buso, enLavado: true }, jean, { ...tenis, formalidad: 2 as const, color: 'negro' as const }]
    for (let i = 0; i < 20; i += 1) expect(suggestOutfit({ prendas: base, filtros, ahora: at(30) })).toMatchObject({ prendaIds: expect.not.arrayContaining(['buso']) })
    expect(suggestOutfit({ prendas: base, filtros, fijadas: ['buso'], ahora: at(30) })).toMatchObject({ falta: { mensaje: 'buso está en lavado. Quítale el candado.' } })
    expect(suggestOutfit({ prendas: base.map((prenda) => ({ ...prenda, enLavado: prenda.tipo === 'inferior' })), filtros, ahora: at(30) })).toMatchObject({ falta: { mensaje: 'Tus opciones de prendas inferiores para esta ocasión y clima están en lavado.' } })
  })

  it('mandar al lavado una prenda del outfit de hoy cambia la sugerencia', async () => {
    const antes = (await loadHoy(at(30)))!.hoy.prendaIds
    const superior = antes.find((id) => id === 'camisa' || id === 'buso')!
    await setEnLavado([superior], true)
    const despues = (await loadHoy(at(30, 12)))!.hoy.prendaIds
    expect(despues).not.toContain(superior)
    expect(despues).toHaveLength(3)
  })

  it('después de usarla no cambia el outfit del día, y deshacer la deja limpia', async () => {
    await loadHoy(at(30))
    const usado = (await marcarPuesto(at(30)))!.hoy
    await setEnLavado([usado.prendaIds[0]], true)
    expect((await loadHoy(at(30, 20)))!.hoy.prendaIds).toEqual(usado.prendaIds)
    await deshacerPuesto(at(30, 21))
    expect(filterPrendas(await listPrendas(), { enLavado: true })).toEqual([])
  })

  it('editar una prenda no la saca del lavado', async () => {
    await setEnLavado(['camisa'], true)
    const { foto, fotoRecortada, tipo, color, ocasiones, climas, formalidad, nota } = camisa
    expect(await updatePrenda('camisa', { foto, fotoRecortada, tipo, color, ocasiones, climas, formalidad, nota, nombre: 'Otra', precio: 80000 })).toMatchObject({ enLavado: true, precio: 80000, nombre: 'Otra' })
  })
})

describe('costo por uso', () => {
  it('divide el precio entre las puestas y separa lo que no se ha estrenado', () => {
    const barata = makePrenda('barata', { precio: 100_000, vecesUsada: 30 })
    const cara = makePrenda('cara', { precio: 90_000, vecesUsada: 2 })
    const nueva = makePrenda('nueva', { precio: 50_000 })
    expect([costoPorUso(barata), costoPorUso(nueva), costoPorUso(makePrenda('x', { vecesUsada: 3 }))]).toEqual([3333, null, null])
    const resumen = resumenCosto([cara, nueva, barata, makePrenda('x')])
    expect(resumen).toMatchObject({ total: 240_000, conPrecio: 3, sinEstrenar: [nueva] })
    expect(resumen.usadas.map(({ prenda }) => prenda.id)).toEqual(['barata', 'cara'])
  })
})
