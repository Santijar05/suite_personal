import styles from '../Illustrations.module.css'

interface IllustrationProps {
  size?: number
  className?: string
}

export function AmbienteIllustration({ size = 200, className = '' }: IllustrationProps) {
  return (
    <svg
      className={`${styles.illustration} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Ambiente: ondas que se superponen"
    >
      <defs>
        <clipPath id="card-clip-ambiente">
          <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" />
        </clipPath>
        <linearGradient id="wave-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="var(--app-ambiente)" stop-opacity="0.8" />
          <stop offset="50%" stop-color="var(--app-ambiente)" stop-opacity="0.4" />
          <stop offset="100%" stop-color="var(--app-ambiente)" stop-opacity="0.1" />
        </linearGradient>
      </defs>

      {/* Fondo de la tarjeta */}
      <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="1.5" />

      {/* Ondas superpuestas */}
      <g clip-path="url(#card-clip-ambiente)" fill="url(#wave-gradient)">
        <path
          d="M10 140 Q50 110 90 130 Q130 150 170 120 Q185 105 190 140 V190 H10 Z"
          opacity="0.3"
          style={{ animation: 'wave 4s ease-in-out infinite' }}
        />
        <path
          d="M10 155 Q50 130 90 145 Q130 165 170 135 Q185 120 190 155 V190 H10 Z"
          opacity="0.5"
          style={{ animation: 'wave 4s ease-in-out infinite 0.5s' }}
        />
        <path
          d="M10 170 Q50 150 90 160 Q130 175 170 150 Q185 135 190 170 V190 H10 Z"
          opacity="0.7"
          style={{ animation: 'wave 4s ease-in-out infinite 1s' }}
        />
      </g>

      {/* Partículas flotantes */}
      <g clip-path="url(#card-clip-ambiente)" fill="var(--app-ambiente)" opacity="0.6">
        <circle cx="30" cy="60" r="2" style={{ animation: 'float 3s ease-in-out infinite' }} />
        <circle cx="70" cy="40" r="1.5" style={{ animation: 'float 3s ease-in-out infinite 0.3s' }} />
        <circle cx="120" cy="35" r="2" style={{ animation: 'float 3s ease-in-out infinite 0.6s' }} />
        <circle cx="160" cy="55" r="1.5" style={{ animation: 'float 3s ease-in-out infinite 0.9s' }} />
        <circle cx="45" cy="180" r="2" style={{ animation: 'float 3s ease-in-out infinite 1.2s' }} />
        <circle cx="170" cy="165" r="1.5" style={{ animation: 'float 3s ease-in-out infinite 1.5s' }} />
      </g>

      {/* Botón de play central */}
      <g transform="translate(100, 100)">
        <circle cx="0" cy="0" r="32" fill="var(--app-ambiente)" opacity="0.2" />
        <circle cx="0" cy="0" r="24" fill="var(--app-ambiente)" opacity="0.4" />
        <path d="M-8 -14 L20 0 L-8 14 Z" fill="var(--superficie)" />
      </g>

      <style>{`
        @keyframes wave {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(-5px); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0); opacity: 0.6; }
          50% { transform: translateY(-8px); opacity: 0.3; }
        }
      `}</style>
    </svg>
  )
}