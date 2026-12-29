import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { db } from '../core/db'
import { Button } from '../core/ui/Button'
import { Card } from '../core/ui/Card'
import styles from './shell.module.css'

const apps = [
  { name: 'Armario', path: '/armario', data: 'Tu outfit de hoy espera aquí.' },
  { name: 'Enfoque', path: '/enfoque', data: 'Empieza una sesión cuando estés listo.' },
  { name: 'Préstamos', path: '/prestamos', data: 'Tus cuentas, en un solo lugar.' },
  { name: 'Radar', path: '/radar', data: 'Tus amistades no se enfrían por accidente.' },
  { name: 'Ambiente', path: '/ambiente', data: 'Tu próxima mezcla sonora.' },
]

export function Home() {
  const [backupDue, setBackupDue] = useState(false)

  useEffect(() => {
    void db.ajustes.get('ajustes').then((settings) => {
      setBackupDue(!settings?.ultimaFechaRespaldo || Date.now() - settings.ultimaFechaRespaldo > 14 * 24 * 60 * 60 * 1000)
    })
  }, [])

  return (
    <>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>suite personal</p>
          <h1 className={styles.title}>Tu día, en calma.</h1>
        </div>
      </header>
      <p className={styles.intro}>Cinco pequeñas herramientas para quitar fricción a lo cotidiano. Todo queda en este dispositivo.</p>
      {backupDue && (
        <aside className={styles.warning} aria-label="Recordatorio de respaldo">
          <p>Hace más de 14 días que no guardas un respaldo.</p>
          <Link to="/ajustes">Guardar ahora</Link>
        </aside>
      )}
      <section aria-labelledby="apps-heading">
        <h2 id="apps-heading" className="visually-hidden">Tus apps</h2>
        <div className={styles.appGrid}>
          {apps.map((app) => (
            <Card key={app.path} className={styles.appCard}>
              <Link to={app.path} className={styles.appCard}>
                <div>
                  <h2>{app.name}</h2>
                  <p>{app.data}</p>
                </div>
                <span>Entrar</span>
              </Link>
            </Card>
          ))}
        </div>
      </section>
      <Button variant="quiet" disabled aria-label="Acción principal pendiente">Próximamente: tu primera acción</Button>
    </>
  )
}
