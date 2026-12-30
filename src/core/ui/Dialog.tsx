import type { ReactNode } from 'react'
import { useModal } from './useModal'
import styles from './ui.module.css'

type DialogProps = { open: boolean; title: string; children: ReactNode; onClose: () => void }

export function Dialog({ open, title, children, onClose }: DialogProps) {
  const { ref, titleId } = useModal(open)
  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={onClose} className={styles.dialog}>
      <h2 id={titleId} className={styles.dialogTitle}>{title}</h2>
      {children}
    </dialog>
  )
}
