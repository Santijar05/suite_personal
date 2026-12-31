import styles from './Reloj.module.css'

const RADIO = 88
const LARGO = 2 * Math.PI * RADIO
const MARCAS = Array.from({ length: 60 }, (_, index) => index)

/** Anillo que se vacía en los bloques con límite y da una vuelta por hora en modo libre. */
export function Reloj({ tiempo, parte, detalle, quieto }: { tiempo: string; parte: number; detalle: string; quieto: boolean }) {
  return (
    <div className={styles.clock} data-quieto={quieto}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        {MARCAS.map((mark) => <path key={mark} className={mark % 5 ? styles.mark : styles.strong} d={mark % 5 ? 'M100 1v4' : 'M100 0v6'} transform={`rotate(${mark * 6} 100 100)`} />)}
        <circle className={styles.track} cx="100" cy="100" r={RADIO} />
        <circle className={styles.arc} cx="100" cy="100" r={RADIO} strokeDasharray={LARGO} strokeDashoffset={LARGO * (1 - Math.min(1, Math.max(0, parte)))} transform="rotate(-90 100 100)" />
      </svg>
      <div className={styles.reading}>
        <span role="timer" className={styles.time} data-largo={tiempo.length > 5}>{tiempo}</span>
        <span className={styles.detail}>{detalle}</span>
      </div>
    </div>
  )
}
