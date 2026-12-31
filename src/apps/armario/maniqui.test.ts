import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../../core/db'
import { colocar, CUERPOS, lugarDe, medirAlfa, vaPorPie, type Cuerpo, type Medida, type Pieza } from './maniqui'
import { getAjustesManiqui, guardarAjustePrenda, guardarAjustesManiqui } from './maniquiStore'
import { getPrenda, updatePrenda } from './store'
import { makePrenda } from './testPrenda'
import type { TipoPrenda } from './types'

/** Dibuja rectángulos [x, y, ancho, alto] sobre un marco de 80 × 100. */
function foto(...rects: [number, number, number, number][]): Medida {
  const alfa = new Array<number>(8000).fill(0)
  for (const [x, y, w, h] of rects) for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) alfa[j * 80 + i] = 255
  return medirAlfa(alfa, 80, 100)!
}
/** Lo que ocupa la prenda visible, sin el margen transparente. */
const visible = (pieza: Pieza, { caja }: Medida) => ({
  x0: pieza.x + (pieza.espejo ? 1 - caja.x - caja.w : caja.x) * pieza.width,
  x1: pieza.x + (pieza.espejo ? 1 - caja.x : caja.x + caja.w) * pieza.width,
  y0: pieza.y + caja.y * pieza.height,
  y1: pieza.y + (caja.y + caja.h) * pieza.height,
})
const camiseta = foto([20, 10, 40, 70], [5, 10, 70, 20])
const pantalon = foto([25, 5, 30, 15], [25, 20, 12, 75], [43, 20, 12, 75])
const short = foto([15, 20, 50, 15], [15, 35, 22, 25], [43, 35, 22, 25])
const zapato = foto([10, 50, 60, 20], [10, 35, 25, 15])
const vestir = (tipo: TipoPrenda, medida: Medida, cuerpo: Cuerpo = 'recta', extra = {}) =>
  colocar(makePrenda('x', { tipo, ...extra }), medida, cuerpo).map((pieza) => visible(pieza, medida))

describe('medir una foto sin fondo', () => {
  it('encuentra la prenda y separa el torso de las mangas', () => {
    expect(camiseta.caja).toEqual({ x: 5 / 80, y: 0.1, w: 70 / 80, h: 0.7 })
    expect(camiseta.torso).toEqual({ x: 0.25, w: 0.5 })
    expect(pantalon.pretina).toEqual({ x: 25 / 80, w: 30 / 80 })
    expect(zapato.puntaDerecha).toBe(true)
  })

  it('una foto vacía no se mide', () => {
    expect(medirAlfa(new Array<number>(100).fill(0), 10, 10)).toBeNull()
  })
})

describe('vestir el maniquí', () => {
  it('en las tres siluetas, la camiseta va del cuello a la cadera y el pantalón de la cintura al tobillo', () => {
    for (const cuerpo of CUERPOS) {
      const [arriba] = vestir('superior', camiseta, cuerpo)
      expect(arriba.y0).toBeCloseTo(80)
      expect(arriba.y1).toBeGreaterThan(195)
      expect(arriba.y1).toBeLessThan(262)
      expect((arriba.x0 + arriba.x1) / 2).toBeCloseTo(120)
      const [abajo] = vestir('inferior', pantalon, cuerpo)
      expect(abajo.y0).toBeCloseTo(170)
      expect(abajo.y1).toBeCloseTo(434)
      expect(abajo.y0).toBeLessThan(arriba.y1)
    }
  })

  it('una chaqueta con las mangas pegadas al torso cubre los hombros', () => {
    const [capa] = vestir('capa', foto([10, 10, 60, 80]))
    expect(capa.x1 - capa.x0).toBeGreaterThanOrEqual(110)
  })

  it('un short no se estira hasta el tobillo', () => {
    expect(vestir('inferior', short)[0].y1).toBeLessThan(320)
  })

  it('un solo zapato se repite en espejo, y un par va una vez, siempre en el piso', () => {
    const piezas = vestir('calzado', zapato)
    expect(piezas).toHaveLength(2)
    expect(piezas[0].x0 + piezas[1].x1).toBeCloseTo(240)
    const par = foto([10, 20, 25, 60], [45, 20, 25, 60])
    expect(vestir('calzado', par)).toHaveLength(1)
    for (const { y1 } of [...piezas, ...vestir('calzado', par)]) expect(y1).toBeCloseTo(452)
    expect(vaPorPie({ maniqui: { x: 0, y: 0, escala: 1, porPie: true } }, par)).toBe(true)
  })

  it('ubica los accesorios por su nombre, y la persona puede cambiarlo', () => {
    expect(['Gorra roja', 'Gafas', 'Bufanda gris', 'Correa', 'Reloj', 'Bolso'].map((nombre) => lugarDe({ nombre }))).toEqual(['cabeza', 'ojos', 'cuello', 'cintura', 'muneca', 'mano'])
    expect(lugarDe({ nombre: 'Gorra', maniqui: { x: 0, y: 0, escala: 1, lugar: 'mano' } })).toBe('mano')
  })

  it('el ajuste mueve la prenda y la agranda desde su centro', () => {
    const [antes] = vestir('superior', camiseta)
    const [despues] = vestir('superior', camiseta, 'recta', { maniqui: { x: 10, y: -5, escala: 1.5 } })
    expect((despues.x0 + despues.x1) / 2).toBeCloseTo((antes.x0 + antes.x1) / 2 + 10)
    expect((despues.y0 + despues.y1) / 2).toBeCloseTo((antes.y0 + antes.y1) / 2 - 5)
    expect(despues.y1 - despues.y0).toBeCloseTo((antes.y1 - antes.y0) * 1.5)
  })
})

describe('guardar el maniquí', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
    await db.prendas.add(makePrenda('camisa'))
    await db.ajustes.put({ id: 'ajustes', tema: 'papel' })
  })

  it('recuerda vista y silueta sin tocar otros ajustes', async () => {
    expect(await getAjustesManiqui()).toEqual({ vista: 'collage', cuerpo: 'recta' })
    await guardarAjustesManiqui({ vista: 'maniqui' })
    await guardarAjustesManiqui({ cuerpo: 'curvas' })
    expect(await getAjustesManiqui()).toEqual({ vista: 'maniqui', cuerpo: 'curvas' })
    expect(await db.ajustes.get('ajustes')).toMatchObject({ tema: 'papel' })
  })

  it('el ajuste de una prenda sobrevive a editarla, pero no a cambiarle la foto', async () => {
    const ajuste = { x: 4, y: 2, escala: 1.2 }
    await guardarAjustePrenda('camisa', ajuste)
    const prenda = (await getPrenda('camisa'))!
    expect((await updatePrenda('camisa', { ...prenda, nombre: 'Otra' })).maniqui).toEqual(ajuste)
    expect((await updatePrenda('camisa', { ...prenda, foto: 'data:image/png;base64,BBBB' })).maniqui).toBeUndefined()
    await guardarAjustePrenda('camisa', ajuste)
    await guardarAjustePrenda('camisa', null)
    expect(await getPrenda('camisa')).not.toHaveProperty('maniqui')
  })
})
