import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { PrendaForm } from './PrendaForm'
import { getPrenda } from './store'
import type { Prenda } from './types'

export function EditarPrendaPage() {
  const { id = '' } = useParams()
  const [prenda, setPrenda] = useState<Prenda | null | undefined>(undefined)

  useEffect(() => {
    let active = true
    void getPrenda(id).then((record) => { if (active) setPrenda(record ?? null) })
    return () => { active = false }
  }, [id])

  if (prenda === undefined) return <h1>Editar prenda</h1>
  if (prenda === null) return <Navigate to={`/armario/prenda/${id}`} replace />
  return <PrendaForm key={prenda.id} prenda={prenda} />
}
