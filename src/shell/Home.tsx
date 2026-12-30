import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { db } from '../core/db'
import { ContentCard } from '../core/ui/ContentCard'
import { SuiteMonograma } from '../core/ui/Illustrations'
import styles from './shell.module.css'

const apps = [
  { name: 'Armario', path: '/armario', colorToken: '--app-armario', illustration: 'ArmarioIllustration', empty: 'Añade tu primera prenda' },
  { name: 'Enfoque', path: '/enfoque', colorToken: '--app-enfoque', illustration: 'EnfoqueIllustration', empty: 'Inicia tu primera sesión' },
  { name: 'Préstamos', path: '/prestamos', colorToken: '--app-prestamos', illustration: 'PrestamosIllustration', empty: 'Registra tu primer préstamo' },
  { name: 'Radar', path: '/radar', colorToken: '--app-radar', illustration: 'RadarIllustration', empty: 'Añade a tu primer amigo' },
  { name: 'Ambiente', path: '/ambiente', colorToken: '--app-ambiente', illustration: 'AmbienteIllustration', empty: 'Crea tu primera mezcla' },
]

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Buenos días'
  if (hour < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

function getTodayDate(): string {
  return new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
}

function hasAnyData(): Promise<boolean> {
  return db.ajustes.get('ajustes').then((settings) => {
    if (!settings?.ultimaFechaRespaldo) return false
    return db.transaction('r', db.tables, async () => {
      const counts = await Promise.all(
        ['prendas', 'outfits', 'proyectos', 'sesiones', 'prestamos', 'amigos', 'contactos', 'mezclas'].map((table) =>
          db.table(table).count()
        )
      )
      return counts.some((c) => c > 0)
    })
  })
}

export function Home() {
  const [backupStatus, setBackupStatus] = useState<'never' | 'stale' | null>(null)
  const [showBackupNotice, setShowBackupNotice] = useState(false)
  const [animated, setAnimated] = useState(false)

  useEffect(() => {
    const hasAnimated = sessionStorage.getItem('homeAnimated')
    if (!hasAnimated) {
      setAnimated(true)
      sessionStorage.setItem('homeAnimated', 'true')
      setTimeout(() => setAnimated(false), 500)
    }

    void db.ajustes.get('ajustes').then((settings) => {
      const hasData = settings?.ultimaFechaRespaldo
      const stale = settings?.ultimaFechaRespaldo && Date.now() - settings.ultimaFechaRespaldo > 14 * 24 * 60 * 60 * 1000
      const status = !hasData ? 'never' : stale ? 'stale' : null
      setBackupStatus(status)
      void hasAnyData().then((hasData) => {
        setShowBackupNotice(status !== null && hasData)
      })
    })
  }, [])

  const delayStyles = (index: number) => ({
    animationDelay: `${index * 50}ms` as string,
    animationFillMode: 'both' as const,
  })

  return (
    <>
      <header className={styles.header} style={animated ? delayStyles(0) : { opacity: 0, animation: 'none' }}>
        <div className={styles.headerLeft}>
          <SuiteMonograma size={40} className={styles.monograma} />
          <div className={styles.greeting}>
            <time dateTime={new Date().toISOString().split('T')[0]} className={styles.date}>
              {getTodayDate()}
            </time>
            <p className={styles.greetingText}>{getGreeting()}</p>
          </div>
        </div>
      </header>

      {showBackupNotice && (
        <div className={styles.backupNotice} role="status" aria-live="polite" style={animated ? delayStyles(1) : { opacity: 0, animation: 'none' }}>
          {backupStatus === 'never'
            ? 'Aún no has guardado un respaldo.'
            : 'Hace más de 14 días que no guardas un respaldo.'}
          <Link to="/ajustes" className={styles.backupLink}>Guardar ahora</Link>
        </div>
      )}

      <section aria-labelledby="apps-heading" style={animated ? delayStyles(2) : { opacity: 0, animation: 'none' }}>
        <h2 id="apps-heading" className="visually-hidden">Tus apps</h2>
        <div className={styles.appGrid}>
          {/* Tarjeta principal: Armario - ancho completo */}
          <ContentCard className={styles.mainCard} hoverable>
            <Link to="/armario" className={styles.mainCardLink}>
              <div className={styles.mainCardContent}>
                <div className={styles.mainCardIllustration}>
                  <svg
                    className="illustration"
                    viewBox="0 0 200 200"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    role="img"
                    aria-label="Armario: chaqueta en gancho con pantalón y zapato"
                  >
                    <defs>
                      <clipPath id="home-armario-clip">
                        <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" />
                      </clipPath>
                    </defs>
                    <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="1.5" />
                    <path
                      d="M100 25 L100 45 Q100 50 95 50 L55 50 Q50 50 50 45 L50 30"
                      stroke="var(--app-armario)"
                      stroke-width="2.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      fill="none"
                    />
                    <g clip-path="url(#home-armario-clip)">
                      <path
                        d="M65 55 L80 45 L135 45 L125 55 L125 125 Q125 135 115 140 L90 140 L90 155 Q90 165 80 165 L70 165 Q60 165 60 155 L60 140 L35 140 Q25 140 25 135 L25 55 Z"
                        fill="var(--app-armario)"
                        opacity="0.9"
                      />
                      <path d="M65 70 L125 70" stroke="var(--superficie)" stroke-width="1.5" stroke-linecap="round" opacity="0.7" />
                      <path d="M65 95 L125 95" stroke="var(--superficie)" stroke-width="1.5" stroke-linecap="round" opacity="0.7" />
                      <rect x="45" y="105" width="18" height="22" rx="2" fill="var(--app-armario)" opacity="0.7" />
                      <rect x="127" y="105" width="18" height="22" rx="2" fill="var(--app-armario)" opacity="0.7" />
                    </g>
                    <circle cx="50" cy="170" r="22" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="1.5" />
                    <path d="M38 165 L42 185 L58 185 L52 165 Z" fill="var(--texto-suave)" opacity="0.6" />
                    <circle cx="150" cy="170" r="22" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="1.5" />
                    <path d="M138 175 L162 175 L158 185 L142 185 Z" fill="var(--texto-suave)" opacity="0.6" />
                    <path d="M145 172 L155 172" stroke="var(--texto)" stroke-width="1.5" stroke-linecap="round" opacity="0.4" />
                  </svg>
                </div>
                <div className={styles.mainCardInfo}>
                  <h2 className={styles.mainCardTitle}>Armario</h2>
                  <p className={styles.mainCardDescription}>Tu outfit de hoy espera aquí.</p>
                </div>
              </div>
            </Link>
          </ContentCard>

          {/* 4 tarjetas secundarias en grid 2 columnas */}
          {apps.slice(1).map((app, index) => (
            <ContentCard key={app.path} hoverable style={delayStyles(index + 3)}>
              <Link to={app.path} className={styles.secondaryCardLink}>
                <div className={styles.secondaryCardIconWrapper}>
                  <svg
                    className="illustration"
                    viewBox="0 0 200 200"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    role="img"
                    aria-label={`${app.name}: ${app.empty}`}
                  >
                    {app.name === 'Enfoque' && (
                      <>
                        <defs>
                          <clipPath id="home-enfoque-clip">
                            <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" />
                          </clipPath>
                        </defs>
                        <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="1.5" />
                        <circle cx="100" cy="100" r="70" fill="none" stroke="var(--app-enfoque)" stroke-width="8" stroke-linecap="round" stroke-dasharray="300 140" transform="rotate(-90 100 100)" opacity="0.9" />
                        <circle cx="100" cy="100" r="55" fill="none" stroke="var(--app-enfoque)" stroke-width="4" stroke-linecap="round" stroke-dasharray="200 150" transform="rotate(-90 100 100)" opacity="0.5" />
                        <g clip-path="url(#home-enfoque-clip)">
                          <circle cx="100" cy="100" r="45" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="1" />
                          <text x="100" y="105" text-anchor="middle" font-family="var(--fuente-titulo)" font-size="28" font-weight="600" fill="var(--texto)">25:00</text>
                        </g>
                        <circle cx="100" cy="100" r="4" fill="var(--app-enfoque)" />
                      </>
                    )}
                    {app.name === 'Préstamos' && (
                      <>
                        <defs>
                          <clipPath id="home-prestamos-clip">
                            <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" />
                          </clipPath>
                        </defs>
                        <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="1.5" />
                        <g transform="translate(100, 100)">
                          <line x1="-70" y1="0" x2="70" y2="0" stroke="var(--texto-suave)" stroke-width="2.5" stroke-linecap="round" />
                          <circle cx="0" cy="0" r="6" fill="var(--app-prestamos)" />
                          <path d="M-15 20 L0 45 L15 20 Z" fill="var(--texto-suave)" opacity="0.3" />
                          <circle cx="0" cy="45" r="4" fill="var(--texto-suave)" opacity="0.3" />
                        </g>
                        <g transform="translate(30, 30)">
                          <circle cx="0" cy="0" r="35" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="2" />
                          <path d="M-20 -5 L0 -30 L20 -5" stroke="var(--app-prestamos)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" />
                        </g>
                        <g transform="translate(170, 30)">
                          <circle cx="0" cy="0" r="35" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="2" />
                          <path d="M-20 -5 L0 -30 L20 -5" stroke="var(--app-prestamos)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" />
                        </g>
                        <circle cx="100" cy="100" r="8" fill="var(--app-prestamos)" opacity="0.2" />
                        <circle cx="100" cy="100" r="3" fill="var(--app-prestamos)" />
                      </>
                    )}
                    {app.name === 'Radar' && (
                      <>
                        <defs>
                          <clipPath id="home-radar-clip">
                            <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" />
                          </clipPath>
                        </defs>
                        <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="1.5" />
                        <g stroke="var(--borde-fino)" stroke-width="1" fill="none">
                          <circle cx="100" cy="100" r="15" />
                          <circle cx="100" cy="100" r="40" />
                          <circle cx="100" cy="100" r="65" />
                          <circle cx="100" cy="100" r="85" />
                        </g>
                        <g stroke="var(--borde-fino)" stroke-width="0.5" stroke-dasharray="4 4">
                          <line x1="100" y1="15" x2="100" y2="185" />
                          <line x1="15" y1="100" x2="185" y2="100" />
                        </g>
                        <g clip-path="url(#home-radar-clip)">
                          <circle cx="100" cy="55" r="10" fill="var(--app-radar)" opacity="0.9" />
                          <circle cx="130" cy="85" r="8" fill="var(--app-radar)" opacity="0.7" />
                          <circle cx="85" cy="75" r="7" fill="var(--app-radar)" opacity="0.6" />
                          <circle cx="145" cy="110" r="9" fill="var(--app-radar)" opacity="0.5" />
                          <circle cx="60" cy="120" r="7" fill="var(--app-radar)" opacity="0.4" />
                          <circle cx="100" cy="100" r="14" fill="var(--app-radar)" opacity="0.2" />
                          <circle cx="100" cy="100" r="6" fill="var(--app-radar)" />
                          <circle cx="100" cy="100" r="3" fill="var(--superficie)" />
                        </g>
                      </>
                    )}
                    {app.name === 'Ambiente' && (
                      <>
                        <defs>
                          <clipPath id="home-ambiente-clip">
                            <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" />
                          </clipPath>
                          <linearGradient id="home-wave-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="var(--app-ambiente)" stop-opacity="0.8" />
                            <stop offset="50%" stop-color="var(--app-ambiente)" stop-opacity="0.4" />
                            <stop offset="100%" stop-color="var(--app-ambiente)" stop-opacity="0.1" />
                          </linearGradient>
                        </defs>
                        <rect x="10" y="10" width="180" height="180" rx="var(--radio-tarjeta, 16)" fill="var(--superficie)" stroke="var(--borde-fino)" stroke-width="1.5" />
                        <g clip-path="url(#home-ambiente-clip)" fill="url(#home-wave-gradient)">
                          <path d="M10 140 Q50 110 90 130 Q130 150 170 120 Q185 105 190 140 V190 H10 Z" opacity="0.3" style={{ animation: 'wave 4s ease-in-out infinite' }} />
                          <path d="M10 155 Q50 130 90 145 Q130 165 170 135 Q185 120 190 155 V190 H10 Z" opacity="0.5" style={{ animation: 'wave 4s ease-in-out infinite 0.5s' }} />
                          <path d="M10 170 Q50 150 90 160 Q130 175 170 150 Q185 135 190 170 V190 H10 Z" opacity="0.7" style={{ animation: 'wave 4s ease-in-out infinite 1s' }} />
                        </g>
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
                        `}</style>
                      </>
                    )}
                  </svg>
                </div>
                <div className={styles.secondaryCardInfo}>
                  <h3 className={styles.secondaryCardTitle}>{app.name}</h3>
                  <p className={styles.secondaryCardDescription}>{app.empty}</p>
                </div>
              </Link>
            </ContentCard>
          ))}
        </div>
      </section>
    </>
  )
}