import { TIPO_LABELS } from './catalog'
import { TIPOS_PRENDA, type Prenda } from './types'
import styles from './SelectorPrendas.module.css'

type Props = {
  prendas: Prenda[]
  elegidas: string[]
  onToggle: (prenda: Prenda) => void
  /** Para vestirse hoy, lo que está en lavado no se puede elegir. */
  soloLimpias?: boolean
}

/** Una fila por tipo que se desliza de lado, con las prendas para tocar. */
export function SelectorPrendas({ prendas, elegidas, onToggle, soloLimpias = false }: Props) {
  return (
    <div className={styles.rows}>
      {TIPOS_PRENDA.map((tipo) => {
        const delTipo = prendas.filter((prenda) => prenda.tipo === tipo)
        return delTipo.length > 0 && (
          <section key={tipo} aria-label={TIPO_LABELS[tipo]}>
            <h2>{TIPO_LABELS[tipo]}</h2>
            <div className={styles.row}>
              {delTipo.map((prenda) => (
                <button key={prenda.id} type="button" aria-pressed={elegidas.includes(prenda.id)} disabled={soloLimpias && prenda.enLavado} onClick={() => onToggle(prenda)}>
                  <img src={prenda.foto} alt="" loading="lazy" decoding="async" />
                  <span>{prenda.nombre}</span>
                  {prenda.enLavado && <small>En lavado</small>}
                </button>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
