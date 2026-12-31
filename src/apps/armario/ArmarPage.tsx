import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../core/ui/Button'
import { EmptyState } from '../../core/ui/EmptyState'
import { Chaqueta } from '../../core/ui/illustrations'
import { LinkButton } from '../../core/ui/LinkButton'
import { useLive } from '../../core/useLive'
import { alternarPrenda, consejo, ocasionComun } from './armar'
import { SelectorPrendas } from './SelectorPrendas'
import { guardarArmado, listPrendas } from './store'
import { ponerHoy } from './today'
import type { Prenda } from './types'
import { VistaOutfit } from './VistaOutfit'
import styles from './ArmarPage.module.css'

export function ArmarPage() {
  const navigate = useNavigate()
  const prendas = useLive<Prenda[] | null>(listPrendas, null)
  const [elegidas, setElegidas] = useState<Prenda[]>([])
  const [error, setError] = useState('')
  const working = useRef(false)

  if (!prendas) return <h1 className={styles.title}>Armar a mano</h1>
  if (prendas.length < 2) {
    return (
      <div className={styles.page}>
        <EmptyState title="Armar a mano" description="Necesitas al menos dos prendas en el armario para combinarlas." color="--app-armario"><Chaqueta /></EmptyState>
        <LinkButton to="/armario/nueva">Añadir una prenda</LinkButton>
      </div>
    )
  }

  async function run(action: () => Promise<unknown>, destino: string) {
    if (working.current) return
    working.current = true
    setError('')
    try {
      await action()
      navigate(destino)
    } catch {
      setError('No pude guardar el outfit. Inténtalo de nuevo.')
    } finally {
      working.current = false
    }
  }

  const ids = elegidas.map((prenda) => prenda.id)
  const listo = elegidas.length >= 2
  const sugerencia = consejo(elegidas)

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Armar a mano</h1>
        <LinkButton to="/armario/hoy" variant="quiet" className={styles.back}>Volver</LinkButton>
      </header>
      <div className={styles.stage}>
        {elegidas.length > 0
          ? <VistaOutfit prendaIds={ids} prendas={new Map(prendas.map((prenda) => [prenda.id, prenda]))} />
          : <p>Toca las prendas de abajo para ir armando tu outfit.</p>}
      </div>
      <p className={styles.tip} role="status">{sugerencia}</p>
      <SelectorPrendas prendas={prendas} elegidas={ids} soloLimpias onToggle={(prenda) => setElegidas((current) => alternarPrenda(current, prenda))} />
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.actions}>
        <Button variant="quiet" disabled={!listo} onClick={() => void run(() => guardarArmado(elegidas), '/armario/guardados')}>Guardar</Button>
        <Button disabled={!listo} onClick={() => void run(() => ponerHoy(ids, { ocasion: ocasionComun(elegidas) }), '/armario/hoy')}>Usar hoy</Button>
      </div>
    </div>
  )
}
