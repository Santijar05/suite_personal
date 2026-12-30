import styles from './Pill.module.css'

export interface PillProps {
  children: React.ReactNode
  colorToken: '--app-armario' | '--app-enfoque' | '--app-prestamos' | '--app-radar' | '--app-ambiente'
  variant?: 'active' | 'inactive'
  className?: string
  onClick?: () => void
}

export function Pill({ children, colorToken, variant = 'inactive', className = '', onClick }: PillProps) {
  const Component = onClick ? 'button' : 'span'
  return (
    <Component
      className={`${styles.pill} ${styles[variant]} ${className}`}
      style={{ '--pill-color': `var(${colorToken})` } as React.CSSProperties}
      onClick={onClick}
    >
      {children}
    </Component>
  )
}