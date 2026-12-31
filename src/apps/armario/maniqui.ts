import type { AjusteManiqui, LugarAccesorio, Prenda } from './types'

/** El lienzo del maniquí. El cuerpo va centrado en x = 120 y pisa en y = 448. */
export const ANCHO = 240
export const ALTO = 468
const CENTRO = ANCHO / 2

export const CUERPOS = ['recta', 'curvas', 'ancha'] as const
export type Cuerpo = (typeof CUERPOS)[number]
export const CUERPO_LABELS: Record<Cuerpo, string> = { recta: 'Recta', curvas: 'Curvas', ancha: 'Ancha' }

/** Medios anchos, desde el centro. */
type Medidas = { hombro: number; pecho: number; cintura: number; cadera: number }
const MEDIDAS: Record<Cuerpo, Medidas> = {
  recta: { hombro: 47, pecho: 36, cintura: 32, cadera: 35 },
  curvas: { hombro: 41, pecho: 34, cintura: 27, cadera: 40 },
  ancha: { hombro: 53, pecho: 46, cintura: 46, cadera: 48 },
}
const CUELLO = 80
const CINTURA = 176
const TOBILLO = 436
const PISO = 452
const LARGO_PIERNA = TOBILLO - CINTURA + 4

const pie = ({ cadera }: Medidas) => cadera * 0.42 + 4
const mano = ({ hombro }: Medidas) => ({ x: hombro + 11, y: 238 })

/** Trazos de la silueta: torso con piernas, brazo derecho y brazo izquierdo. */
export function trazos(cuerpo: Cuerpo) {
  const m = MEDIDAS[cuerpo]
  const muslo = m.cadera * 0.5
  const tobillo = m.cadera * 0.42
  const lado = (s: 1 | -1) => {
    const x = (value: number) => CENTRO + s * value
    return [
      `C ${x(9)} 84 ${x(m.hombro - 12)} 86 ${x(m.hombro)} 97`,
      `C ${x(m.hombro)} 108 ${x(m.pecho + 1)} 112 ${x(m.pecho)} 124`,
      `C ${x(m.pecho)} 146 ${x(m.cintura)} 158 ${x(m.cintura)} ${CINTURA}`,
      `C ${x(m.cintura)} 194 ${x(m.cadera)} 200 ${x(m.cadera)} 220`,
      `C ${x(m.cadera)} 262 ${x(muslo + 13)} 300 ${x(muslo + 11)} 330`,
      `C ${x(muslo + 14)} 366 ${x(tobillo + 9)} 400 ${x(tobillo + 8)} 432`,
      `Q ${x(tobillo + 16)} 446 ${x(tobillo + 10)} 448 H ${x(tobillo - 7)}`,
      `C ${x(tobillo - 8)} 400 ${x(muslo - 13)} 366 ${x(muslo - 9)} 330`,
      `C ${x(muslo - 12)} 296 ${x(3)} 268 ${CENTRO} 238`,
    ].join(' ')
  }
  const brazo = (s: 1 | -1) => `M ${CENTRO + s * (m.hombro - 7)} 100 Q ${CENTRO + s * (m.hombro + 3)} 165 ${CENTRO + s * mano(m).x} ${mano(m).y}`
  return {
    torso: [`M ${CENTRO + 9} 62 L ${CENTRO + 9} 78 ${lado(1)} Z`, `M ${CENTRO - 9} 62 L ${CENTRO - 9} 78 ${lado(-1)} Z`, `M ${CENTRO - 9} 58 h 18 V 239 h -18 Z`],
    brazos: [brazo(1), brazo(-1)],
  }
}

/** Lo que se sabe de una foto sin fondo. Todo entre 0 y 1, respecto al marco de la foto. */
export type Medida = {
  /** Ancho sobre alto de la foto. */
  aspecto: number
  caja: { x: number; y: number; w: number; h: number }
  /** Franja del centro a la altura del pecho, sin contar mangas separadas. */
  torso: { x: number; w: number }
  /** Franja de arriba, la pretina de un pantalón. */
  pretina: { x: number; w: number }
  /** El lado bajo de un zapato visto de perfil es la punta. */
  puntaDerecha: boolean
}

const VISIBLE = 40

function mediana(values: number[]): number {
  return [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]
}

export function medirAlfa(alfa: Uint8ClampedArray | number[], ancho: number, alto: number): Medida | null {
  const visible = (x: number, y: number) => alfa[y * ancho + x] > VISIBLE
  let [x0, y0, x1, y1] = [ancho, alto, -1, -1]
  for (let y = 0; y < alto; y += 1) {
    for (let x = 0; x < ancho; x += 1) {
      if (!visible(x, y)) continue
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      y0 = Math.min(y0, y)
      y1 = Math.max(y1, y)
    }
  }
  if (x1 < 0) return null
  const [w, h] = [x1 - x0 + 1, y1 - y0 + 1]
  const centro = Math.round((x0 + x1) / 2)

  const franja = (desde: number, hasta: number) => {
    const izquierdas: number[] = []
    const derechas: number[] = []
    for (let y = Math.round(y0 + h * desde); y <= Math.min(y1, Math.round(y0 + h * hasta)); y += 1) {
      if (!visible(centro, y)) continue
      let [a, b] = [centro, centro]
      while (a > x0 && visible(a - 1, y)) a -= 1
      while (b < x1 && visible(b + 1, y)) b += 1
      izquierdas.push(a)
      derechas.push(b)
    }
    if (izquierdas.length === 0) return { x: x0 / ancho, w: w / ancho }
    const [a, b] = [mediana(izquierdas), mediana(derechas)]
    return { x: a / ancho, w: (b - a + 1) / ancho }
  }
  const masa = (desde: number, hasta: number) => {
    let total = 0
    for (let y = y0; y <= y1; y += 1) for (let x = desde; x <= hasta; x += 1) if (visible(x, y)) total += 1
    return total
  }
  return {
    aspecto: ancho / alto,
    caja: { x: x0 / ancho, y: y0 / alto, w: w / ancho, h: h / alto },
    torso: franja(0.6, 0.85),
    pretina: franja(0.03, 0.12),
    puntaDerecha: masa(x0, centro) >= masa(centro, x1),
  }
}

const LUGARES: [LugarAccesorio, RegExp][] = [
  ['cabeza', /gorr|sombrer|cachucha|boina|balaca|diadema/],
  ['ojos', /gafa|lente/],
  ['cuello', /bufanda|collar|cadena|corbata|corbat|pa[nñ]uel/],
  ['cintura', /correa|cintur|cangur|ri[nñ]onera/],
  ['muneca', /reloj|pulsera|manilla|brazalete/],
]

/** Se adivina por el nombre; lo demás, como un bolso, va en la mano. */
export function lugarDe({ nombre, maniqui }: Pick<Prenda, 'nombre' | 'maniqui'>): LugarAccesorio {
  return maniqui?.lugar ?? LUGARES.find(([, words]) => words.test(nombre.toLowerCase()))?.[0] ?? 'mano'
}

/** Una vista de perfil ancha es un solo zapato: se repite en cada pie. */
export function vaPorPie(prenda: Pick<Prenda, 'maniqui'>, { aspecto, caja }: Medida): boolean {
  return prenda.maniqui?.porPie ?? (caja.w * aspecto) / caja.h >= 1.6
}

export type Pieza = { x: number; y: number; width: number; height: number; espejo: boolean }

const entre = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Dónde va cada foto sobre el cuerpo. Dos piezas solo para el zapato que se repite. */
export function colocar(prenda: Pick<Prenda, 'tipo' | 'nombre' | 'maniqui'>, medida: Medida, cuerpo: Cuerpo): Pieza[] {
  const m = MEDIDAS[cuerpo]
  const { caja, aspecto } = medida
  const ajuste = prenda.maniqui

  /** Ubica la foto para que lo visible mida ancho × alto, con su centro en cx y su borde superior en arriba. */
  const poner = (ancho: number, alto: number, cx: number, arriba: number, centroFoto = caja.x + caja.w / 2, espejo = false): Pieza => {
    const width = ancho / caja.w
    const height = alto / caja.h
    const pieza = { width, height, x: cx - (espejo ? 1 - centroFoto : centroFoto) * width, y: arriba - caja.y * height, espejo }
    if (!ajuste) return pieza
    const crecer = ajuste.escala - 1
    // Crece desde el centro de lo visible, para que no se corra al cambiar el tamaño.
    return {
      espejo,
      width: width * ajuste.escala,
      height: height * ajuste.escala,
      x: pieza.x + ajuste.x - (cx - pieza.x) * crecer,
      y: pieza.y + ajuste.y - (caja.y + caja.h / 2) * height * crecer,
    }
  }
  // Extendida, la ropa se ve más ancha que puesta: se estrecha un poco al vestirla.
  // Si las mangas cuelgan pegadas al torso, la franja las incluye: el ancho mínimo evita que quede chica.
  const vestir = (franja: { x: number; w: number }, objetivo: number, minimo: number, largo: (natural: number) => number, estrecha: number, arriba: number) => {
    const anchoFoto = Math.max(objetivo / franja.w, minimo / caja.w)
    const alto = largo(((anchoFoto / aspecto) * caja.h) / estrecha)
    const natural = (alto / caja.h) * aspecto
    const width = entre(anchoFoto, natural * 0.7, natural * 1.1)
    return [poner(width * caja.w, alto, CENTRO, arriba, franja.x + franja.w / 2)]
  }
  const proporcion = (ancho: number, maxAlto: number) => {
    const alto = (ancho * caja.h) / (caja.w * aspecto)
    return alto > maxAlto ? { ancho: (ancho * maxAlto) / alto, alto: maxAlto } : { ancho, alto }
  }

  switch (prenda.tipo) {
    case 'superior':
      return vestir(medida.torso, Math.max(m.pecho, m.cadera * 0.92) * 2.2, m.hombro * 1.7, (alto) => entre(alto, 118, 180), 0.85, CUELLO)
    case 'capa':
      return vestir(medida.torso, Math.max(m.pecho, m.cadera) * 2.45, (m.hombro + 11) * 2, (alto) => entre(alto, 132, 270), 0.85, CUELLO - 3)
    case 'inferior':
      // Un pantalón largo llega al tobillo; un short o una falda conserva su proporción.
      return vestir(medida.pretina, m.cintura * 2.2, 0, (alto) => (caja.h / aspecto / medida.pretina.w > 1.9 ? LARGO_PIERNA : Math.max(alto, 66)), 0.8, CINTURA - 6)
    case 'calzado': {
      if (vaPorPie(prenda, medida)) {
        const { ancho, alto } = proporcion(44, 74)
        // Las puntas miran hacia afuera, como los pies del maniquí.
        return ([1, -1] as const).map((lado) => poner(ancho, alto, CENTRO + lado * (pie(m) + 7), PISO - alto, undefined, (lado === 1) !== medida.puntaDerecha))
      }
      const { ancho, alto } = proporcion(pie(m) * 2 + 34, 66)
      return [poner(ancho, alto, CENTRO, PISO - alto)]
    }
    case 'accesorio': {
      const { ancho, alto } = {
        cabeza: proporcion(56, 46),
        ojos: proporcion(42, 24),
        cuello: proporcion(46, 110),
        cintura: proporcion(m.cintura * 2.15, 40),
        muneca: proporcion(20, 26),
        mano: proporcion(58, 92),
      }[lugarDe(prenda)]
      const donde = {
        cabeza: { cx: CENTRO, y: 41 - alto },
        ojos: { cx: CENTRO, y: 38 - alto / 2 },
        cuello: { cx: CENTRO, y: 72 },
        cintura: { cx: CENTRO, y: CINTURA - alto / 2 },
        muneca: { cx: CENTRO + mano(m).x - 3, y: 214 - alto / 2 },
        mano: { cx: CENTRO + mano(m).x + 4, y: mano(m).y - 6 },
      }[lugarDe(prenda)]
      return [poner(ancho, alto, donde.cx, donde.y)]
    }
  }
}

/** De adentro hacia afuera: el pantalón cae sobre el zapato y la capa va encima. */
export const CAPAS: readonly Prenda['tipo'][] = ['calzado', 'inferior', 'superior', 'capa', 'accesorio']

export const SIN_AJUSTE: AjusteManiqui = { x: 0, y: 0, escala: 1 }
