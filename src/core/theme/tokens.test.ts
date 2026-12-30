import { describe, expect, it } from 'vitest'
import css from './tokens.css?raw'
import { THEMES } from './themes'

function tokensOf(theme: string): Record<string, string> {
  const block = css.match(new RegExp(`\\[data-tema='${theme}'\\]\\s*\\{([^}]+)\\}`))?.[1] ?? ''
  return Object.fromEntries([...block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()]))
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((channel) => (channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (light + 0.05) / (dark + 0.05)
}

describe('tokens de los temas', () => {
  it('todos los temas definen exactamente los mismos tokens', () => {
    const names = Object.keys(tokensOf('claro')).sort()
    expect(names.length).toBeGreaterThan(20)
    for (const theme of THEMES) expect(Object.keys(tokensOf(theme)).sort()).toEqual(names)
  })

  it.each(THEMES)('%s: el texto llega a 4.5:1', (theme) => {
    const t = tokensOf(theme)
    const pairs = [
      ['--texto', '--bg'], ['--texto', '--superficie'], ['--texto', '--hundido'],
      ['--texto-suave', '--bg'], ['--texto-suave', '--superficie'],
      ['--acento', '--bg'], ['--acento', '--superficie'],
      ['--accion-texto', '--accion'],
      ['--lienzo-texto', '--lienzo'], ['--bloque-texto', '--bloque'], ['--bloque-suave', '--bloque'],
    ]
    for (const [front, back] of pairs) expect(contrast(t[front], t[back]), `${front} sobre ${back}`).toBeGreaterThanOrEqual(4.5)
  })

  it.each(THEMES)('%s: los colores de las apps llegan a 3:1 en iconos', (theme) => {
    const t = tokensOf(theme)
    for (const name of Object.keys(t).filter((key) => key.startsWith('--app-'))) {
      expect(contrast(t[name], t['--superficie']), name).toBeGreaterThanOrEqual(3)
      expect(contrast(t[name], t['--hundido']), `${name} activo`).toBeGreaterThanOrEqual(3)
    }
  })
})
