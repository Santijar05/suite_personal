export const COLORES_PROYECTO = ['coral', 'ambar', 'verde', 'turquesa', 'azul', 'violeta', 'rosa', 'grafito'] as const
export type ColorProyecto = (typeof COLORES_PROYECTO)[number]

export const COLOR_LABELS: Record<ColorProyecto, string> = {
  coral: 'Coral',
  ambar: 'Ámbar',
  verde: 'Verde',
  turquesa: 'Turquesa',
  azul: 'Azul',
  violeta: 'Violeta',
  rosa: 'Rosa',
  grafito: 'Grafito',
}

export type Proyecto = {
  id: string
  nombre: string
  color: ColorProyecto
  /** Horas por semana; null si no tiene meta. */
  metaSemanal: number | null
  archivado: boolean
  creadoEn: number
  actualizadoEn: number
}

export type Tipo = 'enfoque' | 'descanso'
export type Modo = 'pomodoro' | 'libre'

export type Sesion = {
  id: string
  /** null es "Sin proyecto". */
  proyectoId: string | null
  inicio: number
  fin: number
  /** Milisegundos en pausa entre inicio y fin; no cuentan como tiempo. */
  pausado: number
  tipo: Tipo
  nota: string
  creadoEn: number
  actualizadoEn: number
}

export type Pausa = { pausa: number; reanuda: number | null }

export type SesionActiva = {
  id: 'activa'
  proyectoId: string | null
  inicio: number
  modo: Modo
  tipo: Tipo
  pausas: Pausa[]
}

export type BloqueTerminado = { tipo: Tipo; fin: number }

/** Preferencias y último bloque; viven en el registro único de ajustes. */
export type AjustesEnfoque = { proyectoId: string | null; modo: Modo; bloqueTerminado: BloqueTerminado | null }
