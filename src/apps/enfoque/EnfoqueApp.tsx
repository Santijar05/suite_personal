import type { CSSProperties } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Secciones } from '../../core/ui/Secciones'
import { HistorialPage } from './HistorialPage'
import { ProyectosPage } from './ProyectosPage'
import { TemporizadorPage } from './TemporizadorPage'

const SECCIONES = [
  { to: '/enfoque', label: 'Hoy' },
  { to: '/enfoque/historial', label: 'Historial' },
  { to: '/enfoque/proyectos', label: 'Proyectos' },
]

export function EnfoqueApp() {
  return (
    <div style={{ '--color-app': 'var(--app-enfoque)' } as CSSProperties}>
      <Secciones label="Secciones de enfoque" items={SECCIONES} />
      <Routes>
        <Route index element={<TemporizadorPage />} />
        <Route path="historial" element={<HistorialPage />} />
        <Route path="proyectos" element={<ProyectosPage />} />
        <Route path="*" element={<Navigate to="/enfoque" replace />} />
      </Routes>
    </div>
  )
}
