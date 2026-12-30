import type { CSSProperties } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { ArmarioPage } from './ArmarioPage'
import { DetallePrendaPage } from './DetallePrendaPage'
import { EditarPrendaPage } from './EditarPrendaPage'
import { GuardadosPage } from './GuardadosPage'
import { HoyPage } from './HoyPage'
import { PrendaForm } from './PrendaForm'
import { Secciones } from './Secciones'
import { UsoPage } from './UsoPage'

export function ArmarioApp() {
  return (
    <div style={{ '--color-app': 'var(--app-armario)' } as CSSProperties}>
      <Routes>
        <Route element={<><Secciones /><Outlet /></>}>
          <Route index element={<ArmarioPage />} />
          <Route path="hoy" element={<HoyPage />} />
          <Route path="guardados" element={<GuardadosPage />} />
          <Route path="uso" element={<UsoPage />} />
        </Route>
        <Route path="nueva" element={<PrendaForm />} />
        <Route path="prenda/:id" element={<DetallePrendaPage />} />
        <Route path="prenda/:id/editar" element={<EditarPrendaPage />} />
        <Route path="*" element={<Navigate to="/armario" replace />} />
      </Routes>
    </div>
  )
}
