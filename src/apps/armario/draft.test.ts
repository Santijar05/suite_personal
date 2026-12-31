import { describe, expect, it } from 'vitest'
import { draftAfterSave, emptyDraft } from './draft'

describe('carga rápida de prendas', () => {
  it('Guardar y agregar otra conserva solo tipo, ocasiones, clima y formalidad', () => {
    const previous = {
      ...emptyDraft,
      nombre: 'Camiseta azul',
      tipo: 'superior' as const,
      color: 'azul' as const,
      ocasiones: ['casual' as const, 'universidad' as const],
      climas: ['calido' as const, 'templado' as const],
      formalidad: 2 as const,
      nota: 'No repetir esta nota',
      precio: '80000',
    }

    expect(draftAfterSave(previous)).toEqual({
      nombre: '',
      tipo: 'superior',
      color: null,
      ocasiones: ['casual', 'universidad'],
      climas: ['calido', 'templado'],
      formalidad: 2,
      nota: '',
      precio: '',
    })
  })
})
