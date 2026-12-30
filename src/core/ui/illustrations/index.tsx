import type { SVGProps } from 'react'
import styles from './illustrations.module.css'

// Todas son decorativas: el nombre de la app va siempre como texto al lado.
// El color sale de --color-app, que define quien las usa.
type Props = Omit<SVGProps<SVGSVGElement>, 'viewBox'>

function Svg({ className = '', viewBox, ...props }: SVGProps<SVGSVGElement>) {
  return <svg viewBox={viewBox} className={`${styles.svg} ${className}`} aria-hidden="true" focusable="false" {...props} />
}

export function Chaqueta(props: Props) {
  return (
    <Svg viewBox="0 0 240 280" {...props}>
      <path className={styles.trazo} d="M120 46V34c0-7 11-8 11-18a11 11 0 0 0-22 0" />
      {/* Mangas */}
      <path className={styles.sombra} d="M66 62C46 70 39 84 35 108L16 218c-1 6 2 9 7 10l24 4c6 1 9-1 10-7l19-103Z" />
      <path className={styles.sombra} d="M174 62c20 8 27 22 31 46l19 110c1 6-2 9-7 10l-24 4c-6 1-9-1-10-7l-19-103Z" />
      <path className={styles.costura} d="m19 208 37 7M221 208l-37 7" />
      {/* Interior del cuello y cuerpo */}
      <path className={styles.sombra} d="M92 48h56l-28 48Z" />
      <path className={styles.base} d="M92 48 66 62c-6 20-4 40 2 60l-4 132c0 5 2 8 7 8h98c5 0 7-3 7-8l-4-132c6-20 8-40 2-60l-26-14-28 42Z" />
      {/* Cuello */}
      <path className={styles.luz} d="M92 46c-4 3-8 8-10 14l22 34 16-8Z" />
      <path className={styles.luz} d="M148 46c4 3 8 8 10 14l-22 34-16-8Z" />
      <path className={styles.costura} d="M92 46c-4 3-8 8-10 14l22 34 16-8ZM148 46c4 3 8 8 10 14l-22 34-16-8Z" />
      {/* Cierre, bolsillos y costuras */}
      <path className={styles.costura} d="M124 88v174M69 122l3-14M171 122l-3-14" />
      <path className={styles.puntada} d="M117 96v158M70 250h100" />
      <g className={styles.costura}>
        <path d="M78 116h30v34H78zM78 116h30v9l-15 6-15-6ZM133 116h30v34h-30zM133 116h30v9l-15 6-15-6Z" />
        <path d="M76 188h34v46H76zM131 188h34v46h-34z" />
      </g>
      <g className={styles.luz}>
        {[106, 138, 170, 202, 234].map((y) => <circle key={y} cx="129" cy={y} r="2.6" />)}
      </g>
    </Svg>
  )
}

export function Pantalon(props: Props) {
  return (
    <Svg viewBox="0 0 64 64" {...props}>
      <path className={styles.tinta} d="M21 9h22l5 45c0 1-1 2-2 2H36c-1 0-2-1-2-2l-2-27-2 27c0 1-1 2-2 2H18c-1 0-2-1-2-2Z" />
      <path d="M20.5 14h23M32 14v11" fill="none" stroke="var(--superficie)" strokeWidth="1.2" />
      <path d="M22 15c0 4-1 6-3 7M42 15c0 4 1 6 3 7" fill="none" stroke="var(--superficie)" strokeWidth="1" />
    </Svg>
  )
}

export function Zapato(props: Props) {
  return (
    <Svg viewBox="0 0 64 64" {...props}>
      <path className={styles.papel} d="M9 23c5 3 11 2 15-3 2-2 4-2 6 0l9 9c3 3 7 4 11 5 4 1 6 4 6 8H9Z" stroke="var(--texto)" strokeWidth="2" strokeLinejoin="round" />
      <path className={styles.base} d="M9 23c3 2 6 2 9 1v18H9Z" />
      <path className={styles.tinta} d="M7 42h50v3c0 2-2 4-4 4H11c-2 0-4-2-4-4Z" />
      <path d="m27 27 5-4M31 31l5-4M35 35l5-4" fill="none" stroke="var(--texto)" strokeWidth="2" strokeLinecap="round" />
    </Svg>
  )
}

export function Anillo(props: Props) {
  return (
    <Svg viewBox="0 0 200 200" {...props}>
      <g className={styles.tenue}>
        {Array.from({ length: 60 }, (_, i) => (
          <path key={i} d={i % 5 === 0 ? 'M100 8v14' : 'M100 8v7'} transform={`rotate(${i * 6} 100 100)`} />
        ))}
      </g>
      <circle className={styles.tenue} cx="100" cy="100" r="66" strokeWidth="14" />
      <circle className={styles.color} cx="100" cy="100" r="66" style={{ strokeWidth: 14 }} pathLength="100" strokeDasharray="68 100" transform="rotate(-90 100 100)" />
      <path className={styles.trazo} d="M100 100V64M100 100l22 13" style={{ strokeWidth: 4 }} />
      <circle cx="100" cy="100" r="5" fill="currentColor" />
    </Svg>
  )
}

export function Balanza(props: Props) {
  return (
    <Svg viewBox="0 0 160 110" {...props}>
      <path className={styles.trazo} d="M14 74 146 58" style={{ strokeWidth: 3 }} />
      <path d="m80 68 16 32H64Z" fill="currentColor" />
      <circle className={styles.base} cx="38" cy="44" r="26" />
      <circle className={styles.costura} cx="38" cy="44" r="19" />
      <circle className={styles.luz} cx="124" cy="45" r="15" />
      <circle className={styles.costura} cx="124" cy="45" r="10" />
      <circle className={styles.base} cx="122" cy="17" r="12" />
      <circle className={styles.costura} cx="122" cy="17" r="7.5" />
    </Svg>
  )
}

export function Orbitas(props: Props) {
  return (
    <Svg viewBox="0 0 200 200" {...props}>
      {[34, 62, 92].map((r) => <circle key={r} className={styles.tenue} cx="100" cy="100" r={r} />)}
      <circle cx="100" cy="100" r="11" fill="currentColor" />
      <circle className={styles.base} cx="74" cy="122" r="9" />
      <circle className={styles.base} cx="146" cy="142" r="11" />
      <circle className={styles.luz} cx="51" cy="62" r="8" />
      <circle className={styles.base} cx="22" cy="150" r="7" opacity="0.6" />
      <circle className={styles.base} cx="158" cy="29" r="9" opacity="0.6" />
    </Svg>
  )
}

function onda(amplitud: number, ciclos: number, fase: number) {
  const puntos = Array.from({ length: 81 }, (_, i) => {
    const x = i / 80
    const envolvente = Math.sin(Math.PI * x)
    return `${(x * 320).toFixed(1)} ${(60 + amplitud * envolvente * Math.sin(2 * Math.PI * ciclos * x + fase)).toFixed(1)}`
  })
  return `M${puntos.join('L')}`
}

const ONDAS = Array.from({ length: 9 }, (_, i) => onda(50 - i * 10, 2.5, i * 0.12))

export function Ondas(props: Props) {
  return (
    <Svg viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice" {...props}>
      {ONDAS.map((d, i) => (
        <path key={d} className={i < 3 ? styles.color : styles.trazo} d={d} style={{ strokeWidth: i < 3 ? 3 : 1.5 }} opacity={i < 3 ? 1 - i * 0.2 : 0.45} />
      ))}
    </Svg>
  )
}
