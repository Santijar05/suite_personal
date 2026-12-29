import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../db'
import { ThemeProvider, useTheme } from './ThemeProvider'

function ThemeButton() {
  const { setTheme } = useTheme()
  return <button onClick={() => setTheme('papel')}>Papel</button>
}

describe('ThemeProvider', () => {
  beforeEach(async () => {
    ;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    window.matchMedia = (() => ({
      matches: false,
      media: '(prefers-color-scheme: dark)',
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia
    await db.delete()
    await db.open()
  })

  it('actualiza solo el tema y conserva los demás campos de ajustes', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation((message, ...args) => {
      if (!String(message).includes('not wrapped in act')) console.warn(message, ...args)
    })
    await db.ajustes.put({
      id: 'ajustes',
      tema: 'claro',
      ultimaFechaRespaldo: 123,
      preferencias: { densidad: 'compacta' },
      actualizadoEn: 1,
    })
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)

    await act(async () => root.render(<ThemeProvider><ThemeButton /></ThemeProvider>))
    await act(async () => new Promise((resolve) => setTimeout(resolve, 250)))
    act(() => container.querySelector('button')?.click())

    await expect.poll(async () => db.ajustes.get('ajustes')).toMatchObject({
      id: 'ajustes',
      tema: 'papel',
      ultimaFechaRespaldo: 123,
      preferencias: { densidad: 'compacta' },
    })
    root.unmount()
    container.remove()
    consoleError.mockRestore()
  })
})
