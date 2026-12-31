import { useState, type FormEvent } from 'react'
import { BottomSheet } from '../../core/ui/BottomSheet'
import { Button } from '../../core/ui/Button'
import { guardarProyecto } from './store'
import { COLOR_LABELS, COLORES_PROYECTO, type ColorProyecto, type Proyecto } from './types'
import styles from './Formulario.module.css'

type Props = { proyecto?: Proyecto; onClose: () => void; onSaved?: (proyecto: Proyecto) => void }

export function ProyectoSheet({ proyecto, onClose, onSaved }: Props) {
  const [nombre, setNombre] = useState(proyecto?.nombre ?? '')
  const [color, setColor] = useState<ColorProyecto>(proyecto?.color ?? 'azul')
  const [meta, setMeta] = useState(proyecto?.metaSemanal ? String(proyecto.metaSemanal) : '')
  const [error, setError] = useState('')

  async function save(archivado: boolean) {
    const metaSemanal = meta.trim() ? Number(meta.replace(',', '.')) : null
    if (!nombre.trim()) return setError('Ponle un nombre al proyecto.')
    if (metaSemanal !== null && !(metaSemanal > 0 && metaSemanal <= 168)) return setError('La meta va en horas por semana, por ejemplo 6.')
    try {
      const saved = await guardarProyecto({ nombre: nombre.trim(), color, metaSemanal, archivado }, proyecto?.id)
      onSaved?.(saved)
      onClose()
    } catch {
      setError('No pude guardar el proyecto. Inténtalo de nuevo.')
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void save(proyecto?.archivado ?? false)
  }

  return (
    <BottomSheet open title={proyecto ? 'Editar proyecto' : 'Nuevo proyecto'} onClose={onClose}>
      <form className={styles.form} onSubmit={submit} noValidate>
        <label className={styles.field}>Nombre
          <input value={nombre} maxLength={60} autoComplete="off" placeholder="Ej. Tesis" onChange={(event) => setNombre(event.target.value)} />
        </label>
        <fieldset className={styles.colors}>
          <legend>Color</legend>
          {COLORES_PROYECTO.map((option) => (
            <label key={option} title={COLOR_LABELS[option]}>
              <input type="radio" name="color" className="visually-hidden" checked={color === option} onChange={() => setColor(option)} />
              <span style={{ background: `var(--proyecto-${option})` }} /><b className="visually-hidden">{COLOR_LABELS[option]}</b>
            </label>
          ))}
        </fieldset>
        <label className={styles.field}><span>Meta semanal en horas <small>(opcional)</small></span>
          <input value={meta} inputMode="decimal" placeholder="Ej. 6" onChange={(event) => setMeta(event.target.value)} />
        </label>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div className={styles.actions}>
          {proyecto && <Button variant="quiet" onClick={() => void save(!proyecto.archivado)}>{proyecto.archivado ? 'Reactivar' : 'Archivar'}</Button>}
          <Button type="submit">Guardar</Button>
        </div>
      </form>
    </BottomSheet>
  )
}
