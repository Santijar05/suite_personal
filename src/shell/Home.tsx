import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { getBackupReminder, type BackupReminder } from '../core/backup'
import { Anillo, Balanza, Chaqueta, Ondas, Orbitas, Pantalon, Zapato } from '../core/ui/illustrations'
import styles from './Home.module.css'

function greeting(hour: number) {
  if (hour >= 5 && hour < 12) return 'Buenos días'
  if (hour >= 12 && hour < 19) return 'Buenas tardes'
  return 'Buenas noches'
}

type TileProps = { app: string; name: string; invitation: string; children: ReactNode }

function Tile({ app, name, invitation, children }: TileProps) {
  return (
    <Link to={`/${app}`} className={`${styles.tile} ${styles[app]}`} style={{ '--color-app': `var(--app-${app})` } as CSSProperties}>
      {children}
      <span className={styles.text}>
        <h2 className={styles.name}>{name}</h2>
        <span className={styles.invitation}>{invitation}</span>
      </span>
    </Link>
  )
}

// La entrada escalonada se ve una vez por carga, no cada vez que se vuelve a inicio.
let entrancePlayed = false

export function Home() {
  const [entrance] = useState(!entrancePlayed)
  const [reminder, setReminder] = useState<BackupReminder>(null)

  useEffect(() => {
    entrancePlayed = true
    let active = true
    void getBackupReminder().then((value) => { if (active) setReminder(value) })
    return () => { active = false }
  }, [])

  return (
    <div className={entrance ? styles.entrance : undefined}>
      <h1 className={styles.greeting}>{greeting(new Date().getHours())}</h1>
      {reminder && (
        <p className={styles.reminder}>
          {reminder === 'never' ? 'Aún no tienes un respaldo.' : 'Tu respaldo tiene más de 14 días.'}{' '}
          <Link to="/ajustes">Guardar uno</Link>
        </p>
      )}
      <div className={styles.grid}>
        <Tile app="armario" name="Armario" invitation="Añade tu primera prenda">
          <Chaqueta className={styles.jacket} />
          <span className={styles.pieces}>
            <span><Pantalon /></span>
            <span><Zapato /></span>
          </span>
        </Tile>
        <Tile app="enfoque" name="Enfoque" invitation="Empieza una sesión"><Anillo className={styles.ring} /></Tile>
        <Tile app="prestamos" name="Préstamos" invitation="Anota el primero"><Balanza className={styles.scale} /></Tile>
        <Tile app="radar" name="Radar" invitation="Suma a alguien"><Orbitas className={styles.orbits} /></Tile>
        <Tile app="ambiente" name="Ambiente" invitation="Crea tu primera mezcla"><Ondas className={styles.waves} /></Tile>
      </div>
    </div>
  )
}
