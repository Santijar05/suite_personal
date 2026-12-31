import { db } from '../../core/db'
import { coloresCombinan, explicarFalta, formalidadCombina, sirvePara, type Candidatas, type Falta, type Filtros } from './suggest'
import { listPrendas } from './store'
import { CLIMAS, OCASIONES, type Clima, type Ocasion, type Prenda, type TipoPrenda } from './types'

export const MAX_DIAS = 21

export type Viaje = { nombre: string; dias: number; ocasiones: Ocasion[]; climas: Clima[] }
export type DiaDeViaje = Filtros & { prendaIds: string[]; falta: Falta | null }

/** Vive en el registro único de ajustes, como el outfit de hoy, para entrar en el respaldo. */
export type Maleta = Viaje & { plan: DiaDeViaje[]; extras: string[]; empacadas: string[]; creadoEn: number }

/** Reparte ocasiones y climas entre los días para que ninguno se quede sin ropa. */
export function repartirDias({ dias, ocasiones, climas }: Viaje): Filtros[] {
  const combos = OCASIONES.filter((ocasion) => ocasiones.includes(ocasion))
    .flatMap((ocasion) => CLIMAS.filter((clima) => climas.includes(clima)).map((clima) => ({ ocasion, clima })))
  // En diagonal, para que con pocos días ya salgan todas las ocasiones y climas.
  const [alto, ancho] = [ocasiones.length, climas.length]
  let ciclo = alto
  while (ciclo % ancho !== 0) ciclo += alto
  return Array.from({ length: dias }, (_, dia) => combos[(dia % alto) * ancho + ((dia + Math.floor(dia / ciclo)) % ancho)])
}

/**
 * Arma un outfit por día con la menor cantidad de prendas: repite calzado, capa e
 * inferiores antes de sumar otros, y cambia de prenda superior mientras haya.
 */
export function planearMaleta(prendas: Prenda[], viaje: Viaje, random: () => number = Math.random): DiaDeViaje[] {
  const usos = new Map<string, number>()
  let ayer = new Set<string>()
  const azar = new Map(prendas.map((prenda) => [prenda.id, random() * 0.9]))

  const costo = (prenda: Prenda): number => {
    const veces = usos.get(prenda.id) ?? 0
    // Lo que está en lavado se puede llevar, pero mejor lo que ya está limpio.
    const nueva = (azar.get(prenda.id) ?? 0) + (prenda.enLavado ? 2 : 0)
    if (prenda.tipo === 'superior') return veces === 0 ? 1 + nueva : veces * 10 + (ayer.has(prenda.id) ? 3 : 0)
    if (prenda.tipo === 'inferior') return veces === 0 ? 4 + nueva : (veces - 1) * 6
    return veces === 0 ? 8 + nueva : 0
  }

  return repartirDias(viaje).map((filtros) => {
    const candidatasDe = (tipo: TipoPrenda) => prendas
      .filter((prenda) => prenda.tipo === tipo && sirvePara(prenda, filtros))
      .map((prenda) => ({ prenda, costo: costo(prenda) }))
      .sort((a, b) => a.costo - b.costo)
    const superiores = candidatasDe('superior')
    const inferiores = candidatasDe('inferior')
    const calzados = candidatasDe('calzado')
    const capas = filtros.clima === 'calido' ? [] : candidatasDe('capa')

    let mejor: { prendas: Prenda[]; costo: number } | null = null
    const probar = (outfit: Prenda[], total: number) => {
      if ((!mejor || total < mejor.costo) && coloresCombinan(outfit) && formalidadCombina(outfit)) mejor = { prendas: outfit, costo: total }
    }
    // Viajar con frío y sin abrigo solo si no hay ninguno que combine.
    const SIN_CAPA = capas.length > 0 ? 100 : 0
    for (const superior of superiores) {
      for (const inferior of inferiores) {
        for (const calzado of calzados) {
          const base = [superior.prenda, inferior.prenda, calzado.prenda]
          const total = superior.costo + inferior.costo + calzado.costo
          const tope = (mejor as { costo: number } | null)?.costo ?? Infinity
          // Van de menor a mayor costo: de aquí en adelante nada mejora.
          if (total >= tope) break
          for (const capa of capas) probar([...base, capa.prenda], total + capa.costo)
          probar(base, total + SIN_CAPA)
        }
      }
    }

    const elegido = mejor as { prendas: Prenda[] } | null
    if (!elegido) {
      const candidatas: Candidatas = {
        superior: superiores.map((item) => item.prenda),
        inferior: inferiores.map((item) => item.prenda),
        calzado: calzados.map((item) => item.prenda),
        capa: [],
        accesorio: [],
      }
      return { ...filtros, prendaIds: [], falta: explicarFalta(prendas, filtros, candidatas) }
    }
    for (const { id } of elegido.prendas) usos.set(id, (usos.get(id) ?? 0) + 1)
    ayer = new Set(elegido.prendas.map((prenda) => prenda.id))
    return { ...filtros, prendaIds: elegido.prendas.map((prenda) => prenda.id), falta: null }
  })
}

/** Todo lo que va en la maleta, sin repetir. */
export function contenido({ plan, extras }: Pick<Maleta, 'plan' | 'extras'>): string[] {
  return [...new Set([...plan.flatMap((dia) => dia.prendaIds), ...extras])]
}

export async function getMaleta(): Promise<Maleta | null> {
  return ((await db.ajustes.get('ajustes'))?.armarioMaleta as Maleta | null | undefined) ?? null
}

async function writeMaleta(armarioMaleta: Maleta | null, now: number): Promise<void> {
  const settings = await db.ajustes.get('ajustes')
  await db.ajustes.put({ creadoEn: now, ...settings, id: 'ajustes', actualizadoEn: now, armarioMaleta })
}

export function hacerMaleta(viaje: Viaje, now = Date.now(), random = Math.random): Promise<void> {
  return db.transaction('rw', db.ajustes, db.prendas, async () => {
    const plan = planearMaleta(await listPrendas(), viaje, random)
    await writeMaleta({ ...viaje, plan, extras: [], empacadas: [], creadoEn: now }, now)
  })
}

function cambiar(update: (maleta: Maleta, prendas: Prenda[]) => Maleta | null, now: number): Promise<void> {
  return db.transaction('rw', db.ajustes, db.prendas, async () => {
    const maleta = await getMaleta()
    if (maleta) await writeMaleta(update(maleta, await listPrendas()), now)
  })
}

const alternar = (ids: string[], id: string) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id])

/** Otra combinación para el mismo viaje. Conserva los extras y lo ya empacado que siga en la lista. */
export function rehacerMaleta(now = Date.now(), random = Math.random): Promise<void> {
  return cambiar((maleta, prendas) => {
    const next = { ...maleta, plan: planearMaleta(prendas, maleta, random) }
    const ids = contenido(next)
    return { ...next, empacadas: maleta.empacadas.filter((id) => ids.includes(id)) }
  }, now)
}

export function alternarEmpacada(id: string, now = Date.now()): Promise<void> {
  return cambiar((maleta) => ({ ...maleta, empacadas: alternar(maleta.empacadas, id) }), now)
}

export function alternarExtra(id: string, now = Date.now()): Promise<void> {
  return cambiar((maleta) => {
    const next = { ...maleta, extras: alternar(maleta.extras, id) }
    return { ...next, empacadas: contenido(next).includes(id) ? maleta.empacadas : maleta.empacadas.filter((item) => item !== id) }
  }, now)
}

export function borrarMaleta(now = Date.now()): Promise<void> {
  return cambiar(() => null, now)
}
