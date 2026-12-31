import { beforeEach, describe, expect, it } from 'vitest'
import { exportBackup, parseBackup, replaceFromBackup } from '../../core/backup'
import { db } from '../../core/db'
import { alternarEmpacada, alternarExtra, borrarMaleta, contenido, getMaleta, hacerMaleta, planearMaleta, rehacerMaleta, repartirDias, type Viaje } from './maleta'
import { coloresCombinan, formalidadCombina, sirvePara } from './suggest'
import { makePrenda } from './testPrenda'
import { CLIMAS, OCASIONES, type Prenda } from './types'

const viaje = (overrides: Partial<Viaje> = {}): Viaje => ({ nombre: '', dias: 4, ocasiones: ['casual'], climas: ['templado'], ...overrides })
const varias = (tipo: Prenda['tipo'], total: number, overrides: Partial<Prenda> = {}) =>
  Array.from({ length: total }, (_, index) => makePrenda(`${tipo}-${index}`, { tipo, ...overrides }))
const armario = [...varias('superior', 6), ...varias('inferior', 4), ...varias('calzado', 3), ...varias('capa', 2)]

describe('plan de la maleta', () => {
  it('reparte todas las ocasiones y climas sin dejar combinaciones por fuera', () => {
    for (const ocasiones of [OCASIONES.slice(0, 1), OCASIONES.slice(0, 2), OCASIONES.slice(0, 3)]) {
      for (const climas of [CLIMAS.slice(0, 1), CLIMAS.slice(0, 2), CLIMAS.slice(0, 3)]) {
        const total = ocasiones.length * climas.length
        const dias = repartirDias(viaje({ dias: total, ocasiones, climas }))
        expect(new Set(dias.map(({ ocasion, clima }) => `${ocasion}-${clima}`)).size).toBe(total)
      }
    }
  })

  it('cambia de prenda superior cada día y repite lo demás', () => {
    const plan = planearMaleta(armario, viaje())
    const ids = contenido({ plan, extras: [] })
    const cuenta = (tipo: string) => ids.filter((id) => id.startsWith(tipo)).length
    expect([cuenta('superior'), cuenta('inferior'), cuenta('calzado'), cuenta('capa')]).toEqual([4, 2, 1, 1])
  })

  it('si el viaje dura más que las prendas superiores, las reparte sin repetir dos días seguidos', () => {
    const plan = planearMaleta(armario, viaje({ dias: 14 }))
    const superiores = plan.map(({ prendaIds }) => prendaIds[0])
    expect(superiores.every((id, index) => id !== superiores[index - 1])).toBe(true)
    expect(Math.max(...armario.slice(0, 6).map(({ id }) => superiores.filter((item) => item === id).length))).toBe(3)
  })

  it('cada día cumple ocasión, clima, colores y formalidad', () => {
    const colores = ['rojo', 'verde', 'azul', 'negro', 'cafe', 'gris'] as const
    const variado = Array.from({ length: 60 }, (_, index) => makePrenda(`p${index}`, {
      tipo: (['superior', 'inferior', 'calzado', 'capa'] as const)[index % 4],
      color: colores[(index * 5) % 6],
      formalidad: (1 + (index % 3)) as Prenda['formalidad'],
      ocasiones: index % 7 === 0 ? ['casual'] : ['casual', 'salida'],
      climas: index % 5 ? ['templado', 'frio'] : ['calido', 'templado', 'frio'],
    }))
    const porId = new Map(variado.map((prenda) => [prenda.id, prenda]))
    const plan = planearMaleta(variado, viaje({ dias: 21, ocasiones: ['casual', 'salida'], climas: ['frio', 'templado'] }))
    for (const dia of plan) {
      const outfit = dia.prendaIds.map((id) => porId.get(id)!)
      expect(outfit.length).toBeGreaterThanOrEqual(3)
      expect(outfit.every((prenda) => sirvePara(prenda, dia))).toBe(true)
      expect(coloresCombinan(outfit) && formalidadCombina(outfit)).toBe(true)
    }
  })

  it('con calor no lleva capa, y prefiere lo limpio sobre lo que está en lavado', () => {
    const ropa = armario.map((prenda) => ({ ...prenda, climas: ['calido' as const], enLavado: prenda.id === 'calzado-0' || prenda.id === 'calzado-1' }))
    const ids = contenido({ plan: planearMaleta(ropa, viaje({ climas: ['calido'] })), extras: [] })
    expect(ids.some((id) => id.startsWith('capa'))).toBe(false)
    expect(ids).toContain('calzado-2')
  })

  it('dice qué falta', () => {
    const [dia] = planearMaleta(armario, viaje({ climas: ['frio'] }))
    expect(dia).toMatchObject({ prendaIds: [], falta: { tipo: 'superior', mensaje: 'No hay prendas superiores para clima frío.' } })
  })
})

describe('maleta guardada', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
    await db.prendas.bulkAdd([...armario, makePrenda('gorra', { tipo: 'accesorio' })])
    await db.ajustes.put({ id: 'ajustes', tema: 'papel' })
    await hacerMaleta(viaje({ nombre: 'Medellín' }), 1)
  })

  it('empacar y agregar extras se guarda, y quitar un extra también lo desempaca', async () => {
    await alternarExtra('gorra')
    await alternarEmpacada('gorra')
    expect(await getMaleta()).toMatchObject({ nombre: 'Medellín', extras: ['gorra'], empacadas: ['gorra'] })
    await alternarExtra('gorra')
    expect(await getMaleta()).toMatchObject({ extras: [], empacadas: [] })
  })

  it('otra combinación conserva lo empacado que sigue en la lista', async () => {
    await alternarExtra('gorra')
    for (const id of contenido((await getMaleta())!)) await alternarEmpacada(id)
    await rehacerMaleta()
    const maleta = (await getMaleta())!
    expect(maleta.empacadas).toContain('gorra')
    expect(maleta.empacadas.every((id) => contenido(maleta).includes(id))).toBe(true)
  })

  it('entra en el respaldo sin tocar otros ajustes, y se puede vaciar', async () => {
    const before = await getMaleta()
    const backup = await parseBackup(JSON.stringify(await exportBackup()))
    await db.delete()
    await db.open()
    await replaceFromBackup(backup)
    expect(await getMaleta()).toEqual(before)
    await borrarMaleta()
    expect(await getMaleta()).toBeNull()
    expect(await db.ajustes.get('ajustes')).toMatchObject({ tema: 'papel' })
  })
})
