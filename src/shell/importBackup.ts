import { replaceFromBackup, type BackupCounts, type ValidatedBackup } from '../core/backup'
import { THEMES, type ThemeName } from '../core/theme/themes'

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
