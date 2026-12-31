import type { CSSProperties } from 'react'
import type { Proyecto } from './types'

export function colorDe(proyecto: Proyecto | undefined): string {
  return proyecto ? `var(--proyecto-${proyecto.color})` : 'var(--app-enfoque)'
}

/** En gráficas, lo que no tiene proyecto va neutro para no confundirse con uno. */
export function colorEnGrafica(proyecto: Proyecto | undefined): string {
  return proyecto ? colorDe(proyecto) : 'color-mix(in srgb, var(--texto-suave) 45%, var(--superficie))'
}

export function conColor(proyecto: Proyecto | undefined): CSSProperties {
  return { '--color-app': colorDe(proyecto) } as CSSProperties
}

export function nombreDe(proyecto: Proyecto | undefined): string {
  return proyecto?.nombre ?? 'Sin proyecto'
}
