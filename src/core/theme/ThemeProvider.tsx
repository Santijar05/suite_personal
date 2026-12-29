import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { db } from '../db'
import { THEMES, type ThemeName } from './themes'

type ThemeContextValue = {
  theme: ThemeName
  setTheme: (theme: ThemeName) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function systemTheme(): ThemeName {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>(systemTheme)

  useEffect(() => {
    let active = true
    void db.ajustes.get('ajustes').then((settings) => {
      if (active && settings?.tema && THEMES.includes(settings.tema as ThemeName)) {
        setThemeState(settings.tema as ThemeName)
      }
    })

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onSystemChange = () => {
      void db.ajustes.get('ajustes').then((settings) => {
        if (active && !settings?.tema) setThemeState(systemTheme())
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
  }, [theme])

  const value = useMemo<ThemeContextValue>(() => ({
    theme,
    setTheme: (nextTheme) => {
      setThemeState(nextTheme)
      void db.ajustes.put({ id: 'ajustes', tema: nextTheme, actualizadoEn: Date.now() })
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
