import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { DESTINATIONS } from './apps'
import styles from './Navigation.module.css'

export function Navigation() {
  const { pathname } = useLocation()
  const listRef = useRef<HTMLUListElement>(null)

  // El indicador copia el tamaño del destino activo; CSS anima el cambio.
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    const place = () => {
      const active = list.querySelector<HTMLElement>('[aria-current="page"]')
      list.dataset.activo = String(Boolean(active))
      if (!active) return
      list.style.setProperty('--x', `${active.offsetLeft}px`)
      list.style.setProperty('--y', `${active.offsetTop}px`)
      list.style.setProperty('--ancho', `${active.offsetWidth}px`)
      list.style.setProperty('--alto', `${active.offsetHeight}px`)
    }
    place()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(place)
    observer.observe(list)
    list.querySelectorAll('a').forEach((link) => observer.observe(link))
    return () => observer.disconnect()
  }, [pathname])

  return (
    <nav className={styles.nav} aria-label="Navegación principal">
      <ul ref={listRef} className={styles.list}>
        {DESTINATIONS.map(({ label, path, color, Icon }) => (
          <li key={path}>
            <NavLink to={path} className={styles.link} style={{ '--color-app': `var(${color})` } as CSSProperties}>
              <Icon />
              <span className={styles.label}>{label}</span>
            </NavLink>
          </li>
        ))}
        <li className={styles.indicator} aria-hidden="true" />
      </ul>
    </nav>
  )
}
