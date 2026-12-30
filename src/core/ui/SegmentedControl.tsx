import styles from './SegmentedControl.module.css'

export interface SegmentedControlProps {
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
  ariaLabel: string
  className?: string
}

export function SegmentedControl({ options, value, onChange, ariaLabel, className = '' }: SegmentedControlProps) {
  return (
    <fieldset className={`${styles.fieldset} ${className}`} aria-label={ariaLabel}>
      <legend className={styles.legend}>{ariaLabel}</legend>
      <div className={styles.segmentedControl} role="radiogroup" aria-label={ariaLabel}>
        {options.map((option) => (
          <label key={option.value} className={`${styles.option} ${value === option.value ? styles.active : ''}`}>
            <input
              type="radio"
              name={ariaLabel}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className={styles.input}
            />
            <span className={styles.label}>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}