import { useEffect, useState } from 'react'
import { useLive } from '../../core/useLive'
import { avisarFin } from './sound'
import { cerrarBloqueCumplido, getActiva } from './store'
import { finDelBloque } from './time'
import type { SesionActiva } from './types'

/** undefined mientras carga, null si no hay sesión. */
export function useActiva(): SesionActiva | null | undefined {
  return useLive<SesionActiva | null | undefined>(getActiva, undefined)
}

/** Hora actual, refrescada cuatro veces por segundo y al volver a la app. */
export function useAhora(corriendo: boolean): number {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    const update = () => setAhora(Date.now())
    update()
    document.addEventListener('visibilitychange', update)
    const timer = corriendo ? window.setInterval(update, 250) : undefined
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [corriendo])
  return ahora
}

/** Cierra los bloques cumplidos desde cualquier pantalla de la suite. */
export function useVigilarBloque(): void {
  const activa = useActiva()
  useEffect(() => {
    const fin = activa && finDelBloque(activa)
    if (!fin) return
    const check = () => {
      if (Date.now() < fin) return
      void cerrarBloqueCumplido().then((bloque) => {
        // Si la app estaba cerrada, ya es tarde para sonar.
        if (bloque && Date.now() - bloque.fin < 60_000) avisarFin()
      })
    }
    check()
    const timer = window.setInterval(check, 500)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [activa])
}
