import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Button } from '../../../core/ui/Button'
import { SegmentedControl } from '../../../core/ui/SegmentedControl'
import { cutOutPhoto, loadPhotoImage } from './editor'
import { CROP_HEIGHT, CROP_WIDTH, getCropTransform, zoomAround, type Crop } from './geometry'
import { withCrop, withCutout, type PhotoState } from './photoState'
import styles from './PhotoEditor.module.css'

type PhotoEditorProps = {
  value: PhotoState
  onChange: (next: PhotoState) => void
  onBusyChange: (busy: boolean) => void
}

type Point = { x: number; y: number }
type Gesture = { crop: Crop; center: Point; spread: number }

export function PhotoEditor({ value, onChange, onBusyChange }: PhotoEditorProps) {
  const { source, crop, recorte, sinFondo } = value
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointers = useRef(new Map<number, Point>())
  const gesture = useRef<Gesture | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const alive = useRef(true)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [intensity, setIntensity] = useState(35)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const showCut = sinFondo && recorte !== null

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      window.clearTimeout(timer.current)
    }
  }, [])

  useEffect(() => {
    let active = true
    void loadPhotoImage(source.dataUrl)
      .then((loaded) => { if (active) setImage(loaded) })
      .catch((reason: Error) => { if (active) setMessage(reason.message) })
    return () => { active = false }
  }, [source])

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d')
    if (!context || !image) return
    const transform = getCropTransform(source.width, source.height, crop)
    context.imageSmoothingQuality = 'high'
    context.clearRect(0, 0, CROP_WIDTH, CROP_HEIGHT)
    context.drawImage(image, transform.offsetX, transform.offsetY, transform.width, transform.height)
  }, [crop, image, source, showCut])

  function changeCrop(next: Crop) {
    if (busy) return
    window.clearTimeout(timer.current)
    const { zoom, offsetX, offsetY } = getCropTransform(source.width, source.height, next)
    const updated = withCrop(value, { zoom, offsetX, offsetY })
    if (updated === value) return
    if (recorte) setMessage('Cambiaste el encuadre. Quita el fondo otra vez.')
    onChange(updated)
  }

  /** Centro y separación de los dedos, en píxeles del encuadre. */
  function readPointers(canvas: HTMLCanvasElement): { center: Point; spread: number } {
    const bounds = canvas.getBoundingClientRect()
    const ratio = CROP_WIDTH / bounds.width
    const [a, b = a] = [...pointers.current.values()].map((point) => ({ x: (point.x - bounds.left) * ratio, y: (point.y - bounds.top) * ratio }))
    return { center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, spread: Math.hypot(a.x - b.x, a.y - b.y) }
  }

  function pointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (busy || pointers.current.size === 2) return
    event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    gesture.current = { crop, ...readPointers(event.currentTarget) }
  }

  function pointerMove(event: PointerEvent<HTMLCanvasElement>) {
    if (!gesture.current || !pointers.current.has(event.pointerId)) return
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const start = gesture.current
    const now = readPointers(event.currentTarget)
    const zoom = start.spread > 0 ? start.crop.zoom * (now.spread / start.spread) : start.crop.zoom
    const zoomed = zoomAround(start.crop, zoom, start.center.x, start.center.y)
    changeCrop({ ...zoomed, offsetX: zoomed.offsetX + now.center.x - start.center.x, offsetY: zoomed.offsetY + now.center.y - start.center.y })
  }

  function pointerEnd(event: PointerEvent<HTMLCanvasElement>) {
    pointers.current.delete(event.pointerId)
    gesture.current = pointers.current.size > 0 ? { crop, ...readPointers(event.currentTarget) } : null
  }

  function keyDown(event: KeyboardEvent<HTMLCanvasElement>) {
    const moves: Record<string, [number, number]> = { ArrowLeft: [16, 0], ArrowRight: [-16, 0], ArrowUp: [0, 16], ArrowDown: [0, -16] }
    const move = moves[event.key]
    if (!move) return
    event.preventDefault()
    changeCrop({ ...crop, offsetX: crop.offsetX + move[0], offsetY: crop.offsetY + move[1] })
  }

  async function cutOut(amount: number) {
    setBusy(true)
    onBusyChange(true)
    setMessage('')
    try {
      const result = await cutOutPhoto(source, crop, amount)
      if (alive.current) onChange(withCutout(value, result))
    } catch (reason) {
      if (!alive.current) return
      onChange({ ...value, recorte: null, sinFondo: false })
      setMessage(reason instanceof Error ? reason.message : 'No pude quitar el fondo. Puedes guardar la foto como está.')
    } finally {
      if (alive.current) {
        setTried(true)
        setBusy(false)
        onBusyChange(false)
      }
    }
  }

  function changeIntensity(amount: number) {
    setIntensity(amount)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void cutOut(amount), 350)
  }

  return (
    <section className={styles.editor} aria-label="Encuadre de la foto">
      <div className={styles.frame} aria-busy={busy}>
        {showCut ? (
          <img src={recorte.dataUrl} alt="Prenda sin fondo" />
        ) : (
          <canvas
            ref={canvasRef}
            width={CROP_WIDTH}
            height={CROP_HEIGHT}
            tabIndex={0}
            role="img"
            aria-label="Encuadre de la foto. Las flechas la mueven."
            data-movible={crop.zoom > 1}
            onPointerDown={pointerDown}
            onPointerMove={pointerMove}
            onPointerUp={pointerEnd}
            onPointerCancel={pointerEnd}
            onKeyDown={keyDown}
          />
        )}
        {busy && <span className={styles.working}>Quitando fondo…</span>}
      </div>

      {recorte ? (
        <SegmentedControl
          label="Fondo de la foto"
          value={sinFondo ? 'sin' : 'con'}
          onChange={(option) => {
            window.clearTimeout(timer.current)
            onChange({ ...value, sinFondo: option === 'sin' })
          }}
          options={[{ value: 'sin', label: 'Sin fondo' }, { value: 'con', label: 'Con fondo' }]}
        />
      ) : (
        <Button variant="quiet" disabled={busy || !image} onClick={() => void cutOut(intensity)}>Quitar fondo</Button>
      )}

      {!showCut && (
        <label className={styles.range}>
          <span>Acercar</span>
          <input type="range" min="1" max="3" step="0.05" value={crop.zoom} disabled={busy} onChange={(event) => changeCrop(zoomAround(crop, Number(event.target.value)))} />
        </label>
      )}
      {(showCut || (tried && !recorte)) && (
        <label className={styles.range}>
          <span>Intensidad</span>
          <input type="range" min="5" max="100" step="5" value={intensity} disabled={busy} onChange={(event) => changeIntensity(Number(event.target.value))} />
        </label>
      )}
      {message && <p className={styles.message} role="status">{message}</p>}
    </section>
  )
}
