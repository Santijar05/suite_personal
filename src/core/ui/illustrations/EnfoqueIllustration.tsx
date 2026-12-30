import styles from '../Illustrations.module.css'

interface IllustrationProps {
  size?: number
  className?: string
}

export function EnfoqueIllustration({ size = 200, className = '' }: IllustrationProps) {
  return (
    <svg
      className={`${styles.illustration} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Enfoque: anillo de tiempo"
    >
      <defs>
        <clipPath id="card-clip-enfoque">
          <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" />
        </clipPath>
      </defs>

      {/* Fondo de la tarjeta */}
      <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="1.5" />

      {/* Anillo principal de tiempo */}
      <circle
        cx="100"
        cy="100"
        r="70"
        fill="none"
        stroke="var(--app-enfoque)"
        stroke-width="8"
        stroke-linecap="round"
        stroke-dasharray="300 140"
        transform="rotate(-90 100 100)"
        opacity="0.9"
      />

      {/* Anillo secundario (progreso) */}
      <circle
        cx="100"
        cy="100"
        r="55"
        fill="none"
        stroke="var(--app-enfoque)"
        stroke-width="4"
        stroke-linecap="round"
        stroke-dasharray="200 150"
        transform="rotate(-90 100 100)"
        opacity="0.5"
      />

      {/* Centro con tiempo */}
      <g clip-path="url(#card-clip-enfoque)">
        <circle cx="100" cy="100" r="45" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="1" />
        <text x="100" y="105" text-anchor="middle" font-family="var(--fuente-titulo)" font-size="28" font-weight="600" fill="var(--texto)">25:00</text>
      </g>

      {/* Marcas de minutos en el borde */}
      <g stroke="var(--app-enfoque)" stroke-width="2" stroke-linecap="round">
        {Array.from({ length: 12 }, (_, i) => (
          <line
            key={i}
            x1="100"
            y1={i % 3 === 0 ? 20 : 25}
            x2="100"
            y2={i % 3 === 0 ? 12 : 30}
            transform={`rotate(${i * 30} 100 100)`}
            stroke-width={i % 3 === 0 ? 2.5 : 1.5}
            opacity={i % 3 === 0 ? 0.8 : 0.4}
          />
        ))}
      </g>

      {/* Punto central */}
      <circle cx="100" cy="100" r="4" fill="var(--app-enfoque)" />
    </svg>
  )
}