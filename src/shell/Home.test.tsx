import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../core/db'
import { ThemeProvider } from '../core/theme/ThemeProvider'
import { AppShell } from './AppShell'

let root: Root
let container: HTMLElement

async function open(path: string) {
  await act(async () => root.render(<ThemeProvider><MemoryRouter initialEntries={[path]}><AppShell /></MemoryRouter></ThemeProvider>))
}

describe('estructura de la suite', () => {
  beforeEach(async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }))
    vi.stubGlobal('scrollTo', () => undefined)
    await db.delete()
    await db.open()
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  })

  it('el menú lleva a las cinco apps y a ajustes, con nombre accesible', async () => {
    await open('/')
    expect([...container.querySelectorAll('nav a')].map((link) => link.textContent)).toEqual(['Armario', 'Enfoque', 'Préstamos', 'Radar', 'Ambiente', 'Ajustes'])
  })

  it.each(['/armario', '/enfoque', '/prestamos', '/radar', '/ambiente', '/ajustes'])('%s tiene un título y un enlace a inicio', async (path) => {
    await open(path)
    expect(container.querySelectorAll('h1')).toHaveLength(1)
    expect(container.querySelector('header a')?.getAttribute('href')).toBe('/')
  })

  it('saltar al contenido mueve el foco sin cambiar de pantalla', async () => {
    await open('/ajustes')
    await act(async () => container.querySelector<HTMLAnchorElement>('a[href="#main-content"]')?.click())
    expect(document.activeElement?.id).toBe('main-content')
    expect(container.querySelector('h1')?.textContent).toBe('Ajustes')
  })
})
