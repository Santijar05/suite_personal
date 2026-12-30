import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { exportBackupFile, getBackupCounts, getBackupFilename, parseBackup, replaceFromBackup, type BackupCounts, type ValidatedBackup } from '../core/backup'
import { db } from '../core/db'
import { Button } from '../core/ui/Button'
import { Dialog } from '../core/ui/Dialog'
import { ContentCard } from '../core/ui/ContentCard'
import { getSystemTheme, useTheme } from '../core/theme/ThemeProvider'
import { THEMES, THEME_LABELS, type ThemeName } from '../core/theme/themes'
import styles from './shell.module.css'

export type ImportResult = { ok: true; theme: ThemeName | null } | { ok: false; message: string }

export async function importBackup(
  backup: ValidatedBackup,
  replace: (backup: ValidatedBackup) => Promise<BackupCounts> = replaceFromBackup,
): Promise<ImportResult> {
  try {
    await replace(backup)
    const restoredTheme = backup.tables.ajustes[0]?.tema
    return {
      ok: true,
      theme: typeof restoredTheme === 'string' && THEMES.includes(restoredTheme as ThemeName) ? restoredTheme as ThemeName : null,
    }
  } catch {
    return { ok: false, message: 'No se pudo importar el respaldo; los datos anteriores siguen intactos.' }
  }
}

function download(blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = getBackupFilename()
  link.click()
  URL.revokeObjectURL(url)
}

export function Settings() {
  const { theme, setTheme, applyTheme } = useTheme()
  const inputRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<ValidatedBackup | null>(null)
  const [error, setError] = useState('')
  const [lastBackupDate, setLastBackupDate] = useState<string | null>(null)

  useEffect(() => {
    void db.ajustes.get('ajustes').then((settings) => {
      if (settings?.ultimaFechaRespaldo) {
        setLastBackupDate(new Date(settings.ultimaFechaRespaldo).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))
      }
    })
  }, [])

  async function onExport() {
    download(await exportBackupFile())
    void db.ajustes.get('ajustes').then((settings) => {
      if (settings) setLastBackupDate(new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))
    })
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
    const result = await importBackup(pending)
    if (result.ok) {
      applyTheme(result.theme ?? getSystemTheme())
      setPending(null)
      setError('')
    } else {
      setPending(null)
      setError(result.message)
    }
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

      <ContentCard className={styles.themeCard}>
        <fieldset className={styles.themeFieldset} aria-labelledby="theme-legend">
          <legend id="theme-legend" className={styles.themeLegend}>Tema visual</legend>
          <div className={styles.themeOptions} role="radiogroup" aria-label="Tema visual">
            {THEMES.map((name) => (
              <label key={name} className={`${styles.themeOption} ${theme === name ? styles.themeOptionActive : ''}`}>
                <input
                  type="radio"
                  name="theme"
                  value={name}
                  checked={theme === name}
                  onChange={() => setTheme(name as ThemeName)}
                  className={styles.themeInput}
                  aria-label={THEME_LABELS[name]}
                />
                <div className={styles.themePreview} data-tema={name}>
                  <div className={styles.previewColors}>
                    <span className={styles.previewBg} style={{ backgroundColor: 'var(--bg)' }} />
                    <span className={styles.previewAccent} style={{ backgroundColor: 'var(--accion)' }} />
                    <span className={styles.previewText} style={{ color: 'var(--texto)' }}>Aa</span>
                  </div>
                  <span className={styles.previewLabel}>{THEME_LABELS[name]}</span>
                </div>
              </label>
            ))}
          </div>
        </fieldset>
      </ContentCard>

      <ContentCard className={styles.backupCard}>
        <h2 className={styles.backupTitle}>Respaldo local</h2>
        <p className={styles.backupDescription}>Guarda fotos y datos en un archivo para poder recuperarlos en otro navegador.</p>

        {lastBackupDate && (
          <time className={styles.lastBackupDate} dateTime={new Date().toISOString().split('T')[0]}>
            Último respaldo: {lastBackupDate}
          </time>
        )}

        <div className={styles.backupActions}>
          <Button onClick={() => void onExport()}>Exportar respaldo</Button>
          <Button variant="quiet" onClick={() => inputRef.current?.click()}>Importar respaldo</Button>
          <input ref={inputRef} className={styles.fileInput} type="file" accept="application/json,.json" onChange={(event) => void onFileChange(event)} aria-label="Seleccionar archivo de respaldo" />
        </div>
        {error && <p role="alert" className={styles.error}>{error}</p>}
      </ContentCard>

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