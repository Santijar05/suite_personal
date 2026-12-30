import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Button } from '../../../core/ui/Button'
import { getCropTransform, type Crop } from './geometry'
import { cropPhoto, cutOutPhoto, initialCrop, loadPhotoImage } from './editor'
import type { EncodedPhoto, PhotoSource } from './photo'
import styles from './PhotoEditor.module.css'

type PhotoEditorProps = {
  source: PhotoSource
  onPhotoChange: (photo: EncodedPhoto | null, recortada: boolean) => void
  onBusyChange: (busy: boolean) => void
}

type Drag = { pointerId: number; x: number; y: number; offsetX: number; offsetY: number }

export function PhotoEditor({ source, onPhotoChange, onBusyChange }: PhotoEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dragRef = useRef<Drag | null>(null)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [crop, setCrop] = useState<Crop>(() => initialCrop(source))
  const [original, setOriginal] = useState<EncodedPhoto | null>(null)
  const [cutPreview, setCutPreview] = useState<EncodedPhoto | null>(null)
  const [selected, setSelected] = useState<'original' | 'cut'>('original')
  const [intensity, setIntensity] = useState(45)
  const [busy, setBusy] = useState<'crop' | 'cut' | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    void loadPhotoImage(source.dataUrl).then((loaded) => {
      if (active) setImage(loaded)
    }).catch((reason: Error) => {
      if (active) setError(reason.message)
    })
    return () => { active = false }
  }, [source])

  useEffect(() => {
    onBusyChange(busy !== null)
  }, [busy, onBusyChange])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !image) return
    const context = canvas.getContext('2d')
    if (!context) return
    const transform = getCropTransform(source.width, source.height, crop)
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, transform.offsetX, transform.offsetY, transform.width, transform.height)
  }, [crop, image, source])

  function normalized(next: Crop): Crop {
    const transform = getCropTransform(source.width, source.height, next)
    return { zoom: transform.zoom, offsetX: transform.offsetX, offsetY: transform.offsetY }
  }

  function moveBy(deltaX: number, deltaY: number) {
    setCrop((current) => normalized({ ...current, offsetX: current.offsetX + deltaX, offsetY: current.offsetY + deltaY }))
  }

  function pointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (busy) return
    event.currentTarget.focus()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      offsetX: crop.offsetX,
      offsetY: crop.offsetY,
    }
  }

  function pointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current
    const canvas = canvasRef.current
    if (!drag || !canvas || drag.pointerId !== event.pointerId) return
    const bounds = canvas.getBoundingClientRect()
    const ratio = canvas.width / bounds.width
    setCrop(normalized({
      zoom: crop.zoom,
      offsetX: drag.offsetX + (event.clientX - drag.x) * ratio,
      offsetY: drag.offsetY + (event.clientY - drag.y) * ratio,
    }))
  }

  function pointerUp(event: PointerEvent<HTMLCanvasElement>) {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null
  }

  function keyDown(event: KeyboardEvent<HTMLCanvasElement>) {
    const step = event.shiftKey ? 40 : 12
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [step, 0],
      ArrowRight: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    }
    const move = moves[event.key]
    if (!move) return
    event.preventDefault()
    moveBy(...move)
  }

  async function applyCrop() {
    setBusy('crop')
    setError('')
    try {
      const result = await cropPhoto(source, crop)
      setOriginal(result)
      setCutPreview(null)
      setSelected('original')
      onPhotoChange(result, false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No pude aplicar el encuadre.')
    } finally {
      setBusy(null)
    }
  }

  async function removeBackground() {
    setBusy('cut')
    setError('')
    try {
      const base = original ?? await cropPhoto(source, crop)
      if (!original) {
        setOriginal(base)
        setSelected('original')
        onPhotoChange(base, false)
      }
      const result = await cutOutPhoto(base, intensity)
      setCutPreview(result)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No pude quitar el fondo. Puedes seguir con la original.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className={styles.editor} aria-label="Encuadre y recorte de la foto">
      <div className={styles.canvasFrame}>
        <canvas
          ref={canvasRef}
          width={800}
          height={1000}
          tabIndex={0}
          aria-label="Encuadre 4:5. Arrastra la foto o usa las flechas del teclado para moverla."
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerUp}
          onPointerCancel={pointerUp}
          onKeyDown={keyDown}
        />
      </div>
      <p className={styles.hint}>Proporción 4:5. Arrastra o usa las flechas; con Mayús se mueve más rápido.</p>
      <label className={styles.range} htmlFor="photo-zoom">
        <span>Zoom <strong>{crop.zoom.toFixed(1)}×</strong></span>
        <input
          id="photo-zoom"
          type="range"
          min="1"
          max="3"
          step="0.1"
          value={crop.zoom}
          disabled={busy !== null}
          onChange={(event) => {
            const zoom = Number(event.target.value)
            setCrop((current) => normalized({
              zoom,
              offsetX: current.offsetX * zoom / current.zoom,
              offsetY: current.offsetY * zoom / current.zoom,
            }))
          }}
        />
      </label>
      <div className={styles.actions}>
        <Button variant="quiet" disabled={busy !== null} onClick={() => void applyCrop()}>
          {busy === 'crop' ? 'Aplicando…' : original ? 'Actualizar encuadre' : 'Aplicar encuadre'}
        </Button>
      </div>

      <div className={styles.cutControls}>
        <div>
          <h2>Quitar fondo</h2>
          <p className={styles.hint}>Funciona mejor con un fondo liso de otro color. Con textura, puede quedar incompleto.</p>
        </div>
        <label className={styles.range} htmlFor="background-intensity">
          <span>Intensidad <strong>{intensity}</strong></span>
          <input
            id="background-intensity"
            type="range"
            min="5"
            max="100"
            step="5"
            value={intensity}
            disabled={busy !== null}
            onChange={(event) => setIntensity(Number(event.target.value))}
          />
        </label>
        <Button variant="quiet" disabled={busy !== null} onClick={() => void removeBackground()}>
          {busy === 'cut' ? 'Recortando…' : cutPreview ? 'Probar de nuevo' : 'Quitar fondo'}
        </Button>
        {busy === 'cut' && <progress className={styles.progress} aria-label="Procesando el recorte" />}
      </div>

      {cutPreview && (
        <div className={styles.preview}>
          <div className={styles.previewPhoto}>
            <img src={cutPreview.dataUrl} alt="Vista previa de la prenda con el fondo recortado" />
          </div>
          <p className={styles.hint}>Vista previa con transparencia · {Math.ceil(cutPreview.bytes / 1024)} KB guardados como data URL.</p>
          <div className={styles.actions}>
            <Button variant="quiet" onClick={() => {
              if (!original) return
              setSelected('original')
              onPhotoChange(original, false)
            }}>Usar original</Button>
            <Button variant="quiet" onClick={() => {
              setSelected('cut')
              onPhotoChange(cutPreview, true)
            }}>Usar recorte</Button>
          </div>
          <p className={styles.selection}>Selección para guardar: {selected === 'cut' ? 'foto recortada' : 'foto original'}.</p>
        </div>
      )}
      {original && !cutPreview && <p className={styles.selection}>Foto original lista · {Math.ceil(original.bytes / 1024)} KB como data URL.</p>}
      {error && <p className={styles.error} role="alert">{error} No perdiste los datos del formulario.</p>}
    </section>
  )
}
