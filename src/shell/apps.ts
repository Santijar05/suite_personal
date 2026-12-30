import type { ComponentType } from 'react'
import { IconoAmbiente, IconoAjustes, IconoArmario, IconoEnfoque, IconoPrestamos, IconoRadar } from '../core/ui/icons'

type Destination = { label: string; path: string; color: string; Icon: ComponentType }

export const DESTINATIONS: Destination[] = [
  { label: 'Armario', path: '/armario', color: '--app-armario', Icon: IconoArmario },
  { label: 'Enfoque', path: '/enfoque', color: '--app-enfoque', Icon: IconoEnfoque },
  { label: 'Préstamos', path: '/prestamos', color: '--app-prestamos', Icon: IconoPrestamos },
  { label: 'Radar', path: '/radar', color: '--app-radar', Icon: IconoRadar },
  { label: 'Ambiente', path: '/ambiente', color: '--app-ambiente', Icon: IconoAmbiente },
  { label: 'Ajustes', path: '/ajustes', color: '--texto', Icon: IconoAjustes },
]
