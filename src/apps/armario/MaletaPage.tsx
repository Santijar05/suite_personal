import { useRef, useState, type FormEvent } from 'react'
import { BottomSheet } from '../../core/ui/BottomSheet'
import { Button } from '../../core/ui/Button'
import { EmptyState } from '../../core/ui/EmptyState'
import { Chaqueta } from '../../core/ui/illustrations'
import { LinkButton } from '../../core/ui/LinkButton'
import { Pill } from '../../core/ui/Pill'
import { useLive } from '../../core/useLive'
import { CLIMA_LABELS, OCASION_LABELS, TIPO_LABELS } from './catalog'
import { Collage } from './Collage'
import { alternarEmpacada, alternarExtra, borrarMaleta, contenido, getMaleta, hacerMaleta, MAX_DIAS, rehacerMaleta, type Maleta, type Viaje } from './maleta'
import { SelectorPrendas } from './SelectorPrendas'
import { listPrendas } from './store'
import { CLIMAS, OCASIONES, TIPOS_PRENDA, type Prenda } from './types'
import styles from './MaletaPage.module.css'

const cargar = async () => ({ maleta: await getMaleta(), prendas: await listPrendas() })
type Correr = (action: () => Promise<void>) => void

function toggle<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value]
}

export function MaletaPage() {
  const data = useLive<Awaited<ReturnType<typeof cargar>> | null>(cargar, null)
  const [error, setError] = useState('')
  const working = useRef(false)

  if (!data) return <h1 className={styles.title}>Maleta</h1>
  if (data.prendas.length === 0) {
    return (
      <div className={styles.page}>
        <EmptyState title="Maleta" description="Añade tus prendas y aquí te digo qué llevar según los días y el clima." color="--app-armario"><Chaqueta /></EmptyState>
        <LinkButton to="/armario/nueva">Añadir una prenda</LinkButton>
      </div>
    )
  }

  const run: Correr = (action) => {
    if (working.current) return
    working.current = true
    setError('')
    action().catch(() => setError('No pude guardar el cambio. Inténtalo de nuevo.')).finally(() => { working.current = false })
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{data.maleta?.nombre || 'Maleta'}</h1>
        <LinkButton to="/armario/hoy" variant="quiet" className={styles.back}>Volver</LinkButton>
      </header>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {data.maleta ? <Lista maleta={data.maleta} prendas={data.prendas} run={run} /> : <Formulario run={run} />}
    </div>
  )
}

function Formulario({ run }: { run: Correr }) {
  const [viaje, setViaje] = useState<Viaje>({ nombre: '', dias: 3, ocasiones: ['casual'], climas: ['templado'] })
  const listo = viaje.ocasiones.length > 0 && viaje.climas.length > 0

  function submit(event: FormEvent) {
    event.preventDefault()
    if (listo) run(() => hacerMaleta({ ...viaje, nombre: viaje.nombre.trim() }))
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <label className={styles.field}><span>Destino <small>(opcional)</small></span>
        <input value={viaje.nombre} maxLength={40} autoComplete="off" placeholder="Ej. Medellín" onChange={(event) => setViaje({ ...viaje, nombre: event.target.value })} />
      </label>
      <div className={styles.days} role="group" aria-label="Días de viaje">
        <button type="button" aria-label="Un día menos" disabled={viaje.dias <= 1} onClick={() => setViaje({ ...viaje, dias: viaje.dias - 1 })}>−</button>
        <p aria-live="polite"><strong>{viaje.dias}</strong> {viaje.dias === 1 ? 'día' : 'días'}</p>
        <button type="button" aria-label="Un día más" disabled={viaje.dias >= MAX_DIAS} onClick={() => setViaje({ ...viaje, dias: viaje.dias + 1 })}>+</button>
      </div>
      <fieldset>
        <legend>Clima <small>(uno o varios)</small></legend>
        {CLIMAS.map((clima) => <Pill key={clima} active={viaje.climas.includes(clima)} onClick={() => setViaje({ ...viaje, climas: toggle(viaje.climas, clima) })}>{CLIMA_LABELS[clima]}</Pill>)}
      </fieldset>
      <fieldset>
        <legend>Planes <small>(uno o varios)</small></legend>
        {OCASIONES.map((ocasion) => <Pill key={ocasion} active={viaje.ocasiones.includes(ocasion)} onClick={() => setViaje({ ...viaje, ocasiones: toggle(viaje.ocasiones, ocasion) })}>{OCASION_LABELS[ocasion]}</Pill>)}
      </fieldset>
      {!listo && <p className={styles.muted}>Elige al menos un clima y un plan.</p>}
      <Button type="submit" disabled={!listo}>Hacer maleta</Button>
    </form>
  )
}

function Lista({ maleta, prendas, run }: { maleta: Maleta; prendas: Prenda[]; run: Correr }) {
  const [agregando, setAgregando] = useState(false)
  const [terminando, setTerminando] = useState(false)
  const porId = new Map(prendas.map((prenda) => [prenda.id, prenda]))
  // Una prenda eliminada después de hacer la maleta ya no se puede empacar.
  const lista = contenido(maleta).flatMap((id) => porId.get(id) ?? [])
  const listas = lista.filter((prenda) => maleta.empacadas.includes(prenda.id)).length
  const delPlan = new Set(maleta.plan.flatMap((dia) => dia.prendaIds))
  const faltas = [...new Map(maleta.plan.flatMap((dia) => (dia.falta ? [[dia.falta.mensaje, dia] as const] : []))).values()]

  return (
    <>
      <p className={styles.muted}>{maleta.dias} {maleta.dias === 1 ? 'día' : 'días'}. {[...maleta.climas.map((clima) => CLIMA_LABELS[clima]), ...maleta.ocasiones.map((ocasion) => OCASION_LABELS[ocasion])].join(', ')}.</p>

      {faltas.map(({ falta, ocasion, clima }) => falta && (
        <div key={falta.mensaje} className={styles.falta} role="status">
          <p>{falta.mensaje}</p>
          {falta.tipo && <LinkButton variant="quiet" to={`/armario/nueva?tipo=${falta.tipo}&ocasion=${ocasion}&clima=${clima}`}>Agregar</LinkButton>}
        </div>
      ))}

      {lista.length > 0 && (
        <section className={styles.packing} aria-labelledby="empacar">
          <h2 id="empacar">Para empacar <span role="status">{listas} de {lista.length}</span></h2>
          <progress value={listas} max={lista.length} aria-label="Prendas empacadas" />
          {TIPOS_PRENDA.map((tipo) => {
            const delTipo = lista.filter((prenda) => prenda.tipo === tipo)
            return delTipo.length > 0 && (
              <ul key={tipo} role="list" aria-label={TIPO_LABELS[tipo]}>
                {delTipo.map((prenda) => (
                  <li key={prenda.id}>
                    <label>
                      <input type="checkbox" checked={maleta.empacadas.includes(prenda.id)} onChange={() => run(() => alternarEmpacada(prenda.id))} />
                      <img src={prenda.foto} alt="" decoding="async" />
                      <span>{prenda.nombre}{(prenda.enLavado || !delPlan.has(prenda.id)) && <small>{[prenda.enLavado && 'En lavado', !delPlan.has(prenda.id) && 'Agregada por ti'].filter(Boolean).join('. ')}</small>}</span>
                    </label>
                  </li>
                ))}
              </ul>
            )
          })}
        </section>
      )}
      <Button variant="quiet" onClick={() => setAgregando(true)} aria-haspopup="dialog">Agregar otra prenda</Button>

      <section className={styles.plan} aria-labelledby="plan">
        <h2 id="plan">Un outfit por día</h2>
        <ol role="list">
          {maleta.plan.map((dia, index) => (
            <li key={index}>
              <div className={styles.stage}>{dia.prendaIds.length > 0 ? <Collage prendaIds={dia.prendaIds} prendas={porId} /> : <p>Sin combinación</p>}</div>
              <strong>Día {index + 1}</strong>
              <span>{OCASION_LABELS[dia.ocasion]}, {CLIMA_LABELS[dia.clima].toLowerCase()}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className={styles.actions}>
        <Button variant="quiet" onClick={() => (terminando ? run(() => borrarMaleta()) : setTerminando(true))}>{terminando ? 'Sí, vaciar' : 'Vaciar maleta'}</Button>
        <Button variant="quiet" onClick={() => run(() => rehacerMaleta())}>Otra combinación</Button>
      </div>

      <BottomSheet open={agregando} title="Agregar a la maleta" onClose={() => setAgregando(false)}>
        <div className={styles.sheet}>
          <SelectorPrendas prendas={prendas.filter((prenda) => !delPlan.has(prenda.id))} elegidas={maleta.extras} onToggle={(prenda) => run(() => alternarExtra(prenda.id))} />
          <Button onClick={() => setAgregando(false)}>Listo</Button>
        </div>
      </BottomSheet>
    </>
  )
}
