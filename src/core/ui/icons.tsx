import type { ReactNode } from 'react'

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {children}
    </svg>
  )
}

export const IconoArmario = () => <Icon><path d="M12 9.5V8.2c0-.9 1.9-1.1 1.9-3a1.9 1.9 0 0 0-3.8 0M12 9.5l8.6 6.1c1.1.8.6 2.4-.8 2.4H4.2c-1.4 0-1.9-1.6-.8-2.4Z" /></Icon>
export const IconoEnfoque = () => <Icon><circle cx="12" cy="13.5" r="7.5" /><path d="M12 13.5V9.5M9.5 2.5h5M18.3 7.2l1.2-1.2" /></Icon>
export const IconoPrestamos = () => <Icon><path d="M4 8.5h15M15.5 5 19 8.5 15.5 12M20 15.5H5M8.5 12 5 15.5 8.5 19" /></Icon>
export const IconoRadar = () => <Icon><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /><circle cx="18.3" cy="5.7" r="2" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1" fill="currentColor" /></Icon>
export const IconoAmbiente = () => <Icon><path d="M3 10v4M7.5 6.5v11M12 3.5v17M16.5 7.5v9M21 10.5v3" /></Icon>
export const IconoAjustes = () => <Icon><path d="M3 7h9M18 7h3M3 17h3M12 17h9" /><circle cx="15" cy="7" r="2.8" /><circle cx="9" cy="17" r="2.8" /></Icon>
export const IconoCerrar = () => <Icon><path d="M6 6l12 12M18 6 6 18" /></Icon>
export const IconoFlecha = () => <Icon><path d="M5 12h14M13 6l6 6-6 6" /></Icon>
export const IconoFiltros = () => <Icon><path d="M4 7h16M7 12h10M10 17h4" /></Icon>
export const IconoCuadricula = () => <Icon><rect x="4" y="4" width="6.5" height="7" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="7" rx="1.5" /><rect x="4" y="14" width="6.5" height="6" rx="1.5" /><rect x="13.5" y="14" width="6.5" height="6" rx="1.5" /></Icon>
export const IconoPerchero = () => <Icon><path d="M3 5h18M7 5v3M17 5v3" /><rect x="4" y="8" width="6" height="11" rx="1.5" /><rect x="14" y="8" width="6" height="11" rx="1.5" /></Icon>
export const IconoManiqui = () => <Icon><circle cx="12" cy="5" r="2.5" /><path d="M6.5 14.5c0-3.3 2-5 5.5-5s5.5 1.7 5.5 5M9.5 13v8M14.5 13v8M12 17v4" /></Icon>
export const IconoLista = () => <Icon><path d="M9.5 6.5H20M9.5 12H20M9.5 17.5H20" /><path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" strokeWidth="2.8" /></Icon>
export const IconoCandado = ({ cerrado }: { cerrado: boolean }) => <Icon><rect x="5" y="11" width="14" height="9.5" rx="2.5" fill={cerrado ? 'currentColor' : 'none'} /><path d={cerrado ? 'M8 11V8a4 4 0 0 1 8 0v3' : 'M8 11V7.5a4 4 0 0 1 7.6-1.7'} /></Icon>
