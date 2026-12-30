import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { exportBackupFile, getBackupCounts, getBackupFilename, parseBackup, type ValidatedBackup } from '../core/backup'
import { db } from '../core/db'
import { getSystemTheme, useTheme } from '../core/theme/ThemeProvider'
import { THEMES, THEME_LABELS } from '../core/theme/themes'
import { Button } from '../core/ui/Button'
import { ContentCard } from '../core/ui/ContentCard'
import { Dialog } from '../core/ui/Dialog'
import { importBackup } from './importBackup'
import styles from './Settings.module.css'

const TABLE_LABELS: Record<string, string> = {
  ajustes: 'Ajustes', personas: 'Personas', prendas: 'Prendas', outfits: 'Outfits', proyectos: 'Proyectos',
  sesiones: 'Sesiones', sesionActiva: 'Sesión activa', prestamos: 'Préstamos', amigos: 'Amigos',
  contactos: 'Contactos', mezclas: 'Mezclas',
}

function download(blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = getBackupFilename()
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const formatDate = (time: number) => new Date(time).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })

export function Settings() {
  const { theme, setTheme, applyTheme } = useTheme()
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<ValidatedBackup | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [lastBackup, setLastBackup] = useState<number | null>(null)

  async function refreshLastBackup() {
    setLastBackup((await db.ajustes.get('ajustes'))?.ultimaFechaRespaldo ?? null)
  }

  useEffect(() => {
    void db.ajustes.get('ajustes').then((settings) => setLastBackup(settings?.ultimaFechaRespaldo ?? null))
  }, [])

  async function onExport() {
    setError('')
    setNotice('')
    try {
      download(await exportBackupFile())
      await refreshLastBackup()
      setNotice('Respaldo descargado.')
    } catch {
      setError('No se pudo crear el respaldo. Inténtalo de nuevo.')
    }
  }

  async function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    setError('')
    setNotice('')
    try {
      setPending(await parseBackup(file))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo leer el respaldo.')
    } finally {
      input.value = ''
    }
  }

  async function confirmImport() {
    if (!pending) return
    const result = await importBackup(pending)
    setPending(null)
    if (result.ok) {
      applyTheme(result.theme ?? getSystemTheme())
      await refreshLastBackup()
      setNotice('Datos restaurados.')
    } else {
      setError(result.message)
    }
  }

  const counts = pending ? getBackupCounts(pending) : null

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Ajustes</h1>

      <fieldset className={styles.themes}>
        <legend className={styles.heading}>Tema</legend>
        {THEMES.map((name) => (
          <label key={name} className={styles.option}>
            <input type="radio" name="tema" value={name} checked={theme === name} onChange={() => setTheme(name)} className="visually-hidden" />
            <span className={styles.preview} data-tema={name} aria-hidden="true">
              <span className={styles.previewTitle}>Aa</span>
              <span className={styles.previewCard}>
                <span className={styles.previewLine} />
                <span className={styles.previewAction} />
              </span>
            </span>
            <span className={styles.name}>{THEME_LABELS[name]}</span>
          </label>
        ))}
      </fieldset>

      <ContentCard aria-labelledby="backup-title" className={styles.backup}>
        <div className={styles.block}>
          <h2 id="backup-title" className={styles.heading}>Respaldo</h2>
          <p className={styles.soft}>
            {lastBackup ? <>El último es del <time dateTime={new Date(lastBackup).toISOString()}>{formatDate(lastBackup)}</time>.</> : 'Aún no has guardado ninguno.'}
            {' '}Tus datos viven solo en este dispositivo.
          </p>
          <Button onClick={() => void onExport()}>Exportar respaldo</Button>
        </div>
        <div className={styles.block}>
          <h2 className={styles.heading}>Restaurar</h2>
          <p className={styles.soft}>Reemplaza todo lo que hay en la suite por el contenido de un archivo.</p>
          <Button variant="quiet" onClick={() => inputRef.current?.click()}>Elegir archivo</Button>
          <input ref={inputRef} type="file" accept="application/json,.json" hidden onChange={(event) => void onFileChange(event)} />
        </div>
      </ContentCard>
      <p role="status" className={styles.notice}>{notice}</p>
      {error && <p role="alert" className={styles.error}>{error}</p>}

      <Dialog open={Boolean(pending)} title="¿Reemplazar todos tus datos?" onClose={() => setPending(null)}>
        <p className={styles.soft}>Lo que tienes ahora se borra y queda lo que trae este archivo:</p>
        <ul className={styles.counts}>
          {counts && Object.entries(counts).map(([table, count]) => <li key={table}><span>{TABLE_LABELS[table]}</span><strong>{count}</strong></li>)}
        </ul>
        <div className={styles.dialogActions}>
          <Button variant="quiet" onClick={() => setPending(null)}>Cancelar</Button>
          <Button onClick={() => void confirmImport()}>Reemplazar</Button>
        </div>
      </Dialog>
    </div>
  )
}
