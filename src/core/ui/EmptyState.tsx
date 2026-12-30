import type { CSSProperties, ReactNode } from 'react'
import styles from './ui.module.css'

type EmptyStateProps = {
  title: string
  description: string
  color: string
  children: ReactNode
}

export function EmptyState({ title, description, color, children }: EmptyStateProps) {
  return (
    <section className={styles.empty} aria-labelledby="empty-title" style={{ '--color-app': `var(${color})` } as CSSProperties}>
      <h1 id="empty-title" className={styles.emptyTitle}>{title}</h1>
      <div className={styles.emptyStage}>{children}</div>
      <p className={styles.emptyText}>{description}</p>
    </section>
  )
}
