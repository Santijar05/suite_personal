export function localDayKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatLocalDay(dayKey: string, locale = 'es-CO'): string {
  const [year, month, day] = dayKey.split('-').map(Number)
  return new Date(year, month - 1, day, 12).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** Como formatLocalDay, pero sin el año cuando es el actual. */
export function formatShortDay(dayKey: string, now = new Date()): string {
  const long = formatLocalDay(dayKey)
  return long.replace(` de ${now.getFullYear()}`, '')
}

/** Días de calendario entre dos momentos, en hora local. */
export function daysBetween(from: number, to: number): number {
  const dayNumber = (time: number) => {
    const date = new Date(time)
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
  }
  return dayNumber(to) - dayNumber(from)
}

/** Semanas de lunes a domingo; null son los huecos antes y después del mes. */
export function monthWeeks(year: number, month: number): (string | null)[][] {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7
  const total = new Date(year, month + 1, 0).getDate()
  const cells: (string | null)[] = Array.from({ length: lead }, () => null)
  for (let day = 1; day <= total; day += 1) cells.push(localDayKey(new Date(year, month, day)))
  while (cells.length % 7) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7))
}

/** Los siete días, de lunes a domingo, de la semana que contiene ese momento. */
export function weekDays(time: number): string[] {
  const date = new Date(time)
  const monday = date.getDate() - ((date.getDay() + 6) % 7)
  return Array.from({ length: 7 }, (_, index) => localDayKey(new Date(date.getFullYear(), date.getMonth(), monday + index)))
}

/** Junta un día (AAAA-MM-DD) y una hora (HH:MM) en hora local. */
export function localTime(dayKey: string, hour: string, addDays = 0): number {
  const [year, month, day] = dayKey.split('-').map(Number)
  const [hours, minutes] = hour.split(':').map(Number)
  return new Date(year, month - 1, day + addDays, hours, minutes).getTime()
}

export function hourKey(time: number): string {
  const date = new Date(time)
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}
