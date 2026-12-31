import { useEffect, useRef, useState } from 'react'
import { BottomSheet } from '../../core/ui/BottomSheet'
import { Button } from '../../core/ui/Button'
import { EmptyState } from '../../core/ui/EmptyState'
import { IconoCandado, IconoFiltros } from '../../core/ui/icons'
import { LinkButton } from '../../core/ui/LinkButton'
import { Pill } from '../../core/ui/Pill'
import { Chaqueta, Zapato } from '../../core/ui/illustrations'
import { CLIMA_LABELS, OCASION_LABELS } from './catalog'
import { alternarCandado, cambiarFiltros, deshacerPuesto, loadHoy, marcarPuesto, otraSugerencia, type HoyVista } from './today'
import { setEnLavado } from './store'
import { CLIMAS, OCASIONES } from './types'
import { VistaOutfit } from './VistaOutfit'
import styles from './HoyPage.module.css'

export function HoyPage() {
  const [view, setView] = useState<HoyVista | null | undefined>(undefined)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [error, setError] = useState('')
  const working = useRef(false)

  useEffect(() => {
    let active = true
    const refresh = () => { void loadHoy().then((next) => { if (active) setView(next) }) }
    // Si la app quedó abierta desde ayer, al volver muestra el outfit de hoy.
    const onVisible = () => { if (document.visibilityState === 'visible') refresh() }
    refresh()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  async function run(action: () => Promise<HoyVista | null>) {
    if (working.current) return
    working.current = true
    setError('')
    try {
      setView(await action())
    } catch {
      setError('No pude guardar el cambio. Inténtalo de nuevo.')
    } finally {
      working.current = false
    }
  }

  if (view === undefined) return <h1 className={styles.title}>Outfit de hoy</h1>
  if (view === null) {
    return (
      <div className={styles.page}>
        <EmptyState title="Outfit de hoy" description="Añade una prenda superior, una inferior y calzado para recibir tu primera combinación." color="--app-armario"><Chaqueta /></EmptyState>
        <LinkButton to="/armario/nueva" className={styles.wide}>Añadir una prenda</LinkButton>
      </div>
    )
  }

  const { hoy, falta } = view
  const prendas = new Map(view.prendas.map((prenda) => [prenda.id, prenda]))
  const names = hoy.prendaIds.map((id) => prendas.get(id)?.nombre ?? 'Prenda eliminada')

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Outfit de hoy</h1>
        <Button variant="quiet" className={styles.filters} onClick={() => setSheetOpen(true)} aria-haspopup="dialog">
          <IconoFiltros /> {OCASION_LABELS[hoy.ocasion]}, {CLIMA_LABELS[hoy.clima].toLowerCase()}
        </Button>
      </header>

      {hoy.prendaIds.length > 0 ? (
        <figure className={styles.look}>
          <div className={styles.stage}>
            <VistaOutfit
              prendaIds={hoy.prendaIds}
              prendas={prendas}
              accion={hoy.usado ? undefined : (prenda) => {
                const locked = hoy.fijadas.includes(prenda.id)
                return (
                  <button type="button" className={styles.lock} aria-pressed={locked} aria-label={`Fijar ${prenda.nombre}`} onClick={() => void run(() => alternarCandado(prenda.id))}>
                    <IconoCandado cerrado={locked} />
                  </button>
                )
              }}
            />
          </div>
          <figcaption>{names.join(', ')}</figcaption>
        </figure>
      ) : (
        <section className={styles.nothing}>
          <Zapato />
          <h2>Todavía no hay combinación</h2>
        </section>
      )}

      {falta && (
        <div className={styles.falta} role="status">
          <p>{falta.mensaje}</p>
          {falta.tipo && <LinkButton variant="quiet" to={`/armario/nueva?tipo=${falta.tipo}&ocasion=${hoy.ocasion}&clima=${hoy.clima}`}>Agregar</LinkButton>}
        </div>
      )}
      {error && <p className={styles.error} role="alert">{error}</p>}

      {hoy.usado ? (
        <div className={styles.worn}>
          <p role="status">Te lo pusiste hoy. Quedó en Guardados.</p>
          <div className={styles.laundry} role="group" aria-label="Mandar al lavado">
            <span>¿Algo va al lavado?</span>
            {hoy.prendaIds.map((id) => prendas.get(id)).map((prenda) => prenda && (
              <Pill key={prenda.id} active={prenda.enLavado === true} onClick={() => void run(async () => { await setEnLavado([prenda.id], !prenda.enLavado); return loadHoy() })}>{prenda.nombre}</Pill>
            ))}
          </div>
          <div className={styles.actions}>
            <Button variant="quiet" onClick={() => void run(() => deshacerPuesto())}>Deshacer</Button>
            <Button variant="quiet" onClick={() => void run(() => otraSugerencia())}>Otra</Button>
          </div>
        </div>
      ) : hoy.prendaIds.length > 0 && (
        <div className={styles.actions}>
          <Button variant="quiet" onClick={() => void run(() => otraSugerencia())}>Otra</Button>
          <Button onClick={() => void run(() => marcarPuesto())}>Me lo puse</Button>
        </div>
      )}

      <nav className={styles.more} aria-label="Más opciones">
        <LinkButton variant="quiet" to="/armario/armar">Armar a mano</LinkButton>
        <LinkButton variant="quiet" to="/armario/maleta">Hacer maleta</LinkButton>
      </nav>

      <BottomSheet open={sheetOpen} title="¿Para qué es hoy?" onClose={() => setSheetOpen(false)}>
        <div className={styles.sheet}>
          <fieldset>
            <legend>Ocasión</legend>
            {OCASIONES.map((ocasion) => <Pill key={ocasion} active={hoy.ocasion === ocasion} onClick={() => void run(() => cambiarFiltros({ ocasion, clima: hoy.clima }))}>{OCASION_LABELS[ocasion]}</Pill>)}
          </fieldset>
          <fieldset>
            <legend>Clima</legend>
            {CLIMAS.map((clima) => <Pill key={clima} active={hoy.clima === clima} onClick={() => void run(() => cambiarFiltros({ ocasion: hoy.ocasion, clima }))}>{CLIMA_LABELS[clima]}</Pill>)}
          </fieldset>
          <Button onClick={() => setSheetOpen(false)}>Ver outfit</Button>
        </div>
      </BottomSheet>
    </div>
  )
}
