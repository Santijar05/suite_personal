import { useState } from 'react'
import { formatShortDay, hourKey, localDayKey, localTime } from '../../core/dates'
import { Button } from '../../core/ui/Button'
import { IconoFlecha } from '../../core/ui/icons'
import { useLive } from '../../core/useLive'
import { colorEnGrafica, nombreDe } from './color'
import { SesionSheet } from './SesionSheet'
import { listProyectos, listSesiones } from './store'
import { duracionSesion, horasYMinutos, MINUTO, resumenSemana, textoDuracion, totalesPorProyecto } from './time'
import type { Sesion } from './types'
import styles from './HistorialPage.module.css'

const LETRAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const cargar = async () => ({ proyectos: await listProyectos(), sesiones: await listSesiones() })

export function HistorialPage() {
  const data = useLive<Awaited<ReturnType<typeof cargar>> | null>(cargar, null)
  const [hoy] = useState(() => localDayKey())
  const [semana, setSemana] = useState(0)
  const [abierta, setAbierta] = useState<Sesion | 'nueva' | null>(null)
  if (!data) return <h1 className={styles.title}>Historial</h1>

  const { sesiones } = data
  const proyectos = new Map<string | null, (typeof data.proyectos)[number]>(data.proyectos.map((proyecto) => [proyecto.id, proyecto]))
  const dias = resumenSemana(sesiones, localTime(hoy, '12:00', semana * 7))
  const total = dias.reduce((sum, dia) => sum + dia.total, 0)
  const mayor = Math.max(...dias.map((dia) => dia.total), 60 * MINUTO)
  const totales = [...totalesPorProyecto(dias)].sort((a, b) => b[1] - a[1])
  const orden = totales.map(([id]) => id)

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Historial</h1>
        <Button variant="quiet" className={styles.add} onClick={() => setAbierta('nueva')}>Registrar un rato</Button>
      </header>

      <section className={styles.week} aria-label="Resumen de la semana">
        <div className={styles.weekHeader}>
          <button type="button" className={styles.previous} aria-label="Semana anterior" onClick={() => setSemana(semana - 1)}><IconoFlecha /></button>
          <p aria-live="polite">{semana === 0 ? 'Esta semana' : semana === -1 ? 'Semana pasada' : `${formatShortDay(dias[0].dia)} a ${formatShortDay(dias[6].dia)}`}</p>
          <button type="button" aria-label="Semana siguiente" disabled={semana === 0} onClick={() => setSemana(semana + 1)}><IconoFlecha /></button>
        </div>
        <p className={styles.total}>{textoDuracion(total)}</p>
        <ol className={styles.chart} role="list">
          {dias.map((dia, index) => (
            <li key={dia.dia} data-hoy={dia.dia === hoy} aria-label={`${formatShortDay(dia.dia)}: ${textoDuracion(dia.total)}`}>
              <small>{dia.total >= MINUTO ? horasYMinutos(dia.total) : ''}</small>
              <span className={styles.bar} style={{ blockSize: `${(dia.total / mayor) * 100}%` }}>
                {orden.filter((id) => dia.porProyecto.has(id)).map((id) => <i key={id ?? 'sin'} style={{ flexGrow: dia.porProyecto.get(id), background: colorEnGrafica(proyectos.get(id)) }} />)}
              </span>
              <b>{LETRAS[index]}</b>
            </li>
          ))}
        </ol>
        {totales.length > 0 && (
          <ul className={styles.legend} role="list">
            {totales.map(([id, value]) => <li key={id ?? 'sin'}><i style={{ background: colorEnGrafica(proyectos.get(id)) }} /><span>{nombreDe(proyectos.get(id))}</span><strong>{textoDuracion(value)}</strong></li>)}
          </ul>
        )}
      </section>

      {dias.some((dia) => dia.sesiones.length > 0) ? [...dias].reverse().filter((dia) => dia.sesiones.length > 0).map((dia) => (
        <section key={dia.dia} className={styles.day}>
          <h2>{dia.dia === hoy ? 'Hoy' : formatShortDay(dia.dia)}<span>{textoDuracion(dia.total)}</span></h2>
          <ul role="list">
            {dia.sesiones.map((sesion) => (
              <li key={sesion.id}>
                <button type="button" onClick={() => setAbierta(sesion)}>
                  <i className={sesion.tipo === 'descanso' ? styles.rest : undefined} style={sesion.tipo === 'descanso' ? undefined : { background: colorEnGrafica(proyectos.get(sesion.proyectoId)) }} />
                  <span>{sesion.tipo === 'descanso' ? 'Descanso' : nombreDe(proyectos.get(sesion.proyectoId))}<small>{hourKey(sesion.inicio)} a {hourKey(sesion.fin)}{sesion.nota && `. ${sesion.nota}`}</small></span>
                  <strong>{textoDuracion(duracionSesion(sesion))}</strong>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )) : <p className={styles.nothing}>No hay sesiones en esta semana. Inicia el temporizador o registra un rato que se te olvidó.</p>}

      {abierta && <SesionSheet sesion={abierta === 'nueva' ? undefined : abierta} proyectos={data.proyectos} onClose={() => setAbierta(null)} />}
    </div>
  )
}
