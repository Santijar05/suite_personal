import type { CSSProperties } from 'react'
import { Pill } from '../../core/ui/Pill'
import { COLORES, colorPrenda } from './catalog'
import type { ColorPrenda } from './types'
import styles from './ColorChoices.module.css'

export function ColorSample({ color }: { color: ColorPrenda }) {
  const info = colorPrenda(color)
  return <span className={styles.sample} style={{ '--muestra': `var(${info.token})` } as CSSProperties} aria-hidden="true" />
}

type ColorChoicesProps = {
  value: ColorPrenda | null
  onChange: (color: ColorPrenda) => void
}

export function ColorChoices({ value, onChange }: ColorChoicesProps) {
  return (
    <div className={styles.choices}>
      {COLORES.map((color) => (
        <Pill key={color.id} active={value === color.id} className={styles.choice} onClick={() => onChange(color.id)}>
          <ColorSample color={color.id} />
          {color.nombre}
        </Pill>
      ))}
    </div>
  )
}
