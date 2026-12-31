import { colorPrenda, OCASION_LABELS } from './catalog'
import { daysBetween } from '../../core/dates'
import type { Clima, Ocasion, Prenda, TipoPrenda } from './types'

export const DIAS_DE_DESCANSO = 3
const BASE = ['superior', 'inferior', 'calzado'] as const

export type Filtros = { ocasion: Ocasion; clima: Clima }
export type Falta = { mensaje: string; tipo?: TipoPrenda }
export type Sugerencia = { ok: true; prendaIds: string[] } | { ok: false; falta: Falta }

type SuggestInput = {
  prendas: Prenda[]
  filtros: Filtros
  fijadas?: string[]
  anterior?: string[]
  ahora: number
  random?: () => number
}

const NOMBRE_TIPO: Record<TipoPrenda, string> = {
  superior: 'prendas superiores',
  inferior: 'prendas inferiores',
  calzado: 'calzado',
  capa: 'capas',
  accesorio: 'accesorios',
}
const NOMBRE_CLIMA: Record<Clima, string> = { calido: 'clima cálido', templado: 'clima templado', frio: 'clima frío' }

export function sirvePara(prenda: Prenda, { ocasion, clima }: Filtros): boolean {
  return prenda.ocasiones.includes(ocasion) && prenda.climas.includes(clima)
}

/** Usada hoy o en alguno de los 3 días anteriores. */
export function descansa(prenda: Prenda, ahora: number): boolean {
  return prenda.ultimoUso !== null && daysBetween(prenda.ultimoUso, ahora) <= DIAS_DE_DESCANSO
}

/** Los neutros combinan con todo; de los demás caben dos colores distintos. */
export function coloresCombinan(prendas: Prenda[]): boolean {
  return new Set(prendas.filter((prenda) => !colorPrenda(prenda.color).neutro).map((prenda) => prenda.color)).size <= 2
}

export function formalidadCombina(prendas: Prenda[]): boolean {
  const levels = prendas.map((prenda) => prenda.formalidad)
  return Math.max(...levels) - Math.min(...levels) <= 1
}

function shuffle<T>(values: T[], random: () => number): T[] {
  const result = [...values]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

type Regla = (prendas: Prenda[]) => boolean
type Extras = { capa: boolean; accesorio: boolean }
export type Candidatas = Record<TipoPrenda, Prenda[]>

function buscar(candidatas: Candidatas, extras: Extras, combina: Regla, acepta: (prendas: Prenda[]) => boolean): Prenda[] | null {
  const capas = extras.capa ? candidatas.capa : [null]
  const accesorios = extras.accesorio ? candidatas.accesorio : [null]
  for (const superior of candidatas.superior) {
    for (const inferior of candidatas.inferior) {
      if (!combina([superior, inferior])) continue
      for (const calzado of candidatas.calzado) {
        if (!combina([superior, inferior, calzado])) continue
        for (const capa of capas) {
          for (const accesorio of accesorios) {
            const outfit = [superior, inferior, calzado, capa, accesorio].filter((prenda) => prenda !== null)
            if (combina(outfit) && acepta(outfit)) return outfit
          }
        }
      }
    }
  }
  return null
}

export function explicarFalta(prendas: Prenda[], filtros: Filtros, candidatas: Candidatas): Falta {
  for (const tipo of BASE) {
    if (candidatas[tipo].length > 0) continue
    const delTipo = prendas.filter((prenda) => prenda.tipo === tipo)
    const nombre = NOMBRE_TIPO[tipo]
    const sirven = delTipo.filter((prenda) => sirvePara(prenda, filtros))
    if (sirven.length > 0 && sirven.every((prenda) => prenda.enLavado)) {
      return { tipo, mensaje: `Tus opciones de ${nombre} para esta ocasión y clima están en lavado.` }
    }
    if (sirven.some((prenda) => prenda.enLavado)) {
      return { tipo, mensaje: `Tus opciones de ${nombre} para esta ocasión y clima están en lavado o las usaste en los últimos ${DIAS_DE_DESCANSO} días.` }
    }
    if (sirven.length > 0) {
      return { tipo, mensaje: `Ya usaste en los últimos ${DIAS_DE_DESCANSO} días todas tus opciones de ${nombre} para esta ocasión y clima.` }
    }
    const ocasion = `para ${OCASION_LABELS[filtros.ocasion].toLowerCase()}`
    const clima = NOMBRE_CLIMA[filtros.clima]
    if (delTipo.length === 0) return { tipo, mensaje: `No hay ${nombre} en tu armario.` }
    if (delTipo.some((prenda) => prenda.ocasiones.includes(filtros.ocasion))) return { tipo, mensaje: `No hay ${nombre} para ${clima}.` }
    if (delTipo.some((prenda) => prenda.climas.includes(filtros.clima))) return { tipo, mensaje: `No hay ${nombre} ${ocasion}.` }
    return { tipo, mensaje: `No hay ${nombre} ${ocasion} con ${clima}.` }
  }
  const base = { capa: false, accesorio: false }
  if (buscar(candidatas, base, formalidadCombina, () => true)) {
    return { mensaje: 'Las prendas disponibles suman demasiados colores. Una prenda neutra lo resuelve.' }
  }
  return { mensaje: 'Las prendas disponibles tienen formalidades muy distintas entre sí.' }
}

export function suggestOutfit({ prendas, filtros, fijadas = [], anterior = [], ahora, random = Math.random }: SuggestInput): Sugerencia {
  const locked = prendas.filter((prenda) => fijadas.includes(prenda.id))
  const sucia = locked.find((prenda) => prenda.enLavado)
  if (sucia) return { ok: false, falta: { mensaje: `${sucia.nombre} está en lavado. Quítale el candado.` } }
  const invalid = locked.find((prenda) => !sirvePara(prenda, filtros))
  if (invalid) return { ok: false, falta: { mensaje: `${invalid.nombre} no sirve para esta ocasión y clima. Quítale el candado.` } }

  const candidatasDe = (tipo: TipoPrenda) => {
    const fija = locked.find((prenda) => prenda.tipo === tipo)
    // El candado es una elección de la persona: se salta el descanso.
    if (fija) return [fija]
    return shuffle(prendas.filter((prenda) => prenda.tipo === tipo && sirvePara(prenda, filtros) && !prenda.enLavado && !descansa(prenda, ahora)), random)
  }
  const candidatas: Candidatas = {
    superior: candidatasDe('superior'),
    inferior: candidatasDe('inferior'),
    calzado: candidatasDe('calzado'),
    capa: candidatasDe('capa'),
    accesorio: candidatasDe('accesorio'),
  }

  const capaFija = locked.some((prenda) => prenda.tipo === 'capa')
  const accesorioFijo = locked.some((prenda) => prenda.tipo === 'accesorio')
  const quiereCapa = capaFija || filtros.clima === 'frio' || (filtros.clima === 'templado' && random() < 0.35)
  const quiereAccesorio = accesorioFijo || random() < 0.5
  const opciones: Extras[] = [
    { capa: quiereCapa, accesorio: quiereAccesorio },
    { capa: quiereCapa, accesorio: !quiereAccesorio },
    { capa: !quiereCapa, accesorio: quiereAccesorio },
    { capa: !quiereCapa, accesorio: !quiereAccesorio },
  ].filter((extras) => (extras.capa || !capaFija) && (extras.accesorio || !accesorioFijo))

  const combina: Regla = (outfit) => coloresCombinan(outfit) && formalidadCombina(outfit)
  const previas = new Set(anterior)
  const mismaBase = (outfit: Prenda[]) => outfit.filter((prenda) => (BASE as readonly string[]).includes(prenda.tipo)).every((prenda) => previas.has(prenda.id))
  const identico = (outfit: Prenda[]) => outfit.length === previas.size && outfit.every((prenda) => previas.has(prenda.id))
  // Primero cambia la ropa; si no se puede, cambian los extras; si tampoco, repite.
  const preferencias = previas.size === 0
    ? [() => true]
    : [(outfit: Prenda[]) => !mismaBase(outfit), (outfit: Prenda[]) => !identico(outfit), () => true]

  for (const acepta of preferencias) {
    for (const extras of opciones) {
      const outfit = buscar(candidatas, extras, combina, acepta)
      if (outfit) return { ok: true, prendaIds: outfit.map((prenda) => prenda.id) }
    }
  }
  if (locked.length > 0 && BASE.every((tipo) => candidatas[tipo].length > 0)) {
    return { ok: false, falta: { mensaje: 'Nada combina con lo que fijaste. Quita un candado para ver más opciones.' } }
  }
  return { ok: false, falta: explicarFalta(prendas, filtros, candidatas) }
}
