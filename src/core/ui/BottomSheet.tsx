import { useEffect, useRef, type ReactNode } from 'react'
import styles from './BottomSheet.module.css'

export interface BottomSheetProps {
  open: boolean
  title: string
  children: ReactNode
  onClose: () => void
  className?: string
}

export function BottomSheet({ open, title, children, onClose, className = '' }: BottomSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  return (
    <dialog ref={dialogRef} className={`${styles.dialog} ${className}`} onClose={onClose} aria-labelledby="bottomsheet-title">
      <header className={styles.header}>
        <h2 id="bottomsheet-title" className={styles.title}>{title}</h2>
        <button type="button" className={styles.closeButton} onClick={onClose} aria-label="Cerrar">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </header>
      <div className={styles.content}>{children}</div>
    </dialog>
  )
}