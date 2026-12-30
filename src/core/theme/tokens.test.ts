import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const css = readFileSync(resolve(__dirname, 'tokens.css'), 'utf-8')

function extractTokens(cssText: string, themeSelector: string): Record<string, string> {
  const tokens: Record<string, string> = {}
  const themeRegex = new RegExp(`${themeSelector}\\s*\\{([^}]+)\\}`, 's')
  const match = cssText.match(themeRegex)
  if (!match) return tokens

  const content = match[1]
  const tokenRegex = /(--[\w-]+)\s*:\s*([^;]+);/g
  let tokenMatch
  while ((tokenMatch = tokenRegex.exec(content)) !== null) {
    tokens[tokenMatch[1].trim()] = tokenMatch[2].trim()
  }
  return tokens
}

describe('Design tokens', () => {
  it('Claro defines --accion #1B1B1B and --acento #2F5BEA', () => {
    const tokens = extractTokens(css, "\\[data-tema='claro'\\]")
    expect(tokens['--accion']).toBe('#1b1b1b')
    expect(tokens['--acento']).toBe('#2f5bea')
  })

  it('Papel defines --radio-pill 4px and --borde-grueso 1px', () => {
    const tokens = extractTokens(css, "\\[data-tema='papel'\\]")
    expect(tokens['--radio-pill']).toBe('4px')
    expect(tokens['--borde-grueso']).toBe('1px')
  })

  it('Retro defines --radio-pill 0px and --borde-grueso 2px', () => {
    const tokens = extractTokens(css, "\\[data-tema='retro'\\]")
    expect(tokens['--radio-pill']).toBe('0px')
    expect(tokens['--borde-grueso']).toBe('2px')
  })

  it('All themes define app color tokens', () => {
    const appTokens = ['--app-armario', '--app-enfoque', '--app-prestamos', '--app-radar', '--app-ambiente']
    for (const theme of ['claro', 'oscuro', 'papel', 'retro']) {
      const tokens = extractTokens(css, `\\[data-tema='${theme}'\\]`)
      for (const token of appTokens) {
        expect(tokens[token]).toBeDefined()
        expect(tokens[token]).not.toBe('')
      }
    }
  })
})