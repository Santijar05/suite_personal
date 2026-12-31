import { useRef, useState } from 'react'
import { BottomSheet } from '../../core/ui/BottomSheet'
import { Button } from '../../core/ui/Button'
import { Pill } from '../../core/ui/Pill'
import { SegmentedControl } from '../../core/ui/SegmentedControl'
import { CUERPO_LABELS, CUERPOS, lugarDe, SIN_AJUSTE, vaPorPie, type Cuerpo } from './maniqui'
import { Maniqui } from './Maniqui'
import { guardarAjustePrenda, guardarAjustesManiqui } from './maniquiStore'
import { LUGARES_ACCESORIO, type AjusteManiqui, type LugarAccesorio, type Prenda } from './types'
import { useMedidas } from './useMedidas'
import styles from './AjustarManiqui.module.css'

const LUGAR_LABELS: Record<LugarAccesorio, string> = { cabeza: 'Cabeza', ojos: 'Ojos', cuello: 'Cuello', cintura: 'Cintura', muneca: 'Muñeca', mano: 'Mano' }
const LIMITE = 160

type Props = { prendas: Prenda[]; cuerpo: Cuerpo; onClose: () => void }

export function AjustarManiqui({ prendas, cuerpo, onClose }: Props) {
  const recortadas = prendas.filter((prenda) => prenda.fotoRecortada)
  const [elegidaId, setElegidaId] = useState(recortadas[0]?.id ?? '')
  // Mientras se arrastra solo cambia aquí; se guarda al soltar.
  const [cambios, setCambios] = useState(() => new Map(recortadas.map((prenda) => [prenda.id, prenda.maniqui])))
  // El arrastre puede ir por delante del render: aquí está siempre lo último.
  const ultimo = useRef(cambios)
  const [error, setError] = useState('')
  const medidas = useMedidas(recortadas)

  const vestidas = recortadas.map((prenda) => ({ ...prenda, maniqui: cambios.get(prenda.id) }))
  const elegida = vestidas.find((prenda) => prenda.id === elegidaId)
  const medida = medidas.get(elegidaId)
  const ajuste = elegida?.maniqui ?? SIN_AJUSTE

  const fallo = () => setError('No pude guardar el ajuste. Inténtalo de nuevo.')
  const limitar = (value: number) => Math.min(LIMITE, Math.max(-LIMITE, value))
  function mostrar(next: AjusteManiqui | undefined) {
    ultimo.current = new Map(ultimo.current).set(elegidaId, next)
    setCambios(ultimo.current)
  }
  function mover(dx: number, dy: number) {
    const current = ultimo.current.get(elegidaId) ?? SIN_AJUSTE
    mostrar({ ...current, x: limitar(current.x + dx), y: limitar(current.y + dy) })
  }
  function guardar() {
    setError('')
    void guardarAjustePrenda(elegidaId, ultimo.current.get(elegidaId) ?? null).catch(fallo)
  }
  function aplicar(next: AjusteManiqui | null) {
    mostrar(next ?? undefined)
    guardar()
  }

  return (
    <BottomSheet open title="Ajustar el maniquí" onClose={onClose}>
      <div className={styles.body}>
        <div className={styles.stage}>
          <Maniqui
            prendas={vestidas}
            cuerpo={cuerpo}
            mover={elegida && {
              id: elegidaId,
              onMove: mover,
              onEnd: guardar,
            }}
          />
        </div>

        {elegida ? (
          <>
            <div className={styles.pills} role="group" aria-label="Prenda a mover">
              {recortadas.map((prenda) => <Pill key={prenda.id} active={prenda.id === elegidaId} onClick={() => setElegidaId(prenda.id)}>{prenda.nombre}</Pill>)}
            </div>
            <label className={styles.range}>
              Tamaño
              <input
                type="range"
                min="0.5"
                max="1.8"
                step="0.02"
                value={ajuste.escala}
                onChange={(event) => aplicar({ ...ajuste, escala: Number(event.target.value) })}
              />
            </label>
            {elegida.tipo === 'accesorio' && (
              <div className={styles.pills} role="group" aria-label="Dónde va">
                {LUGARES_ACCESORIO.map((lugar) => <Pill key={lugar} active={lugarDe(elegida) === lugar} onClick={() => aplicar({ ...SIN_AJUSTE, lugar })}>{LUGAR_LABELS[lugar]}</Pill>)}
              </div>
            )}
            {elegida.tipo === 'calzado' && medida && (
              <Pill className={styles.fit} active={vaPorPie(elegida, medida)} onClick={() => aplicar({ ...SIN_AJUSTE, porPie: !vaPorPie(elegida, medida) })}>La foto es de un solo zapato</Pill>
            )}
            <p className={styles.hint}>Arrastra la prenda para moverla. Queda guardada así para todos tus outfits.</p>
          </>
        ) : <p className={styles.hint}>Quita el fondo de tus prendas para verlas puestas.</p>}

        <div className={styles.silhouette}>
          <span id="silueta">Silueta</span>
          <SegmentedControl<Cuerpo> label="Silueta" value={cuerpo} onChange={(next) => void guardarAjustesManiqui({ cuerpo: next }).catch(fallo)} options={CUERPOS.map((value) => ({ value, label: CUERPO_LABELS[value] }))} />
        </div>
        {error && <p role="alert">{error}</p>}
        <div className={styles.actions}>
          <Button variant="quiet" disabled={!elegida?.maniqui} onClick={() => aplicar(null)}>Volver al automático</Button>
          <Button onClick={onClose}>Listo</Button>
        </div>
      </div>
    </BottomSheet>
  )
}
