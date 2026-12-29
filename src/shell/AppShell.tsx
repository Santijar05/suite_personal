import { type MouseEvent } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Home } from './Home'
import { Settings } from './Settings'
import styles from './shell.module.css'
import { ArmarioEmpty } from '../apps/armario/Empty'
import { EnfoqueEmpty } from '../apps/enfoque/Empty'
import { PrestamosEmpty } from '../apps/prestamos/Empty'
import { RadarEmpty } from '../apps/radar/Empty'
import { AmbienteEmpty } from '../apps/ambiente/Empty'

const navigation = [
  { label: 'Armario', path: '/armario' },
  { label: 'Enfoque', path: '/enfoque' },
  { label: 'Préstamos', path: '/prestamos' },
  { label: 'Radar', path: '/radar' },
  { label: 'Ambiente', path: '/ambiente' },
  { label: 'Ajustes', path: '/ajustes' },
]

function PageTitle() {
  const location = useLocation()
  const current = navigation.find((item) => item.path === location.pathname)
  document.title = current ? `${current.label} | Suite personal` : 'Suite personal'
  return null
}

export function AppShell() {
  function focusMain(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault()
    document.getElementById('main-content')?.focus()
  }

  return (
    <div className={styles.app}>
      <a className={styles.skipLink} href="#main-content" onClick={focusMain}>Saltar al contenido</a>
      <PageTitle />
      <main id="main-content" className={styles.main} tabIndex={-1}>
        <NavLink className={styles.homeLink} to="/">Inicio</NavLink>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/armario" element={<ArmarioEmpty />} />
          <Route path="/enfoque" element={<EnfoqueEmpty />} />
          <Route path="/prestamos" element={<PrestamosEmpty />} />
          <Route path="/radar" element={<RadarEmpty />} />
          <Route path="/ambiente" element={<AmbienteEmpty />} />
          <Route path="/ajustes" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <nav className={styles.nav} aria-label="Navegación principal">
        <ul className={styles.navList}>
          {navigation.map((item) => (
            <li key={item.path}>
              <NavLink to={item.path} end={item.path === '/'} className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`}>
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
