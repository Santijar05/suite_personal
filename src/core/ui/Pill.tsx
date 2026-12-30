import type { ButtonHTMLAttributes } from 'react'
import styles from './ui.module.css'

export function Pill({ active = false, className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return <button type="button" aria-pressed={active} className={`${styles.pill} ${className}`} {...props} />
}
