import { useEffect, type MouseEvent } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AmbienteEmpty } from '../apps/ambiente/Empty'
import { ArmarioApp } from '../apps/armario/ArmarioApp'
import { EnfoqueApp } from '../apps/enfoque/EnfoqueApp'
import { useVigilarBloque } from '../apps/enfoque/hooks'
import { PrestamosEmpty } from '../apps/prestamos/Empty'
import { RadarEmpty } from '../apps/radar/Empty'
import { DESTINATIONS } from './apps'
import { Home } from './Home'
import { Navigation } from './Navigation'
import { Settings } from './Settings'
import styles from './AppShell.module.css'

function focusMain(event: MouseEvent<HTMLAnchorElement>) {
  // Con HashRouter, dejar que el enlace actúe cambiaría de pantalla.
  event.preventDefault()
  document.getElementById('main-content')?.focus()
}

export function AppShell() {
  const { pathname } = useLocation()
  useVigilarBloque()

  useEffect(() => {
    const current = DESTINATIONS.find((item) => pathname === item.path || pathname.startsWith(`${item.path}/`))
    document.title = current ? `${current.label} | Suite personal` : 'Suite personal'
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className={styles.app}>
      <a className={styles.skipLink} href="#main-content" onClick={focusMain}>Saltar al contenido</a>
      <header className={styles.bar}>
        <Link to="/" className={styles.brand} aria-label="Suite, ir a inicio">
          <span className={styles.mark} aria-hidden="true">
            {DESTINATIONS.slice(0, 5).map(({ path, color }) => <span key={path} style={{ background: `var(${color})` }} />)}
          </span>
          suite
        </Link>
        <time className={styles.date}>{new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}</time>
      </header>
      <main id="main-content" key={pathname} className={styles.main} tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/armario/*" element={<ArmarioApp />} />
          <Route path="/enfoque/*" element={<EnfoqueApp />} />
          <Route path="/prestamos" element={<PrestamosEmpty />} />
          <Route path="/radar" element={<RadarEmpty />} />
          <Route path="/ambiente" element={<AmbienteEmpty />} />
          <Route path="/ajustes" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Navigation />
    </div>
  )
}
