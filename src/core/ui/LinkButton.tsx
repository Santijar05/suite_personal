import { Link, type LinkProps } from 'react-router-dom'
import styles from './ui.module.css'

export function LinkButton({ variant = 'primary', className = '', ...props }: LinkProps & { variant?: 'primary' | 'quiet' }) {
  return <Link className={`${styles.button} ${variant === 'quiet' ? styles.quiet : ''} ${className}`} {...props} />
}
