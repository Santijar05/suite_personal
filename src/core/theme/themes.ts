export const THEMES = ['claro', 'oscuro', 'papel', 'retro'] as const

export type ThemeName = (typeof THEMES)[number]

export const THEME_LABELS: Record<ThemeName, string> = {
  claro: 'Claro',
  oscuro: 'Oscuro',
  papel: 'Papel',
  retro: 'Retro',
}
