import type { ButtonHTMLAttributes } from 'react'
import styles from './ui.module.css'

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'quiet' }) {
  return <button className={`${styles.button} ${variant === 'quiet' ? styles.quiet : ''} ${className}`} {...props} />
}
