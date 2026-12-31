import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../../core/ui/Button'
import { LinkButton } from '../../core/ui/LinkButton'
import { Pill } from '../../core/ui/Pill'
import { Chaqueta } from '../../core/ui/illustrations'
import { CLIMA_LABELS, OCASION_LABELS, TIPO_LABELS } from './catalog'
import { ColorChoices } from './ColorChoices'
import { draftAfterSave, draftFromPrenda, emptyDraft, type PrendaDraft } from './draft'
import { sourceFromSaved } from './photos/editor'
import { PhotoEditor } from './photos/PhotoEditor'
import { finalPhoto, startPhoto, type PhotoState } from './photos/photoState'
import { preparePhotoSource, type PhotoSource } from './photos/photo'
import { createPrenda, updatePrenda, type PrendaInput } from './store'
import { CLIMAS, OCASIONES, TIPOS_PRENDA, type Clima, type Formalidad, type Ocasion, type Prenda } from './types'
import styles from './PrendaForm.module.css'

function toggle<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value]
}

/** "Agregar calzado" desde Outfit de hoy llega con los datos que ya se saben. */
function draftFromSearch(search: URLSearchParams): PrendaDraft {
  return {
    ...emptyDraft,
    tipo: TIPOS_PRENDA.find((tipo) => tipo === search.get('tipo')) ?? null,
    ocasiones: OCASIONES.filter((ocasion) => ocasion === search.get('ocasion')),
    climas: CLIMAS.filter((clima) => clima === search.get('clima')),
  }
}

/** Crea una prenda, o edita la que recibe. */
export function PrendaForm({ prenda }: { prenda?: Prenda }) {
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const savingRef = useRef(false)
  const [draft, setDraft] = useState(() => (prenda ? draftFromPrenda(prenda) : draftFromSearch(search)))
  const [photo, setPhoto] = useState<PhotoState | null>(null)
  const [photoVersion, setPhotoVersion] = useState(0)
  const [reading, setReading] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')

  async function openPhoto(read: () => Promise<PhotoSource>) {
    setReading(true)
    setError('')
    setStatus('')
    try {
      const source = await read()
      setPhoto(startPhoto(source))
      setPhotoVersion((version) => version + 1)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No pude leer esta foto. Prueba con otro archivo.')
    } finally {
      setReading(false)
    }
  }

  function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) void openPhoto(() => preparePhotoSource(file))
  }

  async function save(addAnother: boolean) {
    if (savingRef.current || photoBusy || reading) return
    const { nombre, tipo, color, ocasiones, climas, formalidad, nota, precio } = draft
    if (!photo && !prenda) {
      setError('Añade una foto para continuar.')
      return
    }
    if (!nombre.trim() || !tipo || !color || ocasiones.length === 0 || climas.length === 0 || !formalidad) {
      setError('Completa nombre, tipo, color, al menos una ocasión, un clima y la formalidad.')
      return
    }

    savingRef.current = true
    setSaving(true)
    setError('')
    setStatus('')
    try {
      const foto = photo ? await finalPhoto(photo) : { foto: prenda!.foto, fotoRecortada: prenda!.fotoRecortada }
      const input: PrendaInput = { ...foto, nombre: nombre.trim(), tipo, color, ocasiones, climas, formalidad, nota: nota.trim(), precio: Number(precio) || null }
      const saved = prenda ? await updatePrenda(prenda.id, input) : await createPrenda(input)
      if (addAnother) {
        setDraft(draftAfterSave(draft))
        setPhoto(null)
        setStatus(`${saved.nombre} quedó guardada. Ya puedes añadir otra.`)
        window.scrollTo(0, 0)
      } else {
        navigate(`/armario/prenda/${saved.id}`, { replace: Boolean(prenda) })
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
        <h1>{prenda ? 'Editar prenda' : 'Nueva prenda'}</h1>
        <LinkButton to={prenda ? `/armario/prenda/${prenda.id}` : '/armario'} variant="quiet">Cancelar</LinkButton>
      </header>
      {status && <p className={styles.status} role="status">{status}</p>}

      <form className={styles.form} onSubmit={submit} noValidate>
        <section className={styles.photoSection} aria-label="Foto">
          {photo ? (
            <PhotoEditor key={photoVersion} value={photo} onBusyChange={setPhotoBusy} onChange={setPhoto} />
          ) : prenda ? (
            <img className={styles.savedPhoto} src={prenda.foto} alt={prenda.nombre} />
          ) : (
            <div className={styles.photoEmpty}>
              <Chaqueta />
              <p>Prenda estirada, fondo liso de un color distinto y buena luz.</p>
            </div>
          )}
          {reading && <progress className={styles.reading} aria-label="Leyendo la foto" />}
          <div className={styles.fileChoices}>
            <label className={styles.fileChoice}>
              <input type="file" accept="image/*" capture="environment" onChange={selectPhoto} disabled={reading || saving} />
              {photo || prenda ? 'Tomar otra' : 'Cámara'}
            </label>
            <label className={styles.fileChoice}>
              <input type="file" accept="image/*" onChange={selectPhoto} disabled={reading || saving} />
              Galería
            </label>
            {prenda && !photo && !prenda.fotoRecortada && (
              <Button variant="quiet" className={styles.adjust} disabled={reading} onClick={() => void openPhoto(() => sourceFromSaved(prenda.foto))}>Encuadrar o quitar fondo</Button>
            )}
          </div>
        </section>

        <div className={styles.textField}>
          <label htmlFor="garment-name">Nombre</label>
          <input
            id="garment-name"
            value={draft.nombre}
            aria-required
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
          <legend>Ocasiones <span className={styles.optional}>(una o varias)</span></legend>
          <div className={styles.pills}>
            {OCASIONES.map((ocasion) => (
              <Pill key={ocasion} active={draft.ocasiones.includes(ocasion)} onClick={() => setDraft((current) => ({ ...current, ocasiones: toggle<Ocasion>(current.ocasiones, ocasion) }))}>
                {OCASION_LABELS[ocasion]}
              </Pill>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.field}>
          <legend>Clima <span className={styles.optional}>(uno o varios)</span></legend>
          <div className={styles.pills}>
            {CLIMAS.map((clima) => (
              <Pill key={clima} active={draft.climas.includes(clima)} onClick={() => setDraft((current) => ({ ...current, climas: toggle<Clima>(current.climas, clima) }))}>
                {CLIMA_LABELS[clima]}
              </Pill>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.field}>
          <legend>Formalidad <span className={styles.optional}>(5 es lo más formal)</span></legend>
          <div className={styles.pills} role="group" aria-label="Formalidad de 1 a 5">
            {([1, 2, 3, 4, 5] as Formalidad[]).map((level) => (
              <Pill key={level} active={draft.formalidad === level} aria-label={`Formalidad ${level} de 5`} onClick={() => setDraft((current) => ({ ...current, formalidad: level }))}>
                {level}
              </Pill>
            ))}
          </div>
        </fieldset>

        <div className={styles.textField}>
          <label htmlFor="garment-price">Precio en pesos <span className={styles.optional}>(opcional, para ver el costo por uso)</span></label>
          <input
            id="garment-price"
            value={draft.precio && Number(draft.precio).toLocaleString('es-CO')}
            inputMode="numeric"
            autoComplete="off"
            placeholder="Ej. 80.000"
            onChange={(event) => {
              const precio = event.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 9)
              setDraft((current) => ({ ...current, precio }))
            }}
          />
        </div>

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

        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.saveActions}>
          {!prenda && <Button variant="quiet" disabled={saving || photoBusy} onClick={() => void save(true)}>Guardar y agregar otra</Button>}
          <Button type="submit" disabled={saving || photoBusy}>{saving ? 'Guardando…' : prenda ? 'Guardar cambios' : 'Guardar prenda'}</Button>
        </div>
      </form>
    </div>
  )
}
