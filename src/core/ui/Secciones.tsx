import { NavLink } from 'react-router-dom'
import styles from './Secciones.module.css'

export type Seccion = { to: string; label: string }

export function Secciones({ label, items }: { label: string; items: Seccion[] }) {
  return (
    <nav className={styles.sections} aria-label={label}>
      {items.map((item) => <NavLink key={item.to} to={item.to} end replace>{item.label}</NavLink>)}
    </nav>
  )
}
