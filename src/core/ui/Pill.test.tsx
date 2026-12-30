import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import styles from './Pill.module.css'
import { Pill } from './Pill'

describe('Pill', () => {
  it('renders with inactive variant by default', () => {
    render(<Pill colorToken="--app-armario">Armario</Pill>)
    const pill = screen.getByText('Armario').closest('button, span, div')
    expect(pill).toBeInTheDocument()
    expect(pill).toHaveClass(styles.inactive)
  })

  it('applies active variant styles', () => {
    render(<Pill colorToken="--app-armario" variant="active">Armario</Pill>)
    const pill = screen.getByText('Armario').closest('button, span, div')
    expect(pill).toHaveClass(styles.active)
    expect(pill).toHaveStyle({ '--pill-color': 'var(--app-armario)' })
  })

  it('applies colorToken as inline CSS variable', () => {
    render(<Pill colorToken="--app-enfoque">Enfoque</Pill>)
    const pill = screen.getByText('Enfoque').closest('button, span, div')
    expect(pill).toHaveStyle({ '--pill-color': 'var(--app-enfoque)' })
  })
})