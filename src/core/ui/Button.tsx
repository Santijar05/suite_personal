import type { ButtonHTMLAttributes } from 'react'
import styles from './ui.module.css'

export function Button({ variant = 'primary', className = '', type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'quiet' }) {
  return <button type={type} className={`${styles.button} ${variant === 'quiet' ? styles.quiet : ''} ${className}`} {...props} />
}
