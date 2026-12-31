import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../core/ui/Button'
import { Pill } from '../../core/ui/Pill'
import { SegmentedControl } from '../../core/ui/SegmentedControl'
import { useLive } from '../../core/useLive'
import { conColor, nombreDe } from './color'
import { useActiva, useAhora } from './hooks'
import { PantallaCompleta } from './PantallaCompleta'
import { ProyectoSheet } from './ProyectoSheet'
import { Reloj } from './Reloj'
import { prepararSonido } from './sound'
import { getAjustesEnfoque, guardarPreferencias, iniciar, listProyectos, listSesiones, pausar, reanudar, terminar } from './store'
import { DESCANSO_MS, duracionBloque, ENFOQUE_MS, enPausa, MINUTO, reloj, resumenSemana, textoDuracion, transcurrido } from './time'
import type { Modo, Tipo } from './types'
import { localDayKey } from '../../core/dates'
import styles from './TemporizadorPage.module.css'

const HORA = 60 * MINUTO
/** Pasado este rato, el aviso de bloque terminado ya no viene al caso. */
const VIGENCIA_AVISO = 30 * MINUTO

const cargar = async () => ({ proyectos: await listProyectos(), sesiones: await listSesiones(), ajustes: await getAjustesEnfoque() })

export function TemporizadorPage() {
  const activa = useActiva()
  const data = useLive<Awaited<ReturnType<typeof cargar>> | null>(cargar, null)
  const corriendo = Boolean(activa && !enPausa(activa))
  const ahora = useAhora(corriendo)
  const [creando, setCreando] = useState(false)
  const [completa, setCompleta] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const working = useRef(false)
  const cerrarCompleta = useCallback(() => setCompleta(false), [])

  useEffect(() => { if (activa === null) setCompleta(false) }, [activa])

  if (activa === undefined || !data) return <h1 className="visually-hidden">Enfoque</h1>

  const { proyectos, sesiones, ajustes } = data
  const disponibles = proyectos.filter((proyecto) => !proyecto.archivado)
  const elegidoId = activa ? activa.proyectoId : disponibles.some((proyecto) => proyecto.id === ajustes.proyectoId) ? ajustes.proyectoId : null
  const elegido = proyectos.find((proyecto) => proyecto.id === elegidoId)
  const hoy = localDayKey(new Date(ahora))
  const totalHoy = resumenSemana(sesiones, ahora).find((dia) => dia.dia === hoy)?.total ?? 0
  const aviso = !activa && ajustes.bloqueTerminado && ahora - ajustes.bloqueTerminado.fin < VIGENCIA_AVISO ? ajustes.bloqueTerminado : null

  async function run(action: () => Promise<unknown>) {
    if (working.current) return
    working.current = true
    setMensaje('')
    try {
      await action()
    } catch {
      setMensaje('No pude guardar el cambio. Inténtalo de nuevo.')
    } finally {
      working.current = false
    }
  }

  function empezar(tipo: Tipo = 'enfoque') {
    prepararSonido()
    void run(() => iniciar({ proyectoId: elegidoId, modo: ajustes.modo, tipo }))
  }

  function acabar() {
    void run(async () => {
      if (!await terminar()) setMensaje('Fue menos de un minuto, así que no se guardó.')
    })
  }

  const bloque = activa ? duracionBloque(activa) : ajustes.modo === 'pomodoro' ? ENFOQUE_MS : null
  const pasado = activa ? transcurrido(activa, Math.max(ahora, activa.inicio)) : 0
  const lectura = bloque === null ? reloj(pasado) : reloj(Math.ceil((bloque - pasado) / 1000) * 1000)
  const parte = bloque === null ? (pasado % HORA) / HORA : 1 - pasado / bloque
  const detalle = !activa ? nombreDe(elegido) : enPausa(activa) ? 'En pausa' : activa.tipo === 'descanso' ? 'Descanso' : nombreDe(elegido)
  const caratula = <Reloj tiempo={lectura} parte={parte} detalle={detalle} quieto={!corriendo} />

  return (
    <div className={styles.page} data-libre={!activa} style={conColor(elegido)}>
      <div className={styles.tint} data-activo={corriendo} aria-hidden="true" />
      <h1 className="visually-hidden">Enfoque</h1>

      {!activa && (
        <SegmentedControl<Modo>
          label="Modo"
          value={ajustes.modo}
          onChange={(modo) => void run(() => guardarPreferencias({ modo }))}
          options={[{ value: 'pomodoro', label: 'Pomodoro' }, { value: 'libre', label: 'Libre' }]}
        />
      )}

      {caratula}

      {aviso && <p className={styles.notice} role="status">{aviso.tipo === 'enfoque' ? `Terminaste un bloque de 25 minutos. Sigue un descanso de ${DESCANSO_MS / MINUTO}.` : 'Se acabó el descanso.'}</p>}
      {mensaje && <p className={styles.notice} role="status">{mensaje}</p>}

      {activa ? (
        <div className={styles.actions}>
          <Button variant="quiet" onClick={() => void run(() => (corriendo ? pausar() : reanudar()))}>{corriendo ? 'Pausar' : 'Seguir'}</Button>
          <Button onClick={acabar}>Terminar</Button>
          <Button variant="quiet" className={styles.full} onClick={() => setCompleta(true)}>Pantalla completa</Button>
        </div>
      ) : (
        <>
          <div className={styles.actions}>
            {aviso?.tipo === 'enfoque' && <Button variant="quiet" onClick={() => empezar('descanso')}>Descansar</Button>}
            <Button className={aviso?.tipo === 'enfoque' ? undefined : styles.full} onClick={() => empezar()}>{aviso ? 'Otro bloque' : 'Iniciar'}</Button>
          </div>
          <div className={styles.projects} role="group" aria-label="Proyecto">
            {disponibles.length > 0 && <Pill active={elegidoId === null} onClick={() => void run(() => guardarPreferencias({ proyectoId: null }))}>Sin proyecto</Pill>}
            {disponibles.map((proyecto) => (
              <Pill key={proyecto.id} active={proyecto.id === elegidoId} className={styles.project} style={conColor(proyecto)} onClick={() => void run(() => guardarPreferencias({ proyectoId: proyecto.id }))}>
                <i aria-hidden="true" />{proyecto.nombre}
              </Pill>
            ))}
            <Pill onClick={() => setCreando(true)}>Nuevo proyecto</Pill>
          </div>
        </>
      )}

      <p className={styles.today}>
        <span>{totalHoy >= MINUTO ? <>Hoy llevas <strong>{textoDuracion(totalHoy)}</strong></> : 'Hoy todavía no hay tiempo registrado.'}</span>
        <Link to="/enfoque/historial">Ver la semana</Link>
      </p>

      {creando && <ProyectoSheet onClose={() => setCreando(false)} onSaved={(proyecto) => void guardarPreferencias({ proyectoId: proyecto.id })} />}
      {activa && completa && <PantallaCompleta onClose={cerrarCompleta} style={conColor(elegido)}>{caratula}</PantallaCompleta>}
    </div>
  )
}
