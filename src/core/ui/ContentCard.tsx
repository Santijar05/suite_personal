import styles from './ContentCard.module.css'
import type { HTMLAttributes, ReactNode } from 'react'

export interface ContentCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  className?: string
  hoverable?: boolean
}

export function ContentCard({ children, className = '', hoverable = false, ...props }: ContentCardProps) {
  return (
    <div
      className={`${styles.card} ${hoverable ? styles.hoverable : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}