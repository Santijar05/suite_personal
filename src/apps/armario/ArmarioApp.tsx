import type { CSSProperties } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { Secciones } from '../../core/ui/Secciones'
import { ArmarPage } from './ArmarPage'
import { ArmarioPage } from './ArmarioPage'
import { DetallePrendaPage } from './DetallePrendaPage'
import { EditarPrendaPage } from './EditarPrendaPage'
import { GuardadosPage } from './GuardadosPage'
import { HoyPage } from './HoyPage'
import { MaletaPage } from './MaletaPage'
import { PrendaForm } from './PrendaForm'
import { UsoPage } from './UsoPage'

const SECCIONES = [
  { to: '/armario/hoy', label: 'Hoy' },
  { to: '/armario', label: 'Prendas' },
  { to: '/armario/guardados', label: 'Guardados' },
  { to: '/armario/uso', label: 'Uso' },
]

export function ArmarioApp() {
  return (
    <div style={{ '--color-app': 'var(--app-armario)' } as CSSProperties}>
      <Routes>
        <Route element={<><Secciones label="Secciones del armario" items={SECCIONES} /><Outlet /></>}>
          <Route index element={<ArmarioPage />} />
          <Route path="hoy" element={<HoyPage />} />
          <Route path="guardados" element={<GuardadosPage />} />
          <Route path="uso" element={<UsoPage />} />
        </Route>
        <Route path="armar" element={<ArmarPage />} />
        <Route path="maleta" element={<MaletaPage />} />
        <Route path="nueva" element={<PrendaForm />} />
        <Route path="prenda/:id" element={<DetallePrendaPage />} />
        <Route path="prenda/:id/editar" element={<EditarPrendaPage />} />
        <Route path="*" element={<Navigate to="/armario" replace />} />
      </Routes>
    </div>
  )
}
