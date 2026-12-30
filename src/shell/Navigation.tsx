import { NavLink, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import styles from './Navigation.module.css'
import {
  ArmarioIllustration,
  EnfoqueIllustration,
  PrestamosIllustration,
  RadarIllustration,
  AmbienteIllustration,
} from '../core/ui/Illustrations'

const navigation = [
  { label: 'Armario', path: '/armario', icon: ArmarioIllustration, colorToken: '--app-armario' },
  { label: 'Enfoque', path: '/enfoque', icon: EnfoqueIllustration, colorToken: '--app-enfoque' },
  { label: 'Préstamos', path: '/prestamos', icon: PrestamosIllustration, colorToken: '--app-prestamos' },
  { label: 'Radar', path: '/radar', icon: RadarIllustration, colorToken: '--app-radar' },
  { label: 'Ambiente', path: '/ambiente', icon: AmbienteIllustration, colorToken: '--app-ambiente' },
  { label: 'Ajustes', path: '/ajustes', icon: null, colorToken: '' },
]

function NavIcon({ icon: Icon, colorToken, active, size = 24 }: { icon: React.ComponentType<{ size?: number; className?: string }> | null; colorToken: string; active: boolean; size?: number }) {
  const iconStyle = { color: `var(${colorToken})`, opacity: active ? 1 : 0.6 } as React.CSSProperties

  if (!Icon) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={active ? 2.5 : 2}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: active ? 'var(--acento-enlace)' : 'var(--texto-suave)' }}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06-.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l-.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06-.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    )
  }

  return (
    <div style={iconStyle}>
      <Icon size={size} aria-hidden="true" />
    </div>
  )
}

export function Navigation() {
  const location = useLocation()
  const [isDesktop, setIsDesktop] = useState(false)

  useEffect(() => {
    const checkDesktop = () => setIsDesktop(window.innerWidth >= 900)
    checkDesktop()
    window.addEventListener('resize', checkDesktop)
    return () => window.removeEventListener('resize', checkDesktop)
  }, [])

  return (
    <nav
      className={`${styles.nav} ${isDesktop ? styles.desktop : styles.mobile}`}
      aria-label="Navegación principal"
      role="navigation"
    >
      <ul className={styles.navList}>
        {navigation.map((item) => (
          <li key={item.path}>
            <NavLink
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `${styles.navLink} ${isActive ? styles.navLinkActive : ''} ${isDesktop ? styles.desktopLink : ''}`
              }
              aria-current={location.pathname === item.path ? 'page' : undefined}
            >
              <span className={styles.iconWrapper}>
                <NavIcon icon={item.icon} colorToken={item.colorToken} active={location.pathname === item.path} />
              </span>
              {!isDesktop || location.pathname === item.path ? (
                <span className={styles.label}>{item.label}</span>
              ) : null}
              {location.pathname === item.path && !isDesktop && (
                <span className={styles.indicator} aria-hidden="true" />
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}