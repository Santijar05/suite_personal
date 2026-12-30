import styles from '../Illustrations.module.css'

interface IllustrationProps {
  size?: number
  className?: string
}

export function SuiteMonograma({ size = 48, className = '' }: IllustrationProps) {
  return (
    <svg
      className={`${styles.monograma} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Suite personal"
    >
      <defs>
        <linearGradient id="monogram-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="var(--acento-enlace)" />
          <stop offset="100%" stop-color="var(--accion)" />
        </linearGradient>
      </defs>

      {/* Fondo redondeado */}
      <rect x="2" y="2" width="44" height="44" rx="10" fill="url(#monogram-gradient)" opacity="0.15" stroke="var(--borde-fino)" stroke-width="1" />

      {/* S entrelazada con P */}
      <path
        d="M28 14 Q18 14 18 24 Q18 34 28 34 Q34 34 34 26 Q34 18 26 14"
        stroke="url(#monogram-gradient)"
        stroke-width="3.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        fill="none"
      />
      <path
        d="M16 14 L16 34 M16 24 L28 24"
        stroke="url(#monogram-gradient)"
        stroke-width="3.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  )
}