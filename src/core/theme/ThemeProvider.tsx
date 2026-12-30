import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { db } from '../db'
import { THEMES, type ThemeName } from './themes'

type ThemeContextValue = {
  theme: ThemeName
  setTheme: (theme: ThemeName) => void
  applyTheme: (theme: ThemeName) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

// Shared by the provider and import flow to restore the system fallback without persisting it.
// eslint-disable-next-line react-refresh/only-export-components
export function getSystemTheme(): ThemeName {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>(getSystemTheme)

  useEffect(() => {
    let active = true
    void db.ajustes.get('ajustes').then((settings) => {
      if (active && settings?.tema && THEMES.includes(settings.tema as ThemeName)) {
        setThemeState((current) => current === settings.tema ? current : settings.tema as ThemeName)
      }
    })

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onSystemChange = () => {
      void db.ajustes.get('ajustes').then((settings) => {
        if (active && !settings?.tema) setThemeState((current) => {
          const next = getSystemTheme()
          return current === next ? current : next
        })
      })
    }
    media.addEventListener('change', onSystemChange)
    return () => {
      active = false
      media.removeEventListener('change', onSystemChange)
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.tema = theme
    document.documentElement.style.colorScheme = theme === 'oscuro' || theme === 'retro' ? 'dark' : 'light'
    const background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()
    if (background) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
  }, [theme])

  const value = useMemo<ThemeContextValue>(() => ({
    theme,
    applyTheme: setThemeState,
    setTheme: (nextTheme) => {
      setThemeState(nextTheme)
      db.transaction('rw', db.ajustes, async () => {
        const settings = await db.ajustes.get('ajustes')
        const now = Date.now()
        await db.ajustes.put({
          ...settings,
          id: 'ajustes',
          tema: nextTheme,
          actualizadoEn: now,
          creadoEn: settings?.creadoEn ?? now,
        })
      }).catch((error) => {
        console.error('Error guardando tema:', error)
      })
    },
  }), [theme])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

// The hook shares the provider context and intentionally lives beside it.
// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme debe usarse dentro de ThemeProvider')
  return context
}
