import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../core/ui/Button'
import { LinkButton } from '../../core/ui/LinkButton'
import { Pill } from '../../core/ui/Pill'
import { Chaqueta } from '../../core/ui/illustrations'
import { CLIMA_LABELS, OCASION_LABELS, TIPO_LABELS } from './catalog'
import { ColorChoices } from './ColorChoices'
import { draftAfterSave, emptyDraft } from './draft'
import { PhotoEditor } from './photos/PhotoEditor'
import { preparePhotoSource, type EncodedPhoto, type PhotoSource } from './photos/photo'
import { createPrenda } from './store'
import { CLIMAS, OCASIONES, TIPOS_PRENDA, type Clima, type Formalidad, type Ocasion } from './types'
import styles from './NuevaPrendaPage.module.css'

function toggle<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value]
}

export function NuevaPrendaPage() {
  const navigate = useNavigate()
  const savingRef = useRef(false)
  const [draft, setDraft] = useState(emptyDraft)
  const [source, setSource] = useState<PhotoSource | null>(null)
  const [sourceVersion, setSourceVersion] = useState(0)
  const [photo, setPhoto] = useState<EncodedPhoto | null>(null)
  const [fotoRecortada, setFotoRecortada] = useState(false)
  const [reading, setReading] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')

  async function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setReading(true)
    setError('')
    setStatus('')
    try {
      const prepared = await preparePhotoSource(file)
      setSource(prepared)
      setSourceVersion((version) => version + 1)
      setPhoto(null)
      setFotoRecortada(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No pude leer esta foto. Prueba con otro archivo.')
    } finally {
      setReading(false)
    }
  }

  function validationError(): string {
    if (!source) return 'Añade una foto para continuar.'
    if (!photo) return 'Aplica el encuadre 4:5 para dejar la foto lista.'
    if (!draft.nombre.trim() || !draft.tipo || !draft.color || draft.ocasiones.length === 0 || draft.climas.length === 0 || !draft.formalidad) {
      return 'Completa nombre, tipo, color, al menos una ocasión, un clima y la formalidad.'
    }
    return ''
  }

  async function save(addAnother: boolean) {
    if (savingRef.current || photoBusy) return
    const invalid = validationError()
    if (invalid) {
      setError(invalid)
      return
    }
    if (!photo || !draft.tipo || !draft.color || !draft.formalidad) return

    savingRef.current = true
    setSaving(true)
    setError('')
    setStatus('')
    try {
      const saved = await createPrenda({
        foto: photo.dataUrl,
        fotoRecortada,
        nombre: draft.nombre.trim(),
        tipo: draft.tipo,
        color: draft.color,
        ocasiones: draft.ocasiones,
        climas: draft.climas,
        formalidad: draft.formalidad,
        nota: draft.nota.trim(),
      })
      if (addAnother) {
        setDraft(draftAfterSave(draft))
        setSource(null)
        setPhoto(null)
        setFotoRecortada(false)
        setStatus(`${saved.nombre} quedó guardada. Ya puedes añadir otra.`)
        window.scrollTo(0, 0)
      } else {
        navigate(`/armario/prenda/${saved.id}`)
      }
    } catch {
      setError('No pude guardar la prenda. Tus datos siguen aquí; inténtalo de nuevo.')
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void save(false)
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <LinkButton to="/armario" variant="quiet">Volver</LinkButton>
        <div>
          <p className={styles.eyebrow}>Una pieza a la vez</p>
          <h1>Nueva prenda</h1>
        </div>
      </header>

      <form className={styles.form} onSubmit={submit}>
        <section className={styles.photoSection} aria-labelledby="photo-title">
          <div className={styles.sectionHeading}>
            <h2 id="photo-title">Foto</h2>
            <p>Prenda estirada, fondo liso de un color distinto y buena luz.</p>
          </div>
          <div className={styles.fileChoices}>
            <label className={styles.fileChoice}>
              <input type="file" accept="image/*" capture="environment" onChange={(event) => void selectPhoto(event)} disabled={reading} />
              Cámara
            </label>
            <label className={styles.fileChoice}>
              <input type="file" accept="image/*" onChange={(event) => void selectPhoto(event)} disabled={reading} />
              Galería
            </label>
          </div>
          {reading && <progress className={styles.reading} aria-label="Leyendo y reduciendo la foto" />}
          {!source && !reading && (
            <div className={styles.photoEmpty}>
              <Chaqueta />
              <p>La foto aparecerá aquí, ya reducida para no ocupar memoria de más.</p>
            </div>
          )}
          {source && (
            <PhotoEditor
              key={sourceVersion}
              source={source}
              onBusyChange={setPhotoBusy}
              onPhotoChange={(next, recortada) => {
                setPhoto(next)
                setFotoRecortada(recortada)
              }}
            />
          )}
        </section>

        <div className={styles.textField}>
          <label htmlFor="garment-name">Nombre</label>
          <input
            id="garment-name"
            value={draft.nombre}
            required
            maxLength={80}
            autoComplete="off"
            onChange={(event) => setDraft((current) => ({ ...current, nombre: event.target.value }))}
            placeholder="Ej. Camiseta azul de algodón"
          />
        </div>

        <fieldset className={styles.field}>
          <legend>Tipo</legend>
          <div className={styles.pills}>
            {TIPOS_PRENDA.map((tipo) => (
              <Pill key={tipo} active={draft.tipo === tipo} onClick={() => setDraft((current) => ({ ...current, tipo }))}>{TIPO_LABELS[tipo]}</Pill>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.field}>
          <legend>Color principal</legend>
          <ColorChoices value={draft.color} onChange={(color) => setDraft((current) => ({ ...current, color }))} />
        </fieldset>

        <fieldset className={styles.field}>
          <legend>Ocasiones</legend>
          <p className={styles.hint}>Puedes elegir varias.</p>
          <div className={styles.pills}>
            {OCASIONES.map((ocasion) => (
              <Pill key={ocasion} active={draft.ocasiones.includes(ocasion)} onClick={() => setDraft((current) => ({ ...current, ocasiones: toggle<Ocasion>(current.ocasiones, ocasion) }))}>
                {OCASION_LABELS[ocasion]}
              </Pill>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.field}>
          <legend>Clima</legend>
          <p className={styles.hint}>Puedes elegir varios.</p>
          <div className={styles.pills}>
            {CLIMAS.map((clima) => (
              <Pill key={clima} active={draft.climas.includes(clima)} onClick={() => setDraft((current) => ({ ...current, climas: toggle<Clima>(current.climas, clima) }))}>
                {CLIMA_LABELS[clima]}
              </Pill>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.field}>
          <legend>Formalidad</legend>
          <div className={styles.pills} role="group" aria-label="Formalidad de 1 a 5">
            {([1, 2, 3, 4, 5] as Formalidad[]).map((level) => (
              <Pill key={level} active={draft.formalidad === level} aria-label={`Formalidad ${level} de 5`} onClick={() => setDraft((current) => ({ ...current, formalidad: level }))}>
                {level}
              </Pill>
            ))}
          </div>
          <p className={styles.hint}>1 es muy informal; 5 es formal.</p>
        </fieldset>

        <div className={styles.textField}>
          <label htmlFor="garment-note">Nota <span className={styles.optional}>(opcional)</span></label>
          <textarea
            id="garment-note"
            value={draft.nota}
            rows={3}
            maxLength={500}
            onChange={(event) => setDraft((current) => ({ ...current, nota: event.target.value }))}
            placeholder="Tejido, cuidado, talla o algo que quieras recordar"
          />
        </div>

        {error && <p className={styles.error} role="alert">{error} Los datos que escribiste se conservan.</p>}
        {status && <p className={styles.status} role="status">{status}</p>}
        <div className={styles.saveActions}>
          <Button variant="quiet" disabled={saving || photoBusy} onClick={() => void save(true)}>Guardar y agregar otra</Button>
          <Button type="submit" disabled={saving || photoBusy}>{saving ? 'Guardando…' : 'Guardar prenda'}</Button>
        </div>
      </form>
    </div>
  )
}
