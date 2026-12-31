import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../../core/ui/EmptyState'
import { LinkButton } from '../../core/ui/LinkButton'
import { Zapato } from '../../core/ui/illustrations'
import { formatPesos } from '../../core/money'
import { masUsadas, prendasOlvidadas, resumenCosto, resumenUso } from './stats'
import { listOutfits, listPrendas } from './store'
import type { Outfit, Prenda } from './types'
import styles from './UsoPage.module.css'

export function UsoPage() {
  const [data, setData] = useState<{ prendas: Prenda[]; outfits: Outfit[]; now: number } | null>(null)

  useEffect(() => {
    let active = true
    void Promise.all([listPrendas(), listOutfits()]).then(([prendas, outfits]) => { if (active) setData({ prendas, outfits, now: Date.now() }) })
    return () => { active = false }
  }, [])

  if (!data) return <h1 className={styles.title}>Uso</h1>
  const { prendas, outfits, now } = data
  if (prendas.length === 0) {
    return (
      <div className={styles.page}>
        <EmptyState title="Uso" description="Añade tus prendas para ver cuáles usas de verdad y cuáles se quedan guardadas." color="--app-armario"><Zapato /></EmptyState>
        <LinkButton to="/armario/nueva">Añadir una prenda</LinkButton>
      </div>
    )
  }

  const olvidadas = prendasOlvidadas(prendas, now)
  const top = masUsadas(prendas)
  const costos = resumenCosto(prendas)
  const { outfitsDelMes, porcentajeActivo } = resumenUso(prendas, outfits, now)

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Uso</h1>

      <section className={styles.section} aria-labelledby="olvidadas">
        <h2 id="olvidadas">Más de 60 días sin salir</h2>
        {olvidadas.length > 0 ? (
          <ul className={styles.forgotten} role="list">
            {olvidadas.map(({ prenda, dias }) => (
              <li key={prenda.id}>
                <Link to={`/armario/prenda/${prenda.id}`}>
                  <img src={prenda.foto} alt="" loading="lazy" decoding="async" />
                  <span>{prenda.nombre}</span>
                  <small>{prenda.ultimoUso ? `${dias} días` : `Sin estrenar, ${dias} días`}</small>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className={styles.muted}>Ninguna. Todo tu armario está saliendo.</p>}
      </section>

      <dl className={styles.numbers}>
        <div><dd>{outfitsDelMes}</dd><dt>{outfitsDelMes === 1 ? 'outfit este mes' : 'outfits este mes'}</dt></div>
        <div><dd>{porcentajeActivo}%</dd><dt>del armario usado en 60 días</dt></div>
      </dl>

      <section className={styles.section} aria-labelledby="mas-usadas">
        <h2 id="mas-usadas">Las que más te pones</h2>
        {top.length > 0 ? (
          <ol className={styles.bars} role="list">
            {top.map((prenda) => (
              <li key={prenda.id}>
                <span>{prenda.nombre}</span>
                <b>{prenda.vecesUsada}</b>
                <i style={{ inlineSize: `${(prenda.vecesUsada / top[0].vecesUsada) * 100}%` }} />
              </li>
            ))}
          </ol>
        ) : <p className={styles.muted}>Marca un outfit con “Me lo puse” y aquí empieza la cuenta.</p>}
      </section>

      <section className={styles.section} aria-labelledby="costo">
        <h2 id="costo">Costo por uso</h2>
        {costos.conPrecio > 0 ? (
          <>
            <p className={styles.muted}>Tienes {formatPesos(costos.total)} en {costos.conPrecio === 1 ? 'una prenda con precio' : `${costos.conPrecio} prendas con precio`}.{costos.sinEstrenar.length > 0 && ` Sin estrenar: ${costos.sinEstrenar.map((prenda) => prenda.nombre).join(', ')}.`}</p>
            <ol className={styles.costs} role="list">
              {costos.usadas.map(({ prenda, costo }) => (
                <li key={prenda.id}>
                  <Link to={`/armario/prenda/${prenda.id}`}>
                    <img src={prenda.foto} alt="" loading="lazy" decoding="async" />
                    <span>{prenda.nombre}<small>{formatPesos(prenda.precio ?? 0)} en {prenda.vecesUsada} {prenda.vecesUsada === 1 ? 'uso' : 'usos'}</small></span>
                    <b>{formatPesos(costo)}</b>
                  </Link>
                </li>
              ))}
            </ol>
          </>
        ) : <p className={styles.muted}>Edita una prenda y ponle precio para ver cuánto te ha costado cada puesta.</p>}
      </section>
    </div>
  )
}
