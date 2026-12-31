import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../core/db'
import { ThemeProvider } from '../../core/theme/ThemeProvider'
import { AppShell } from '../../shell/AppShell'
import { getActiva, guardarSesion, listSesiones } from './store'
import { MINUTO } from './time'

let root: Root
let container: HTMLElement
const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 80)) })

async function open(path: string) {
  await act(async () => root.render(<ThemeProvider><MemoryRouter key={Math.random()} initialEntries={[path]}><AppShell /></MemoryRouter></ThemeProvider>))
  await settle()
}

async function tap(selector: string, text: string) {
  const element = [...container.querySelectorAll<HTMLElement>(selector)].find((item) => item.textContent?.includes(text))
  if (!element) throw new Error(`No está ${text}`)
  await act(async () => element.click())
  await settle()
}

describe('temporizador de enfoque', () => {
  beforeEach(async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }))
    vi.stubGlobal('scrollTo', () => undefined)
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value: function (this: HTMLDialogElement) { this.open = true } })
    Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value: function (this: HTMLDialogElement) { this.open = false } })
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

  it('empieza con dos toques desde inicio, y la tarjeta muestra lo que corre', async () => {
    await open('/')
    await tap('main a', 'Enfoque')
    await tap('button', 'Iniciar')
    expect(await getActiva()).toMatchObject({ modo: 'pomodoro', tipo: 'enfoque' })
    expect(container.querySelector('[role="timer"]')?.textContent).toMatch(/^2[45]:/)
    await open('/')
    expect(container.querySelector('main a[href="/enfoque"]')?.textContent).toMatch(/Sin proyecto: 2[45]:/)
  })

  it('un bloque que se cumplió con la app cerrada se guarda al abrir cualquier pantalla y ofrece descanso', async () => {
    const inicio = Date.now() - 28 * MINUTO
    await db.sesionActiva.put({ id: 'activa', proyectoId: null, inicio, modo: 'pomodoro', tipo: 'enfoque', pausas: [] })
    await open('/ajustes')
    expect(await listSesiones()).toMatchObject([{ inicio, fin: inicio + 25 * MINUTO }])
    await open('/enfoque')
    expect(container.textContent).toContain('Terminaste un bloque de 25 minutos.')
    await tap('button', 'Descansar')
    expect(await getActiva()).toMatchObject({ tipo: 'descanso' })
  })

  it('una sesión editada cambia la gráfica al instante', async () => {
    const hoy = new Date()
    const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 0, 0).getTime()
    const sesion = await guardarSesion({ proyectoId: null, inicio, fin: inicio + 30 * MINUTO, nota: '' })
    await open('/enfoque/historial')
    const today = () => container.querySelector('li[data-hoy="true"]')?.getAttribute('aria-label')
    expect(today()).toContain('30 min')
    await act(async () => { await guardarSesion({ proyectoId: null, inicio, fin: inicio + 95 * MINUTO, nota: '' }, sesion.id) })
    await settle()
    expect(today()).toContain('1 h 35 min')
  })
})
