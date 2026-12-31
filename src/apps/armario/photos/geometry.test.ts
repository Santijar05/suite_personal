import { describe, expect, it } from 'vitest'
import { centeredCrop, fitWithin, getCropTransform } from './geometry'

describe('geometría de fotos', () => {
  it('reduce el lado mayor a 2000 px antes de encuadrar y conserva la proporción', () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 2000, height: 1500 })
    expect(fitWithin(3000, 4000)).toEqual({ width: 1500, height: 2000 })
    expect(fitWithin(600, 900)).toEqual({ width: 600, height: 900 })
  })

  it('centra el encuadre 4:5 inicial sin deformar la foto', () => {
    const crop = centeredCrop(1000, 1000)
    const transform = getCropTransform(1000, 1000, crop)

    expect(transform).toEqual({
      zoom: 1,
      scale: 1,
      width: 1000,
      height: 1000,
      offsetX: -100,
      offsetY: 0,
    })
  })

  it('limita el desplazamiento para que el zoom nunca deje bordes vacíos', () => {
    const transform = getCropTransform(1000, 1000, { zoom: 2, offsetX: -99999, offsetY: 99999 })

    expect(transform.width).toBe(2000)
    expect(transform.height).toBe(2000)
    expect(transform.offsetX).toBe(-1200)
    expect(transform.offsetY).toBe(0)
  })
})
