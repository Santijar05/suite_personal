import type { CSSProperties } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ArmarioPage } from './ArmarioPage'
import { DetallePrendaPage } from './DetallePrendaPage'
import { EditarPrendaPage } from './EditarPrendaPage'
import { PrendaForm } from './PrendaForm'

export function ArmarioApp() {
  return (
    <div style={{ '--color-app': 'var(--app-armario)' } as CSSProperties}>
      <Routes>
        <Route index element={<ArmarioPage />} />
        <Route path="nueva" element={<PrendaForm />} />
        <Route path="prenda/:id" element={<DetallePrendaPage />} />
        <Route path="prenda/:id/editar" element={<EditarPrendaPage />} />
        <Route path="*" element={<Navigate to="/armario" replace />} />
      </Routes>
    </div>
  )
}
