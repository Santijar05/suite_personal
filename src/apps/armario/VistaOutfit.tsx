import { useCallback, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { IconoFiltros, IconoManiqui, IconoPerchero } from '../../core/ui/icons'
import { useLive } from '../../core/useLive'
import { AjustarManiqui } from './AjustarManiqui'
import { Collage } from './Collage'
import { Maniqui } from './Maniqui'
import { getAjustesManiqui, getAjustesPrendas, guardarAjustesManiqui, type AjustesManiqui } from './maniquiStore'
import type { Prenda } from './types'
import styles from './VistaOutfit.module.css'

type Props = { prendaIds: string[]; prendas: Map<string, Prenda>; accion?: (prenda: Prenda) => ReactNode }

/** El outfit como collage o puesto en el maniquí. Recuerda la última vista. */
export function VistaOutfit({ prendaIds, prendas, accion }: Props) {
  const ajustes = useLive<AjustesManiqui | null>(getAjustesManiqui, null)
  const ids = prendaIds.join()
  // Los ajustes se leen aparte para que un cambio se vea sin recargar la pantalla.
  const cargar = useCallback(() => getAjustesPrendas(ids.split(',')), [ids])
  const porPrenda = useLive<Awaited<ReturnType<typeof getAjustesPrendas>> | null>(cargar, null)
  const [ajustando, setAjustando] = useState(false)

  if (!ajustes) return null
  if (ajustes.vista === 'collage') {
    return (
      <div className={styles.view}>
        <Collage prendaIds={prendaIds} prendas={prendas} accion={accion} />
        <button type="button" className={styles.corner} onClick={() => void guardarAjustesManiqui({ vista: 'maniqui' })}><span><IconoManiqui /> Maniquí</span></button>
      </div>
    )
  }

  const puestas = prendaIds.flatMap((id) => {
    const prenda = prendas.get(id)
    return prenda ? [{ ...prenda, maniqui: porPrenda?.has(id) ? porPrenda.get(id) : prenda.maniqui }] : []
  })
  const conFondo = puestas.filter((prenda) => !prenda.fotoRecortada)

  return (
    <div className={styles.view}>
      <Maniqui prendas={puestas} cuerpo={ajustes.cuerpo} />
      {conFondo.length > 0 && (
        <div className={styles.missing}>
          <p>Para vestirlo, quita el fondo de:</p>
          {conFondo.map((prenda) => <Link key={prenda.id} to={`/armario/prenda/${prenda.id}/editar`}>{prenda.nombre}</Link>)}
        </div>
      )}
      <button type="button" className={styles.corner} onClick={() => void guardarAjustesManiqui({ vista: 'collage' })}><span><IconoPerchero /> Collage</span></button>
      <button type="button" className={`${styles.corner} ${styles.start}`} aria-haspopup="dialog" onClick={() => setAjustando(true)}><span><IconoFiltros /> Ajustar</span></button>
      {ajustando && <AjustarManiqui prendas={puestas} cuerpo={ajustes.cuerpo} onClose={() => setAjustando(false)} />}
    </div>
  )
}
