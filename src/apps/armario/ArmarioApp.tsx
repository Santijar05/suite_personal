import { Navigate, Route, Routes } from 'react-router-dom'
import { ArmarioPage } from './ArmarioPage'
import { DetallePrendaPage } from './DetallePrendaPage'
import { NuevaPrendaPage } from './NuevaPrendaPage'

export function ArmarioApp() {
  return (
    <Routes>
      <Route index element={<ArmarioPage />} />
      <Route path="nueva" element={<NuevaPrendaPage />} />
      <Route path="prenda/:id" element={<DetallePrendaPage />} />
      <Route path="*" element={<Navigate to="/armario" replace />} />
    </Routes>
  )
}
