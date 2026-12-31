import { useState } from 'react'
import { Button } from '../../core/ui/Button'
import { useLive } from '../../core/useLive'
import { conColor } from './color'
import { ProyectoSheet } from './ProyectoSheet'
import { listProyectos, listSesiones } from './store'
import { MINUTO, resumenSemana, textoDuracion, totalesPorProyecto } from './time'
import type { Proyecto } from './types'
import styles from './ProyectosPage.module.css'

const cargar = async () => ({ proyectos: await listProyectos(), sesiones: await listSesiones(), ahora: Date.now() })

export function ProyectosPage() {
  const data = useLive<Awaited<ReturnType<typeof cargar>> | null>(cargar, null)
  const [abierto, setAbierto] = useState<Proyecto | 'nuevo' | null>(null)
  if (!data) return <h1 className={styles.title}>Proyectos</h1>

  const totales = totalesPorProyecto(resumenSemana(data.sesiones, data.ahora))
  const activos = data.proyectos.filter((proyecto) => !proyecto.archivado)
  const archivados = data.proyectos.filter((proyecto) => proyecto.archivado)

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Proyectos</h1>
        <Button onClick={() => setAbierto('nuevo')}>Nuevo proyecto</Button>
      </header>

      {activos.length > 0 ? (
        <ul className={styles.list} role="list">
          {activos.map((proyecto) => {
            const total = totales.get(proyecto.id) ?? 0
            const meta = proyecto.metaSemanal
            return (
              <li key={proyecto.id}>
                <button type="button" style={conColor(proyecto)} onClick={() => setAbierto(proyecto)} aria-label={`Editar ${proyecto.nombre}`}>
                  <span className={styles.name}><i />{proyecto.nombre}</span>
                  <span className={styles.amount}><strong>{textoDuracion(total)}</strong> {meta ? `de ${String(meta).replace('.', ',')} h esta semana` : 'esta semana'}</span>
                  {meta && <span className={styles.progress}><i style={{ inlineSize: `${Math.min(100, (total / (meta * 60 * MINUTO)) * 100)}%` }} /></span>}
                </button>
              </li>
            )
          })}
        </ul>
      ) : <p className={styles.muted}>Crea un proyecto para repartir tu tiempo: una materia, el trabajo o algo tuyo.</p>}

      {archivados.length > 0 && (
        <details className={styles.archived}>
          <summary>Archivados ({archivados.length})</summary>
          {archivados.map((proyecto) => <button key={proyecto.id} type="button" onClick={() => setAbierto(proyecto)}>{proyecto.nombre}</button>)}
        </details>
      )}

      {abierto && <ProyectoSheet proyecto={abierto === 'nuevo' ? undefined : abierto} onClose={() => setAbierto(null)} />}
    </div>
  )
}
