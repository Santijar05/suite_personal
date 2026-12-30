import { useId, type ReactNode } from 'react'
import styles from './ui.module.css'

type SegmentedControlProps<T extends string> = {
  label: string
  options: { value: T; label: string; icon?: ReactNode }[]
  value: T
  onChange: (value: T) => void
}

export function SegmentedControl<T extends string>({ label, options, value, onChange }: SegmentedControlProps<T>) {
  const name = useId()
  return (
    <fieldset className={styles.segmented}>
      <legend className="visually-hidden">{label}</legend>
      {options.map((option) => (
        <label key={option.value} className={styles.segment}>
          <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} className="visually-hidden" />
          <span>{option.icon ? <>{option.icon}<b className="visually-hidden">{option.label}</b></> : option.label}</span>
        </label>
      ))}
    </fieldset>
  )
}
