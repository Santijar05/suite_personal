import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../core/ui/Button'
import { Dialog } from '../../core/ui/Dialog'
import { EmptyState } from '../../core/ui/EmptyState'
import { LinkButton } from '../../core/ui/LinkButton'
import { Chaqueta } from '../../core/ui/illustrations'
import { CLIMA_LABELS, colorPrenda, OCASION_LABELS, TIPO_LABELS } from './catalog'
import { ColorSample } from './ColorChoices'
import { formatLocalDay } from '../../core/dates'
import { deletePrenda, getPrenda, listOutfitsForPrenda, listPrendas, setEnLavado } from './store'
import { costoPorUso } from './stats'
import { formatPesos } from '../../core/money'
import type { Outfit, Prenda } from './types'
import styles from './DetallePrendaPage.module.css'

export function DetallePrendaPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [prenda, setPrenda] = useState<Prenda | null | undefined>(undefined)
  const [prendas, setPrendas] = useState<Prenda[]>([])
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void Promise.all([getPrenda(id), listPrendas(), listOutfitsForPrenda(id)]).then(([record, allPrendas, related]) => {
      if (!active) return
      setPrenda(record ?? null)
      setPrendas(allPrendas)
      setOutfits(related)
    })
    return () => { active = false }
  }, [id])

  if (prenda === undefined) {
    return <div className={styles.page}><h1>Detalle de prenda</h1><p className={styles.muted}>Buscando la prenda…</p></div>
  }

  if (prenda === null) {
    return (
      <div className={styles.emptyPage}>
        <EmptyState title="Prenda no encontrada" description="Puede que ya la hayas eliminado. Vuelve al armario para ver tus prendas actuales." color="--app-armario">
          <Chaqueta />
        </EmptyState>
        <LinkButton to="/armario">Volver al armario</LinkButton>
      </div>
    )
  }

  const costo = costoPorUso(prenda)

  async function alternarLavado(enLavado: boolean) {
    setError('')
    try {
      await setEnLavado([id], enLavado)
      setPrenda((current) => current && { ...current, enLavado })
    } catch {
      setError('No pude guardar el cambio. Inténtalo de nuevo.')
    }
  }

  const byId = new Map(prendas.map((item) => [item.id, item]))

  async function confirmDelete() {
    if (deleting) return
    setDeleting(true)
    setError('')
    try {
      await deletePrenda(id)
      navigate('/armario', { replace: true })
    } catch {
      setError('No pude eliminar la prenda. Inténtalo de nuevo.')
      setDeleting(false)
      setConfirmOpen(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.topActions}>
        <LinkButton to="/armario" variant="quiet">Volver</LinkButton>
        <LinkButton to={`/armario/prenda/${prenda.id}/editar`} variant="quiet">Editar</LinkButton>
      </div>
      <div className={styles.detailGrid}>
        <figure className={styles.photoFrame}>
          <img src={prenda.foto} alt={prenda.nombre} fetchPriority="high" />
        </figure>

        <div className={styles.metadata}>
          <div className={styles.titleBlock}>
            <p className={styles.type}>{TIPO_LABELS[prenda.tipo]}</p>
            <h1>{prenda.nombre}</h1>
          </div>
          <div className={styles.colorLine}>
            <ColorSample color={prenda.color} />
            <span>{colorPrenda(prenda.color).nombre}</span>
          </div>

          <div className={styles.tagSection}>
            <h2>Ocasiones y clima</h2>
            <ul className={styles.tags} role="list">
              {prenda.ocasiones.map((ocasion) => <li key={ocasion}>{OCASION_LABELS[ocasion]}</li>)}
              {prenda.climas.map((clima) => <li key={clima}>{CLIMA_LABELS[clima]}</li>)}
            </ul>
            <p className={styles.muted}>Formalidad {prenda.formalidad} de 5</p>
          </div>

          <dl className={styles.stats}>
            <div>
              <dt>Veces usada</dt>
              <dd>{prenda.vecesUsada}</dd>
            </div>
            <div>
              <dt>Último uso</dt>
              <dd className={styles.dateValue}>{prenda.ultimoUso ? new Date(prenda.ultimoUso).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Nunca'}</dd>
            </div>
            {Boolean(prenda.precio) && (
              <>
                <div>
                  <dt>Costo por uso</dt>
                  <dd className={styles.dateValue}>{costo === null ? 'Sin estrenar' : formatPesos(costo)}</dd>
                </div>
                <div>
                  <dt>Precio</dt>
                  <dd className={styles.dateValue}>{formatPesos(prenda.precio ?? 0)}</dd>
                </div>
              </>
            )}
          </dl>

          <div className={styles.laundry}>
            <p>{prenda.enLavado ? 'Está en lavado. No sale en las sugerencias.' : 'Lista para usar.'}</p>
            <Button variant="quiet" onClick={() => void alternarLavado(!prenda.enLavado)}>{prenda.enLavado ? 'Ya está limpia' : 'Al lavado'}</Button>
          </div>

          {prenda.nota && <div className={styles.note}><h2>Nota</h2><p>{prenda.nota}</p></div>}
        </div>
      </div>

      <section className={styles.outfits} aria-labelledby="outfits-title">
        <h2 id="outfits-title">Outfits en los que aparece</h2>
        {outfits.length > 0 ? (
          <ul className={styles.outfitList} role="list">
            {outfits.map((outfit) => (
              <li key={outfit.id}>
                <article className={styles.outfitCard}>
                  <header>
                    {outfit.fecha ? <time dateTime={outfit.fecha}>{formatLocalDay(outfit.fecha)}</time> : <span>Armado por ti</span>}
                    <span>{OCASION_LABELS[outfit.ocasion]}</span>
                  </header>
                  <div className={styles.outfitPieces}>
                    {outfit.prendaIds.map((prendaId, index) => {
                      const item = byId.get(prendaId)
                      return (
                        <span className={styles.outfitPiece} key={`${prendaId}-${index}`}>
                          {item ? <img src={item.foto} alt={item.nombre} loading="lazy" /> : <span className={styles.missing}>Prenda eliminada</span>}
                        </span>
                      )
                    })}
                  </div>
                  {outfit.nota && <p>{outfit.nota}</p>}
                </article>
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.emptyOutfits}>
            <Chaqueta />
            <p>Cuando uses esta prenda en un outfit, lo verás aquí.</p>
          </div>
        )}
      </section>

      <div className={styles.deleteZone}>
        <Button variant="quiet" onClick={() => setConfirmOpen(true)} aria-haspopup="dialog">Eliminar prenda</Button>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>

      <Dialog open={confirmOpen} title={`¿Eliminar ${prenda.nombre}?`} onClose={() => setConfirmOpen(false)}>
        <div className={styles.confirmBody}>
          <p>Los outfits guardados que la usaban se conservan y mostrarán “Prenda eliminada” en su lugar.</p>
          <div className={styles.confirmActions}>
            <Button variant="quiet" onClick={() => setConfirmOpen(false)}>Cancelar</Button>
            <Button disabled={deleting} onClick={() => void confirmDelete()}>{deleting ? 'Eliminando…' : 'Sí, eliminar'}</Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}
