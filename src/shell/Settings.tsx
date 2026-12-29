import { useRef, useState, type ChangeEvent } from 'react'
import { exportBackupFile, getBackupCounts, parseBackup, replaceFromBackup, type ValidatedBackup } from '../core/backup'
import { Button } from '../core/ui/Button'
import { Dialog } from '../core/ui/Dialog'
import { useTheme } from '../core/theme/ThemeProvider'
import { THEMES, THEME_LABELS, type ThemeName } from '../core/theme/themes'
import styles from './shell.module.css'

function download(blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `suite-respaldo-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
}

export function Settings() {
  const { theme, setTheme } = useTheme()
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<ValidatedBackup | null>(null)
  const [error, setError] = useState('')

  async function onExport() {
    download(await exportBackupFile())
  }

  async function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      setError('')
      setPending(await parseBackup(file))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo leer el respaldo.')
    } finally {
      event.target.value = ''
    }
  }

  async function confirmImport() {
    if (!pending) return
    await replaceFromBackup(pending)
    const restoredTheme = pending.tables.ajustes[0]?.tema
    if (typeof restoredTheme === 'string' && THEMES.includes(restoredTheme as ThemeName)) setTheme(restoredTheme as ThemeName)
    setPending(null)
  }

  const counts = pending ? getBackupCounts(pending) : null

  return (
    <section className={styles.section} aria-labelledby="settings-title">
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>ajustes</p>
          <h1 id="settings-title" className={styles.title}>Hazla tuya.</h1>
        </div>
      </header>
      <div className={styles.formRow}>
        <label htmlFor="theme">Tema visual</label>
        <select id="theme" value={theme} onChange={(event) => setTheme(event.target.value as ThemeName)}>
          {THEMES.map((name) => <option key={name} value={name}>{THEME_LABELS[name]}</option>)}
        </select>
      </div>
      <section className={styles.section} aria-labelledby="backup-title">
        <h2 id="backup-title">Respaldo local</h2>
        <p>Guarda fotos y datos en un archivo para poder recuperarlos en otro navegador.</p>
        <div className={styles.actions}>
          <Button onClick={() => void onExport()}>Exportar respaldo</Button>
          <Button variant="quiet" onClick={() => inputRef.current?.click()}>Importar respaldo</Button>
          <input ref={inputRef} className={styles.fileInput} aria-label="Seleccionar archivo de respaldo" type="file" accept="application/json,.json" onChange={(event) => void onFileChange(event)} />
        </div>
        {error && <p role="alert">{error}</p>}
      </section>
      <Dialog open={Boolean(pending)} title="Reemplazar datos" onClose={() => setPending(null)}>
        <p>Este archivo reemplazará todo lo que tienes guardado.</p>
        <ul className={styles.counts}>
          {counts && Object.entries(counts).map(([table, count]) => <li key={table}><span>{table}</span><strong>{count}</strong></li>)}
        </ul>
        <div className={styles.dialogActions}>
          <Button variant="quiet" onClick={() => setPending(null)}>Cancelar</Button>
          <Button onClick={() => void confirmImport()}>Reemplazar</Button>
        </div>
      </Dialog>
    </section>
  )
}
