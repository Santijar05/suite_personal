import type { ReactNode } from 'react'
import { IconoCerrar } from './icons'
import { useModal } from './useModal'
import styles from './ui.module.css'

type BottomSheetProps = { open: boolean; title: string; children: ReactNode; onClose: () => void }

export function BottomSheet({ open, title, children, onClose }: BottomSheetProps) {
  const { ref, titleId } = useModal(open)
  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={onClose} className={`${styles.dialog} ${styles.sheet}`}>
      <header className={styles.sheetHeader}>
        <h2 id={titleId} className={styles.dialogTitle}>{title}</h2>
        <button type="button" className={styles.iconButton} onClick={onClose} aria-label="Cerrar"><IconoCerrar /></button>
      </header>
      {children}
    </dialog>
  )
}
