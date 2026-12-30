import type { HTMLAttributes } from 'react'
import styles from './ui.module.css'

export function ContentCard({ className = '', ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={`${styles.card} ${className}`} {...props} />
}
