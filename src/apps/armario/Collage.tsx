import type { ReactNode } from 'react'
import { TIPOS_PRENDA, type Prenda, type TipoPrenda } from './types'
import styles from './Collage.module.css'

type CollageProps = {
  prendaIds: string[]
  prendas: Map<string, Prenda>
  /** Control que va sobre cada prenda, como el candado. */
  accion?: (prenda: Prenda) => ReactNode
  /** Decorativo: el texto que lo acompaña ya dice qué contiene. */
  decorativo?: boolean
}

/** Superior arriba, inferior en medio, calzado abajo; capa y accesorio a un lado. */
export function Collage({ prendaIds, prendas, accion, decorativo = false }: CollageProps) {
  const slots = new Map<TipoPrenda, Prenda | null>()
  let missing = 0
  for (const id of prendaIds) {
    const prenda = prendas.get(id)
    if (prenda && !slots.has(prenda.tipo)) slots.set(prenda.tipo, prenda)
    else missing += 1
  }
  for (const tipo of TIPOS_PRENDA) {
    if (missing > 0 && !slots.has(tipo)) {
      slots.set(tipo, null)
      missing -= 1
    }
  }
  const lateral = slots.has('capa') || slots.has('accesorio')

  return (
    <div className={styles.collage} data-lateral={lateral}>
      {TIPOS_PRENDA.filter((tipo) => slots.has(tipo)).map((tipo) => {
        const prenda = slots.get(tipo)
        return (
          <div key={prenda?.id ?? tipo} className={styles.piece} data-tipo={tipo} data-recortada={prenda?.fotoRecortada ?? false}>
            {prenda ? <img src={prenda.foto} alt={decorativo ? '' : prenda.nombre} decoding="async" /> : <span className={styles.missing}>Prenda eliminada</span>}
            {prenda && accion?.(prenda)}
          </div>
        )
      })}
    </div>
  )
}
