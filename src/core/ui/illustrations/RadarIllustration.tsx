import styles from '../Illustrations.module.css'

interface IllustrationProps {
  size?: number
  className?: string
}

export function RadarIllustration({ size = 200, className = '' }: IllustrationProps) {
  return (
    <svg
      className={`${styles.illustration} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Radar: órbitas con puntos"
    >
      <defs>
        <clipPath id="card-clip-radar">
          <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" />
        </clipPath>
      </defs>

      {/* Fondo de la tarjeta */}
      <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="1.5" />

      {/* Órbitas concéntricas */}
      <g stroke="var(--borde-fino)" stroke-width="1" fill="none">
        <circle cx="100" cy="100" r="15" />
        <circle cx="100" cy="100" r="40" />
        <circle cx="100" cy="100" r="65" />
        <circle cx="100" cy="100" r="85" />
      </g>

      {/* Ejes cardinales */}
      <g stroke="var(--borde-fino)" stroke-width="0.5" stroke-dasharray="4 4">
        <line x1="100" y1="15" x2="100" y2="185" />
        <line x1="15" y1="100" x2="185" y2="100" />
      </g>

      {/* Puntos en órbitas (simulando contactos) */}
      <g clip-path="url(#card-clip-radar)">
        {/* Órbita 1 - Cercanos */}
        <circle cx="100" cy="55" r="10" fill="var(--app-radar)" opacity="0.9" />
        <circle cx="130" cy="85" r="8" fill="var(--app-radar)" opacity="0.7" />
        <circle cx="85" cy="75" r="7" fill="var(--app-radar)" opacity="0.6" />

        {/* Órbita 2 - Próximos */}
        <circle cx="145" cy="110" r="9" fill="var(--app-radar)" opacity="0.5" />
        <circle cx="60" cy="120" r="7" fill="var(--app-radar)" opacity="0.4" />
        <circle cx="125" cy="45" r="6" fill="var(--app-radar)" opacity="0.5" />

        {/* Órbita 3 - Toca escribir */}
        <circle cx="155" cy="150" r="11" fill="var(--app-radar)" opacity="0.3" />
        <circle cx="40" cy="140" r="9" fill="var(--app-radar)" opacity="0.25" />
        <circle cx="165" cy="70" r="8" fill="var(--app-radar)" opacity="0.35" />

        {/* Órbita 4 - Lejanos */}
        <circle cx="170" cy="170" r="7" fill="var(--app-radar)" opacity="0.15" />
        <circle cx="30" cy="160" r="6" fill="var(--app-radar)" opacity="0.15" />
      </g>

      {/* Centro (tú) */}
      <circle cx="100" cy="100" r="14" fill="var(--app-radar)" opacity="0.2" />
      <circle cx="100" cy="100" r="6" fill="var(--app-radar)" />
      <circle cx="100" cy="100" r="3" fill="var(--superficie)" />

      {/* Pulso animado en centro */}
      <circle
        cx="100"
        cy="100"
        r="14"
        fill="none"
        stroke="var(--app-radar)"
        stroke-width="1.5"
        opacity="0.6"
        style={{ animation: 'pulse 2s ease-out infinite' }}
      />
      <circle
        cx="100"
        cy="100"
        r="22"
        fill="none"
        stroke="var(--app-radar)"
        stroke-width="1"
        opacity="0.4"
        style={{ animation: 'pulse 2s ease-out 0.5s infinite' }}
      />

      <style>{`
        @keyframes pulse {
          0% { r: 14; opacity: 0.6; }
          100% { r: 30; opacity: 0; }
        }
      `}</style>
    </svg>
  )
}