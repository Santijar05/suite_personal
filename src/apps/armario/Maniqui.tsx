import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { ALTO, ANCHO, CAPAS, colocar, trazos, type Cuerpo } from './maniqui'
import type { Prenda } from './types'
import { useMedidas } from './useMedidas'
import styles from './Maniqui.module.css'

type Props = {
  /** Solo se visten las que tienen la foto sin fondo. */
  prendas: Prenda[]
  cuerpo: Cuerpo
  /** Con esto se puede arrastrar la prenda elegida. */
  mover?: { id: string; onMove: (dx: number, dy: number) => void; onEnd: () => void }
}

const FLECHAS: Record<string, [number, number]> = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }

export function Maniqui({ prendas, cuerpo, mover }: Props) {
  const recortadas = prendas.filter((prenda) => prenda.fotoRecortada)
  const medidas = useMedidas(recortadas)
  const last = useRef<{ x: number; y: number } | null>(null)
  const { torso, brazos } = trazos(cuerpo)
  const orden = CAPAS.flatMap((tipo) => recortadas.filter((prenda) => prenda.tipo === tipo))

  function move(event: PointerEvent<SVGSVGElement>) {
    if (!mover || !last.current) return
    // La misma escala en los dos ejes: el dibujo nunca se deforma.
    const box = event.currentTarget.getBoundingClientRect()
    const unit = Math.max(ANCHO / box.width, ALTO / box.height)
    mover.onMove((event.clientX - last.current.x) * unit, (event.clientY - last.current.y) * unit)
    last.current = { x: event.clientX, y: event.clientY }
  }

  function end() {
    if (last.current) mover?.onEnd()
    last.current = null
  }

  function key(event: KeyboardEvent<SVGSVGElement>) {
    const step = FLECHAS[event.key]
    if (!mover || !step) return
    event.preventDefault()
    mover.onMove(...step)
    mover.onEnd()
  }

  return (
    <svg
      className={styles.svg}
      data-mover={mover !== undefined}
      viewBox={`0 0 ${ANCHO} ${ALTO}`}
      role={mover ? 'application' : 'img'}
      aria-label={mover ? 'Mueve la prenda elegida con el dedo o con las flechas' : `Maniquí con ${recortadas.map((prenda) => prenda.nombre).join(', ') || 'nada puesto'}`}
      tabIndex={mover ? 0 : undefined}
      onPointerDown={mover && ((event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        last.current = { x: event.clientX, y: event.clientY }
      })}
      onPointerMove={mover && move}
      onPointerUp={mover && end}
      onPointerCancel={mover && end}
      onKeyDown={mover && key}
    >
      <ellipse className={styles.shadow} cx={ANCHO / 2} cy={ALTO - 15} rx="62" ry="6" />
      <g className={styles.body}>
        {brazos.map((d) => <path key={d} className={styles.arm} d={d} />)}
        {torso.map((d) => <path key={d} d={d} />)}
        <ellipse cx={ANCHO / 2} cy="38" rx="20" ry="27" />
      </g>
      {orden.map((prenda) => {
        const medida = medidas.get(prenda.id)
        return medida && (
          <g key={prenda.id} className={styles.garment} data-elegida={mover ? mover.id === prenda.id : undefined}>
            {colocar(prenda, medida, cuerpo).map(({ x, y, width, height, espejo }, index) => (
              <image key={index} href={prenda.foto} width={width} height={height} preserveAspectRatio="none" transform={espejo ? `translate(${x + width} ${y}) scale(-1 1)` : `translate(${x} ${y})`} />
            ))}
          </g>
        )
      })}
    </svg>
  )
}
