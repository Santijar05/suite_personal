import { localDayKey } from '../../core/dates'
import { useLive } from '../../core/useLive'
import { nombreDe } from './color'
import { useActiva, useAhora } from './hooks'
import { listProyectos, listSesiones } from './store'
import { duracionBloque, enPausa, MINUTO, reloj, resumenSemana, textoDuracion, transcurrido } from './time'

const cargar = async () => ({ proyectos: await listProyectos(), sesiones: await listSesiones() })

/** Frase para la tarjeta de inicio: lo que corre ahora o lo que va del día. */
export function useFraseEnfoque(): string {
  const activa = useActiva()
  const data = useLive<Awaited<ReturnType<typeof cargar>> | null>(cargar, null)
  const ahora = useAhora(Boolean(activa && !enPausa(activa)))
  if (activa) {
    const pasado = transcurrido(activa, Math.max(ahora, activa.inicio))
    const bloque = duracionBloque(activa)
    const tiempo = bloque === null ? reloj(pasado) : reloj(Math.ceil((bloque - pasado) / 1000) * 1000)
    const nombre = activa.tipo === 'descanso' ? 'Descanso' : nombreDe(data?.proyectos.find((proyecto) => proyecto.id === activa.proyectoId))
    return `${nombre}: ${tiempo}${enPausa(activa) ? ', en pausa' : ''}`
  }
  const hoy = localDayKey(new Date(ahora))
  const total = data ? resumenSemana(data.sesiones, ahora).find((dia) => dia.dia === hoy)?.total ?? 0 : 0
  return total >= MINUTO ? `Hoy llevas ${textoDuracion(total)}` : 'Empieza una sesión'
}
