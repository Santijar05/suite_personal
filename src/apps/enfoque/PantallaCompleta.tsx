import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import styles from './PantallaCompleta.module.css'

/** Solo el tiempo, con la pantalla encendida mientras el navegador lo permita. */
export function PantallaCompleta({ children, style, onClose }: { children: ReactNode; style: CSSProperties; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    let lock: WakeLockSentinel | undefined
    let active = true
    const keepAwake = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock?.request('screen').then((granted) => {
        if (active) lock = granted
        else void granted.release()
      }).catch(() => undefined)
    }
    keepAwake()
    dialog.requestFullscreen?.().catch(() => undefined)
    const onFullscreen = () => { if (!document.fullscreenElement) onClose() }
    document.addEventListener('visibilitychange', keepAwake)
    document.addEventListener('fullscreenchange', onFullscreen)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', keepAwake)
      document.removeEventListener('fullscreenchange', onFullscreen)
      void lock?.release().catch(() => undefined)
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
      dialog.close()
    }
  }, [onClose])

  return (
    <dialog ref={ref} className={styles.full} style={style} aria-label="Temporizador en pantalla completa" onCancel={onClose}>
      {children}
      <button type="button" onClick={onClose}>Salir</button>
    </dialog>
  )
}
