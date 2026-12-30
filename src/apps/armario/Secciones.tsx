import { NavLink } from 'react-router-dom'
import styles from './Secciones.module.css'

const SECCIONES = [
  { to: '/armario/hoy', label: 'Hoy' },
  { to: '/armario', label: 'Prendas' },
  { to: '/armario/guardados', label: 'Guardados' },
  { to: '/armario/uso', label: 'Uso' },
]

export function Secciones() {
  return (
    <nav className={styles.sections} aria-label="Secciones del armario">
      {SECCIONES.map(({ to, label }) => <NavLink key={to} to={to} end replace>{label}</NavLink>)}
    </nav>
  )
}
