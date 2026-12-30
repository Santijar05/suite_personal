import { describe, expect, it } from 'vitest'
import { removeBackground, type PixelImage } from './backgroundRemoval'

function image(width: number, height: number, colorAt: (x: number, y: number) => [number, number, number, number?]): PixelImage {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a = 255] = colorAt(x, y)
      const index = (y * width + x) * 4
      data.set([r, g, b, a], index)
    }
  }
  return { width, height, data }
}

function alphaAt(result: PixelImage, x: number, y: number): number {
  return result.data[(y * result.width + x) * 4 + 3]
}

describe('recorte de fondo', () => {
  it('quita un fondo liso conectado con los bordes y conserva la prenda central', () => {
    const original = image(9, 9, (x, y) => (
      x >= 3 && x <= 5 && y >= 2 && y <= 6 ? [210, 30, 40] : [245, 240, 230]
    ))
    const before = new Uint8ClampedArray(original.data)

    const result = removeBackground(original, { intensity: 45 })

    expect(alphaAt(result, 0, 0)).toBe(0)
    expect(alphaAt(result, 8, 8)).toBe(0)
    expect(alphaAt(result, 4, 4)).toBe(255)
    expect(alphaAt(result, 3, 2)).toBe(255)
    expect(original.data).toEqual(before)
  })

  it('suaviza el borde sin volver transparente todo el color parecido al fondo', () => {
    const original = image(3, 3, (x, y) => (x === 1 && y === 1 ? [170, 100, 100] : [100, 100, 100]))

    const result = removeBackground(original, { intensity: 50 })

    expect(alphaAt(result, 1, 1)).toBeGreaterThan(0)
    expect(alphaAt(result, 1, 1)).toBeLessThan(255)
    expect(alphaAt(result, 0, 0)).toBe(0)
  })

  it('no promete limpiar una textura: deja el fondo difícil que no se parece al estimado y no daña la prenda', () => {
    const original = image(9, 9, (x, y) => {
      if (x >= 3 && x <= 5 && y >= 3 && y <= 5) return [20, 40, 180]
      return (x + y) % 2 === 0 ? [250, 250, 250] : [30, 30, 30]
    })

    const result = removeBackground(original, { intensity: 35 })
    const remainingBackground = [0, 1, 2, 6, 7, 8].filter((x) => alphaAt(result, x, 0) > 0)

    expect(remainingBackground.length).toBeGreaterThan(0)
    expect(alphaAt(result, 4, 4)).toBe(255)
  })
})
