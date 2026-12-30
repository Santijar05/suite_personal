import { describe, expect, it } from 'vitest'
import { coloresCombinan, descansa, formalidadCombina, suggestOutfit, type Filtros } from './suggest'
import { makePrenda } from './testPrenda'
import type { Prenda } from './types'

const ahora = new Date(2026, 11, 30, 10).getTime()
const hace = (dias: number) => new Date(2026, 11, 30 - dias, 22).getTime()
const filtros: Filtros = { ocasion: 'casual', clima: 'templado' }

/** Generador repetible, para probar muchas sugerencias distintas. */
function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

const base = [
  makePrenda('camisa'),
  makePrenda('jean', { tipo: 'inferior' }),
  makePrenda('tenis', { tipo: 'calzado' }),
]

function many(prendas: Prenda[], extra: Partial<Parameters<typeof suggestOutfit>[0]> = {}): Prenda[][] {
  return Array.from({ length: 200 }, (_, seed) => {
    const result = suggestOutfit({ prendas, filtros, ahora, random: seeded(seed + 1), ...extra })
    if (!result.ok) throw new Error(result.falta.mensaje)
    return result.prendaIds.map((id) => prendas.find((prenda) => prenda.id === id)!)
  })
}
function falta(prendas: Prenda[], extra: Partial<Parameters<typeof suggestOutfit>[0]> = {}) {
  const result = suggestOutfit({ prendas, filtros, ahora, ...extra })
  return result.ok ? null : result.falta
}

describe('reglas del outfit', () => {
  it('lleva una superior, una inferior y calzado; capa y accesorio son opcionales', () => {
    const outfits = many([...base, makePrenda('chaqueta', { tipo: 'capa' }), makePrenda('gorra', { tipo: 'accesorio' })])
    for (const outfit of outfits) {
      const tipos = outfit.map((prenda) => prenda.tipo)
      expect(tipos.slice(0, 3)).toEqual(['superior', 'inferior', 'calzado'])
      expect(new Set(tipos).size).toBe(tipos.length)
    }
    expect(new Set(outfits.map((outfit) => outfit.length))).toEqual(new Set([3, 4, 5]))
  })

  it('todas las prendas cumplen la ocasión y el clima', () => {
    const outfits = many([
      ...base,
      makePrenda('formal', { ocasiones: ['formal'] }),
      makePrenda('abrigada', { climas: ['frio'] }),
      makePrenda('ruana', { tipo: 'capa', climas: ['frio'] }),
    ])
    expect(outfits.flat().every((prenda) => prenda.ocasiones.includes('casual') && prenda.climas.includes('templado'))).toBe(true)
  })

  it('con clima frío incluye capa si hay una disponible, y si no hay, sugiere igual', () => {
    const frio = base.map((prenda) => ({ ...prenda, climas: ['frio' as const] }))
    const abrigo = makePrenda('abrigo', { tipo: 'capa', climas: ['frio'] })
    const clima = { filtros: { ocasion: 'casual', clima: 'frio' } } as const
    expect(many([...frio, abrigo], clima).every((outfit) => outfit.some((prenda) => prenda.id === 'abrigo'))).toBe(true)
    expect(many(frio, clima).every((outfit) => outfit.length === 3)).toBe(true)
  })

  it('no repite lo que se usó en los últimos 3 días, contando días de calendario', () => {
    expect([0, 1, 3, 4].map((dias) => descansa(makePrenda('x', { ultimoUso: hace(dias) }), ahora))).toEqual([true, true, true, false])
    const outfits = many([...base, makePrenda('reciente', { ultimoUso: hace(2) }), makePrenda('descansada', { ultimoUso: hace(4) })])
    expect(outfits.flat().some((prenda) => prenda.id === 'reciente')).toBe(false)
    expect(outfits.flat().some((prenda) => prenda.id === 'descansada')).toBe(true)
  })

  it('una prenda fijada se salta el descanso y siempre aparece', () => {
    const prendas = [...base, makePrenda('fija', { ultimoUso: hace(0) })]
    expect(many(prendas, { fijadas: ['fija'] }).every((outfit) => outfit[0].id === 'fija')).toBe(true)
  })

  it('no pasa de dos colores que no sean neutros', () => {
    const [rojo, azul, verde, negro] = (['rojo', 'azul', 'verde', 'negro'] as const).map((color) => makePrenda(color, { color }))
    expect(coloresCombinan([rojo, azul, negro])).toBe(true)
    expect(coloresCombinan([rojo, azul, verde])).toBe(false)
    const outfits = many([rojo, azul, verde, makePrenda('jean', { tipo: 'inferior', color: 'azul' }), makePrenda('tenis', { tipo: 'calzado', color: 'rojo' })])
    expect(outfits.every(coloresCombinan)).toBe(true)
    expect(outfits.flat().some((prenda) => prenda.id === 'verde')).toBe(false)
  })

  it('las formalidades no se separan más de un punto', () => {
    const outfits = many([...base, makePrenda('blazer', { formalidad: 4 }), makePrenda('polo', { formalidad: 3 })])
    expect(outfits.every(formalidadCombina)).toBe(true)
    expect(outfits.flat().some((prenda) => prenda.id === 'blazer')).toBe(false)
  })

  it('"Otra" no repite si hay alternativa, y repite si es la única', () => {
    const anterior = ['camisa', 'jean', 'tenis']
    const outfits = many([...base, makePrenda('buso')], { anterior })
    expect(outfits.every((outfit) => outfit[0].id === 'buso')).toBe(true)
    expect(many(base, { anterior }).every((outfit) => outfit.length === 3)).toBe(true)
    const conGorra = many([...base, makePrenda('gorra', { tipo: 'accesorio' })], { anterior })
    expect(conGorra.every((outfit) => outfit.length === 4)).toBe(true)
  })
})

describe('qué falta', () => {
  it('dice qué prenda falta y para qué', () => {
    const sinCalzado = base.slice(0, 2)
    expect(falta(sinCalzado)).toEqual({ tipo: 'calzado', mensaje: 'No hay calzado en tu armario.' })
    expect(falta([...sinCalzado, makePrenda('botas', { tipo: 'calzado', climas: ['frio'] })])).toEqual({ tipo: 'calzado', mensaje: 'No hay calzado para clima templado.' })
    expect(falta([...sinCalzado, makePrenda('zapatos', { tipo: 'calzado', ocasiones: ['formal'] })])).toEqual({ tipo: 'calzado', mensaje: 'No hay calzado para casual.' })
  })

  it('distingue descanso, formalidad, colores y candados', () => {
    expect(falta([...base.slice(0, 2), makePrenda('tenis', { tipo: 'calzado', ultimoUso: hace(1) })])?.mensaje).toContain('últimos 3 días')
    expect(falta([...base.slice(0, 2), makePrenda('zapatos', { tipo: 'calzado', formalidad: 5 })])?.mensaje).toContain('formalidades')
    expect(falta([makePrenda('a', { color: 'rojo' }), makePrenda('b', { tipo: 'inferior', color: 'azul' }), makePrenda('c', { tipo: 'calzado', color: 'verde' })])?.mensaje).toContain('colores')
    expect(falta([...base, makePrenda('smoking', { formalidad: 5 })], { fijadas: ['smoking'] })?.mensaje).toContain('candado')
  })
})
