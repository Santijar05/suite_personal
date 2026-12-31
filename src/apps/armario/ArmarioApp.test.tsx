import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../core/db'
import { ThemeProvider } from '../../core/theme/ThemeProvider'
import { AppShell } from '../../shell/AppShell'
import type { Outfit, Prenda } from './types'

const photo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL9WQAAAABJRU5ErkJggg=='
let root: Root
let container: HTMLElement

function prenda(id: string, nombre: string, overrides: Partial<Prenda> = {}): Prenda {
  return {
    id,
    foto: photo,
    fotoRecortada: true,
    nombre,
    tipo: 'superior',
    color: 'azul',
    ocasiones: ['casual', 'universidad'],
    climas: ['templado'],
    formalidad: 2,
    vecesUsada: 0,
    ultimoUso: null,
    nota: '',
    creadoEn: 1,
    actualizadoEn: 1,
    ...overrides,
  }
}

async function open(path: string) {
  await act(async () => {
    root.render(<ThemeProvider><MemoryRouter initialEntries={[path]}><AppShell /></MemoryRouter></ThemeProvider>)
  })
}

async function click(element: Element | null | undefined) {
  await act(async () => {
    element?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await new Promise((resolve) => setTimeout(resolve, 20))
  })
}

function buttonNamed(name: string) {
  return [...container.querySelectorAll('button')].find((button) => button.textContent?.includes(name))
}

describe('pantallas iniciales del armario', () => {
  beforeEach(async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }))
    vi.stubGlobal('scrollTo', () => undefined)
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value: function (this: HTMLDialogElement) { this.open = true },
    })
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value: function (this: HTMLDialogElement) { this.open = false },
    })
    await db.delete()
    await db.open()
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('invita a añadir la primera prenda cuando el armario está vacío', async () => {
    await open('/armario')

    expect(container.querySelector('h1')?.textContent).toBe('Armario')
    expect(container.textContent).toContain('Añade tu primera prenda')
    expect(container.querySelector('a[href="/armario/nueva"]')).not.toBeNull()
    expect(container.querySelector('svg')).not.toBeNull()
  })

  it('muestra las prendas, filtra por tipo y ofrece las tres vistas', async () => {
    await db.prendas.bulkAdd([
      prenda('camiseta', 'Camiseta azul'),
      prenda('tenis', 'Tenis blancos', { tipo: 'calzado', color: 'blanco', formalidad: 2 }),
    ])

    await open('/armario')
    expect(container.textContent).toContain('Camiseta azul')
    expect(container.textContent).toContain('Tenis blancos')
    expect(container.querySelectorAll('input[name][value="catalogo"]')).toHaveLength(1)
    expect(container.querySelectorAll('input[name][value="perchero"]')).toHaveLength(1)
    expect(container.querySelectorAll('input[name][value="lista"]')).toHaveLength(1)

    await click(buttonNamed('Calzado'))

    expect(container.textContent).not.toContain('Camiseta azul')
    expect(container.textContent).toContain('Tenis blancos')
  })

  it('presenta los campos obligatorios primero y la nota al final en Nueva prenda', async () => {
    await open('/armario/nueva')

    expect(container.querySelector('h1')?.textContent).toBe('Nueva prenda')
    expect(container.querySelectorAll('input[type="file"]')).toHaveLength(2)
    const text = container.querySelector('form')?.textContent ?? ''
    expect(text.indexOf('Nombre')).toBeLessThan(text.indexOf('Tipo'))
    expect(text.indexOf('Tipo')).toBeLessThan(text.indexOf('Color principal'))
    expect(text.indexOf('Color principal')).toBeLessThan(text.indexOf('Ocasiones'))
    expect(text.indexOf('Ocasiones')).toBeLessThan(text.indexOf('Clima'))
    expect(text.indexOf('Clima')).toBeLessThan(text.indexOf('Formalidad'))
    expect(text.indexOf('Formalidad')).toBeLessThan(text.indexOf('Nota'))
    expect(text.indexOf('Nota')).toBeLessThan(text.indexOf('Guardar y agregar otra'))
  })

  it('muestra uso y outfits en Detalle, conserva placeholders y pide confirmación al borrar', async () => {
    await db.prendas.bulkAdd([
      prenda('camiseta', 'Camiseta azul', { vecesUsada: 7, ultimoUso: new Date(2026, 11, 30, 12).getTime() }),
      prenda('pantalon', 'Pantalón negro', { tipo: 'inferior', color: 'negro' }),
    ])
    const outfit: Outfit = {
      id: 'outfit-1',
      prendaIds: ['camiseta', 'pantalon', 'borrada'],
      fecha: '2026-12-30',
      ocasion: 'casual',
      nota: 'Para la tarde',
      creadoEn: 1,
      actualizadoEn: 1,
    }
    await db.outfits.put(outfit)

    await open('/armario/prenda/camiseta')
    expect(container.querySelector('h1')?.textContent).toBe('Camiseta azul')
    expect(container.textContent).toContain('7')
    expect(container.textContent).toContain('Para la tarde')
    expect(container.textContent).toContain('Prenda eliminada')

    await click(buttonNamed('Eliminar prenda'))
    expect(container.querySelector('dialog')?.open).toBe(true)
    await click(buttonNamed('Sí, eliminar'))

    expect(await db.prendas.get('camiseta')).toBeUndefined()
    expect(await db.outfits.get('outfit-1')).toEqual(outfit)
    expect(container.querySelector('h1')?.textContent).toBe('Armario')
  })

  it('edita los datos sin volver a subir la foto', async () => {
    await db.prendas.put(prenda('camiseta', 'Camiseta azul', { vecesUsada: 7 }))
    await open('/armario/prenda/camiseta/editar')
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)) })

    await click(buttonNamed('Trabajo'))
    await act(async () => {
      container.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
      await new Promise((resolve) => setTimeout(resolve, 40))
    })

    expect(await db.prendas.get('camiseta')).toMatchObject({ foto: photo, ocasiones: ['casual', 'universidad', 'trabajo'], vecesUsada: 7 })
    expect(container.querySelector('h1')?.textContent).toBe('Camiseta azul')
  })

  it('desde inicio se llega al outfit sugerido, y "Me lo puse" lo deja en Guardados', async () => {
    const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 60)) })
    await db.prendas.bulkAdd([
      prenda('camiseta', 'Camiseta azul'),
      prenda('jean', 'Jean negro', { tipo: 'inferior', color: 'negro' }),
      prenda('tenis', 'Tenis blancos', { tipo: 'calzado', color: 'blanco' }),
    ])
    await open('/')
    await settle()
    const tile = container.querySelector<HTMLAnchorElement>('main a[href="/armario/hoy"]')
    expect(tile?.textContent).toContain('Tu outfit de hoy: casual, clima templado')

    await act(async () => { tile?.click() })
    await settle()
    expect(container.querySelector('h1')?.textContent).toBe('Outfit de hoy')
    expect(container.querySelector('figcaption')?.textContent).toBe('Camiseta azul, Jean negro, Tenis blancos')

    await click(buttonNamed('Me lo puse'))
    await settle()
    expect(container.textContent).toContain('Te lo pusiste hoy')
    await act(async () => { [...container.querySelectorAll('a')].find((link) => link.textContent === 'Guardados')?.click() })
    await settle()
    expect(container.querySelectorAll('li img')).toHaveLength(3)
  })

  it('arma un outfit a mano, lo guarda y lo pone como el de hoy', async () => {
    const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 80)) })
    await db.prendas.bulkAdd([
      prenda('camiseta', 'Camiseta azul'),
      prenda('buso', 'Buso sucio', { enLavado: true }),
      prenda('jean', 'Jean negro', { tipo: 'inferior', color: 'negro' }),
    ])
    await open('/armario/armar')
    await settle()
    expect(buttonNamed('Buso sucio')?.disabled).toBe(true)
    expect(buttonNamed('Usar hoy')?.disabled).toBe(true)
    await click(buttonNamed('Camiseta azul'))
    await click(buttonNamed('Jean negro'))
    await click(buttonNamed('Guardar'))
    await settle()
    expect(container.querySelector('h1')?.textContent).toBe('Guardados')
    await click(buttonNamed('Armado por ti'))
    await click(buttonNamed('Usar hoy'))
    await settle()
    expect(container.querySelector('figcaption')?.textContent).toBe('Camiseta azul, Jean negro')
  })

  it('si falta calzado lo dice y ofrece agregarlo con los datos puestos', async () => {
    await db.prendas.bulkAdd([prenda('camiseta', 'Camiseta azul'), prenda('jean', 'Jean', { tipo: 'inferior' })])
    await open('/armario/hoy')
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 60)) })
    expect(container.textContent).toContain('No hay calzado en tu armario.')
    expect(container.querySelector('a[href="/armario/nueva?tipo=calzado&ocasion=casual&clima=templado"]')).not.toBeNull()
  })
})
