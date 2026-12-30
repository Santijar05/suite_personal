import { describe, expect, it } from 'vitest'
import { contentBounds, cutoutProblem, removeBackground, type PixelImage } from './backgroundRemoval'

type Rgb = [number, number, number]
const SIZE = 120

/** Foto de 120×120 con una prenda cuadrada en el centro (40 a 79). */
function photo(garment: Rgb, backgroundAt: (x: number, y: number) => Rgb): PixelImage {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4)
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const inside = x >= 40 && x < 80 && y >= 40 && y < 80
      data.set([...(inside ? garment : backgroundAt(x, y)), 255], (y * SIZE + x) * 4)
    }
  }
  return { width: SIZE, height: SIZE, data }
}

const shade = (color: Rgb, amount: number) => color.map((value) => value * amount) as Rgb
const beige: Rgb = [226, 220, 208]
/** Sombra que se desvanece hasta 25 px a la derecha de la prenda. */
const withShadow = (x: number, y: number): Rgb => (x >= 80 && x < 105 && y >= 40 && y < 80 ? shade(beige, 0.62 + (x - 80) / 25 * 0.38) : beige)
const alpha = (image: PixelImage, x: number, y: number) => image.data[(y * SIZE + x) * 4 + 3]
const GARMENT = (40 * 40) / (SIZE * SIZE)

describe('recorte de fondo', () => {
  it('quita un fondo liso, conserva la prenda y no cambia la foto original', () => {
    const original = photo([200, 30, 40], () => beige)
    const before = new Uint8ClampedArray(original.data)
    const result = removeBackground(original, { intensity: 45 })

    expect(alpha(result, 5, 5)).toBe(0)
    expect(alpha(result, 60, 60)).toBe(255)
    expect(result.conservado).toBeCloseTo(GARMENT, 2)
    expect(original.data).toEqual(before)
  })

  it('quita la sombra que deja la prenda', () => {
    const result = removeBackground(photo([50, 80, 140], withShadow), { intensity: 45 })
    expect(alpha(result, 84, 60)).toBe(0)
    expect(alpha(result, 95, 60)).toBe(0)
    expect(result.conservado).toBeLessThan(GARMENT * 1.08)
  })

  it('tolera que un lado de la foto esté más iluminado', () => {
    const result = removeBackground(photo([50, 80, 140], (x, y) => shade(beige, 1.08 - (x + y) / (SIZE * 2) * 0.4)), { intensity: 45 })
    expect(alpha(result, 2, 2)).toBe(0)
    expect(alpha(result, 117, 117)).toBe(0)
    expect(result.conservado).toBeCloseTo(GARMENT, 2)
  })

  it.each([['gris', [128, 126, 124]], ['negra', [28, 28, 30]]] as [string, Rgb][])('no se come una prenda %s aunque tenga sombra', (_name, color) => {
    const result = removeBackground(photo(color, withShadow), { intensity: 45 })
    expect(alpha(result, 60, 60)).toBe(255)
    expect(result.conservado).toBeCloseTo(GARMENT, 1)
  })

  it('con prenda blanca sobre fondo claro avisa en vez de guardar una foto vacía', () => {
    const result = removeBackground(photo([240, 236, 226], () => beige), { intensity: 80 })
    expect(cutoutProblem(result.conservado)).toBe('sin-prenda')
  })

  it('con un fondo muy texturizado avisa que no encontró qué quitar', () => {
    const result = removeBackground(photo([20, 40, 180], (x, y) => ((x >> 2) + (y >> 2)) % 2 ? [250, 250, 250] : [30, 30, 30]), { intensity: 35 })
    expect(cutoutProblem(result.conservado)).toBe('sin-cambios')
  })

  it('encuentra el rectángulo que ocupa la prenda', () => {
    const { x, width, y, height } = contentBounds(removeBackground(photo([200, 30, 40], () => beige), { intensity: 45 }))!
    expect([x, y]).toEqual([40, 40])
    expect([width, height]).toEqual([40, 40])
  })
})
