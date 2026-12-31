import { useState, type FormEvent } from 'react'
import { hourKey, localDayKey, localTime } from '../../core/dates'
import { BottomSheet } from '../../core/ui/BottomSheet'
import { Button } from '../../core/ui/Button'
import { borrarSesion, guardarSesion } from './store'
import { MINUTO, textoDuracion } from './time'
import type { Proyecto, Sesion } from './types'
import styles from './Formulario.module.css'

type Props = { sesion?: Sesion; proyectos: Proyecto[]; onClose: () => void }

export function SesionSheet({ sesion, proyectos, onClose }: Props) {
  const [abierta] = useState(() => Date.now())
  const inicial = { inicio: sesion?.inicio ?? abierta - 30 * MINUTO, fin: sesion?.fin ?? abierta }
  const [proyectoId, setProyectoId] = useState(sesion?.proyectoId ?? '')
  const [dia, setDia] = useState(localDayKey(new Date(inicial.inicio)))
  const [desde, setDesde] = useState(hourKey(inicial.inicio))
  const [hasta, setHasta] = useState(hourKey(inicial.fin))
  const [nota, setNota] = useState(sesion?.nota ?? '')
  const [borrar, setBorrar] = useState(false)
  const [error, setError] = useState('')

  const completo = Boolean(dia && desde && hasta)
  // Sin tocar las horas se conservan los segundos originales.
  const igual = sesion && dia === localDayKey(new Date(sesion.inicio)) && desde === hourKey(sesion.inicio) && hasta === hourKey(sesion.fin)
  const inicio = igual ? sesion.inicio : completo ? localTime(dia, desde) : 0
  const cruza = completo && hasta < desde
  const fin = igual ? sesion.fin : completo ? localTime(dia, hasta, cruza ? 1 : 0) : 0
  const pausa = sesion && fin - inicio - sesion.pausado >= MINUTO ? sesion.pausado : 0
  const duracion = fin - inicio - pausa

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!completo) return setError('Completa el día y las dos horas.')
    if (duracion < MINUTO) return setError('La sesión debe durar al menos un minuto.')
    if (fin > Date.now() + MINUTO) return setError('La sesión no puede terminar en el futuro.')
    try {
      await guardarSesion({ proyectoId: proyectoId || null, inicio, fin, nota }, sesion?.id)
      onClose()
    } catch {
      setError('No pude guardar la sesión. Inténtalo de nuevo.')
    }
  }

  async function remove() {
    if (!sesion) return
    if (!borrar) return setBorrar(true)
    try {
      await borrarSesion(sesion.id)
      onClose()
    } catch {
      setError('No pude borrar la sesión. Inténtalo de nuevo.')
    }
  }

  return (
    <BottomSheet open title={sesion ? (sesion.tipo === 'descanso' ? 'Editar descanso' : 'Editar sesión') : 'Registrar un rato'} onClose={onClose}>
      <form className={styles.form} onSubmit={(event) => void save(event)} noValidate>
        <label className={styles.field}>Proyecto
          <select value={proyectoId} onChange={(event) => setProyectoId(event.target.value)}>
            <option value="">Sin proyecto</option>
            {proyectos.filter((proyecto) => !proyecto.archivado || proyecto.id === proyectoId).map((proyecto) => <option key={proyecto.id} value={proyecto.id}>{proyecto.nombre}</option>)}
          </select>
        </label>
        <label className={styles.field}>Día
          <input type="date" value={dia} max={localDayKey(new Date(abierta))} onChange={(event) => setDia(event.target.value)} />
        </label>
        <div className={styles.pair}>
          <label className={styles.field}>Desde<input type="time" value={desde} onChange={(event) => setDesde(event.target.value)} /></label>
          <label className={styles.field}>Hasta<input type="time" value={hasta} onChange={(event) => setHasta(event.target.value)} /></label>
        </div>
        {completo && duracion >= MINUTO && (
          <p className={styles.hint}>Dura {textoDuracion(duracion)}{pausa >= MINUTO && `, sin contar ${textoDuracion(pausa)} en pausa`}{cruza && '. Termina al día siguiente'}.</p>
        )}
        <label className={styles.field}><span>Nota <small>(opcional)</small></span>
          <textarea rows={2} maxLength={300} value={nota} onChange={(event) => setNota(event.target.value)} />
        </label>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div className={styles.actions}>
          {sesion && <Button variant="quiet" onClick={() => void remove()}>{borrar ? 'Sí, eliminar' : 'Eliminar'}</Button>}
          <Button type="submit">Guardar</Button>
        </div>
      </form>
    </BottomSheet>
  )
}
