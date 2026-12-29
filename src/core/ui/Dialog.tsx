import { useEffect, useRef, type ReactNode } from 'react'
import styles from './ui.module.css'

type DialogProps = {
  open: boolean
  title: string
  children: ReactNode
  onClose: () => void
}

export function Dialog({ open, title, children, onClose }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} aria-labelledby="dialog-title" onClose={onClose} className={styles.dialog}>
      <h1 id="dialog-title" className={styles.dialogTitle}>{title}</h1>
      {children}
    </dialog>
  )
}
