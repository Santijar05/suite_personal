import styles from '../Illustrations.module.css'

interface IllustrationProps {
  size?: number
  className?: string
}

export function PrestamosIllustration({ size = 200, className = '' }: IllustrationProps) {
  return (
    <svg
      className={`${styles.illustration} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Préstamos: dos pesos en equilibrio"
    >
      <defs>
        <clipPath id="card-clip-prestamos">
          <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" />
        </clipPath>
      </defs>

      {/* Fondo de la tarjeta */}
      <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="1.5" />

      {/* Balanza central */}
      <g transform="translate(100, 100)">
        {/* Brazo de la balanza */}
        <line x1="-70" y1="0" x2="70" y2="0" stroke="var(--texto-suave)" stroke-width="2.5" stroke-linecap="round" />
        {/* Punto central */}
        <circle cx="0" cy="0" r="6" fill="var(--app-prestamos)" />
        {/* Soporte triangular */}
        <path d="M-15 20 L0 45 L15 20 Z" fill="var(--texto-suave)" opacity="0.3" />
        <circle cx="0" cy="45" r="4" fill="var(--texto-suave)" opacity="0.3" />
      </g>

      {/* Plato izquierdo (te deben) */}
      <g transform="translate(30, 30)">
        <circle cx="0" cy="0" r="35" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="2" />
        <path d="M-20 -5 L0 -30 L20 -5" stroke="var(--app-prestamos)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" />
        <text x="0" y="12" text-anchor="middle" font-family="var(--fuente-titulo)" font-size="20" font-weight="600" fill="var(--app-prestamos)">Te deben</text>
        <text x="0" y="35" text-anchor="middle" font-size="14" fill="var(--texto-suave)">$12,500</text>
      </g>

      {/* Plato derecho (debes) */}
      <g transform="translate(170, 30)">
        <circle cx="0" cy="0" r="35" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="2" />
        <path d="M-20 -5 L0 -30 L20 -5" stroke="var(--app-prestamos)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" />
        <text x="0" y="12" text-anchor="middle" font-family="var(--fuente-titulo)" font-size="20" font-weight="600" fill="var(--app-prestamos)">Debes</text>
        <text x="0" y="35" text-anchor="middle" font-size="14" fill="var(--texto-suave)">$3,200</text>
      </g>

      {/* Flechas de equilibrio */}
      <g stroke="var(--app-prestamos)" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.6">
        <path d="M70 85 Q100 70 130 85" />
        <path d="M70 115 Q100 130 130 115" />
      </g>

      {/* Punto de equilibrio central */}
      <circle cx="100" cy="100" r="8" fill="var(--app-prestamos)" opacity="0.2" />
      <circle cx="100" cy="100" r="3" fill="var(--app-prestamos)" />
    </svg>
  )
}