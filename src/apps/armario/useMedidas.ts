import { useEffect, useState } from 'react'
import { medirAlfa, type Medida } from './maniqui'
import type { Prenda } from './types'

const LADO = 160
/** Por foto: si cambia la foto, se mide de nuevo. */
const medidas = new Map<string, Medida | null>()

async function medir(foto: string): Promise<Medida | null> {
  const image = new Image()
  image.src = foto
  await image.decode()
  const escala = LADO / Math.max(image.naturalWidth, image.naturalHeight)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.naturalWidth * escala))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * escala))
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return null
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
  return medirAlfa(data.filter((_, index) => index % 4 === 3), canvas.width, canvas.height)
}

/** Medidas de cada prenda sin fondo. Falta la que aún se mide; null si la foto no se pudo leer. */
export function useMedidas(prendas: Prenda[]): Map<string, Medida | null> {
  const [, refrescar] = useState(0)
  const key = prendas.map((prenda) => `${prenda.id}:${prenda.foto.length}`).join()

  useEffect(() => {
    let active = true
    const pendientes = prendas.filter((prenda) => !medidas.has(prenda.foto))
    void Promise.all(pendientes.map(async ({ foto }) => { medidas.set(foto, await medir(foto).catch(() => null)) }))
      .then(() => { if (active && pendientes.length > 0) refrescar((version) => version + 1) })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- la clave ya resume las prendas
  }, [key])

  return new Map(prendas.flatMap((prenda) => (medidas.has(prenda.foto) ? [[prenda.id, medidas.get(prenda.foto) ?? null] as const] : [])))
}
