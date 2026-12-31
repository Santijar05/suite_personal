import { useEffect, useState } from 'react'
import { BottomSheet } from '../../core/ui/BottomSheet'
import { Button } from '../../core/ui/Button'
import { EmptyState } from '../../core/ui/EmptyState'
import { IconoFlecha } from '../../core/ui/icons'
import { LinkButton } from '../../core/ui/LinkButton'
import { Pantalon } from '../../core/ui/illustrations'
import { SegmentedControl } from '../../core/ui/SegmentedControl'
import { CLIMA_LABELS, OCASION_LABELS } from './catalog'
import { Collage } from './Collage'
import { formatLocalDay, formatShortDay, localDayKey, monthWeeks } from '../../core/dates'
import { listOutfits, listPrendas, updateOutfitNota } from './store'
import type { Outfit, Prenda } from './types'
import styles from './GuardadosPage.module.css'

type Vista = 'collages' | 'calendario'
type Data = { outfits: Outfit[]; prendas: Map<string, Prenda> }

function Calendario({ outfits, prendas, onOpen }: Data & { onOpen: (outfit: Outfit) => void }) {
  const [month, setMonth] = useState(() => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), 1)
  })
  const move = (delta: number) => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1))
  // Vienen del más reciente al más antiguo: si hubo dos en un día, gana el último.
  const byDay = new Map([...outfits].reverse().map((outfit) => [outfit.fecha, outfit]))
  const today = localDayKey()

  return (
    <section className={styles.calendar} aria-label="Calendario de outfits">
      <header>
        <button type="button" className={styles.previous} aria-label="Mes anterior" onClick={() => move(-1)}><IconoFlecha /></button>
        <h2 aria-live="polite">{month.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })}</h2>
        <button type="button" aria-label="Mes siguiente" onClick={() => move(1)}><IconoFlecha /></button>
      </header>
      <div className={styles.weekdays} aria-hidden="true">{['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => <span key={index}>{day}</span>)}</div>
      <div className={styles.days}>
        {monthWeeks(month.getFullYear(), month.getMonth()).flat().map((day, index) => {
          if (!day) return <span key={index} />
          const outfit = byDay.get(day)
          const number = Number(day.slice(8))
          return outfit ? (
            <button key={day} type="button" className={styles.day} data-hoy={day === today} aria-label={`Outfit del ${formatLocalDay(day)}`} onClick={() => onOpen(outfit)}>
              <Collage prendaIds={outfit.prendaIds.slice(0, 3)} prendas={prendas} decorativo />
              <span>{number}</span>
            </button>
          ) : <span key={day} className={styles.day} data-hoy={day === today}><span>{number}</span></span>
        })}
      </div>
    </section>
  )
}

export function GuardadosPage() {
  const [data, setData] = useState<Data | null>(null)
  const [vista, setVista] = useState<Vista>('collages')
  const [open, setOpen] = useState<Outfit | null>(null)
  const [nota, setNota] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void Promise.all([listOutfits(), listPrendas()]).then(([outfits, prendas]) => {
      if (active) setData({ outfits, prendas: new Map(prendas.map((prenda) => [prenda.id, prenda])) })
    })
    return () => { active = false }
  }, [])

  if (!data) return <h1 className={styles.title}>Guardados</h1>
  if (data.outfits.length === 0) {
    return (
      <div className={styles.page}>
        <EmptyState title="Guardados" description="Cuando toques “Me lo puse” en tu outfit de hoy, quedará aquí con su fecha." color="--app-armario"><Pantalon /></EmptyState>
        <LinkButton to="/armario/hoy">Ver el outfit de hoy</LinkButton>
      </div>
    )
  }

  function show(outfit: Outfit) {
    setOpen(outfit)
    setNota(outfit.nota)
    setError('')
  }

  async function saveNota() {
    if (!open) return
    try {
      await updateOutfitNota(open.id, nota)
      setData((current) => current && { ...current, outfits: current.outfits.map((outfit) => (outfit.id === open.id ? { ...outfit, nota: nota.trim() } : outfit)) })
      setOpen(null)
    } catch {
      setError('No pude guardar la nota. Inténtalo de nuevo.')
    }
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Guardados</h1>
      <SegmentedControl<Vista> label="Vista de guardados" value={vista} onChange={setVista} options={[{ value: 'collages', label: 'Collages' }, { value: 'calendario', label: 'Calendario' }]} />

      {vista === 'calendario' ? <Calendario {...data} onOpen={show} /> : (
        <ul className={styles.grid} role="list">
          {data.outfits.map((outfit) => (
            <li key={outfit.id}>
              <button type="button" className={styles.card} onClick={() => show(outfit)}>
                <span className={styles.stage}><Collage prendaIds={outfit.prendaIds} prendas={data.prendas} decorativo /></span>
                <strong>{formatShortDay(outfit.fecha)}</strong>
                <span className={styles.meta}>{OCASION_LABELS[outfit.ocasion]}{outfit.nota && `. ${outfit.nota}`}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <BottomSheet open={open !== null} title={open ? formatShortDay(open.fecha) : 'Outfit'} onClose={() => setOpen(null)}>
        {open && (
          <div className={styles.sheet}>
            <div className={`${styles.stage} ${styles.large}`}><Collage prendaIds={open.prendaIds} prendas={data.prendas} /></div>
            <p className={styles.meta}>{OCASION_LABELS[open.ocasion]}{open.clima && `, ${CLIMA_LABELS[open.clima].toLowerCase()}`}</p>
            <label className={styles.nota}>
              Nota
              <textarea rows={2} maxLength={300} value={nota} placeholder="Dónde lo usaste o qué cambiarías" onChange={(event) => setNota(event.target.value)} />
            </label>
            {error && <p role="alert">{error}</p>}
            <Button onClick={() => void saveNota()}>Guardar nota</Button>
          </div>
        )}
      </BottomSheet>
    </div>
  )
}
