import styles from '../Illustrations.module.css'

interface IllustrationProps {
  size?: number
  className?: string
}

export function ArmarioIllustration({ size = 200, className = '' }: IllustrationProps) {
  return (
    <svg
      className={`${styles.illustration} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Armario: chaqueta en gancho con pantalón y zapato"
    >
      <defs>
        <clipPath id="card-clip">
          <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" />
        </clipPath>
      </defs>

      {/* Fondo de la tarjeta */}
      <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="1.5" />

      {/* Gancho superior */}
      <path
        d="M100 25 L100 45 Q100 50 95 50 L55 50 Q50 50 50 45 L50 30"
        stroke="var(--app-armario)"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        fill="none"
      />

      {/* Chaqueta grande - recortada en el borde */}
      <g clip-path="url(#card-clip)">
        <path
          d="M65 55 L80 45 L135 45 L125 55 L125 125 Q125 135 115 140 L90 140 L90 155 Q90 165 80 165 L70 165 Q60 165 60 155 L60 140 L35 140 Q25 140 25 135 L25 55 Z"
          fill="var(--app-armario)"
          opacity="0.9"
        />
        {/* Detalles chaqueta */}
        <path
          d="M65 70 L125 70"
          stroke="var(--superficie)"
          stroke-width="1.5"
          stroke-linecap="round"
          opacity="0.7"
        />
        <path
          d="M65 95 L125 95"
          stroke="var(--superficie)"
          stroke-width="1.5"
          stroke-linecap="round"
          opacity="0.7"
        />
        {/* Bolsillos */}
        <rect x="45" y="105" width="18" height="22" rx="2" fill="var(--app-armario)" opacity="0.7" />
        <rect x="127" y="105" width="18" height="22" rx="2" fill="var(--app-armario)" opacity="0.7" />
      </g>

      {/* Pantalón - círculo pequeño izquierda */}
      <circle cx="50" cy="170" r="22" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="1.5" />
      <path
        d="M38 165 L42 185 L58 185 L52 165 Z"
        fill="var(--texto-suave)"
        opacity="0.6"
      />

      {/* Zapato - círculo pequeño derecha */}
      <circle cx="150" cy="170" r="22" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="1.5" />
      <path
        d="M138 175 L162 175 L158 185 L142 185 Z"
        fill="var(--texto-suave)"
        opacity="0.6"
      />
      <path
        d="M145 172 L155 172"
        stroke="var(--texto)"
        stroke-width="1.5"
        stroke-linecap="round"
        opacity="0.4"
      />
    </svg>
  )
}