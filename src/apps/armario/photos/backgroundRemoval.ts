export type PixelImage = {
  width: number
  height: number
  data: Uint8ClampedArray
}

export type BackgroundOptions = { intensity: number }

/** `conservado` es la parte de la foto, de 0 a 1, que quedó como prenda. */
export type CutoutImage = PixelImage & { conservado: number }

export type Bounds = { x: number; y: number; width: number; height: number }

type Rgb = [number, number, number]

const TERMS = 6

function terms(x: number, y: number, width: number, height: number): number[] {
  const u = width > 1 ? (x / (width - 1)) * 2 - 1 : 0
  const v = height > 1 ? (y / (height - 1)) * 2 - 1 : 0
  return [1, u, v, u * u, u * v, v * v]
}

/** Eliminación de Gauss con una regularización mínima para que siempre haya solución. */
function solve(matrix: number[][], values: number[]): number[] {
  const rows = matrix.map((row, i) => [...row.map((value, j) => (i === j ? value + 1e-3 : value)), values[i]])
  for (let i = 0; i < TERMS; i += 1) {
    let pivot = i
    for (let r = i + 1; r < TERMS; r += 1) if (Math.abs(rows[r][i]) > Math.abs(rows[pivot][i])) pivot = r
    ;[rows[i], rows[pivot]] = [rows[pivot], rows[i]]
    for (let r = 0; r < TERMS; r += 1) {
      if (r === i) continue
      const factor = rows[r][i] / rows[i][i]
      for (let c = i; c <= TERMS; c += 1) rows[r][c] -= factor * rows[i][c]
    }
  }
  return rows.map((row, i) => row[TERMS] / row[i])
}

/**
 * Estima el color del fondo en cada punto a partir de los bordes de la foto,
 * como una superficie suave. Así tolera que un lado esté más iluminado que otro.
 */
function estimateBackground({ width, height, data }: PixelImage): (x: number, y: number) => Rgb {
  const band = Math.max(1, Math.floor(Math.min(width, height) * 0.03))
  const step = Math.max(1, Math.floor(Math.min(width, height) / 150))
  const samples: { basis: number[]; color: Rgb }[] = []
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (x >= band && x < width - band && y >= band && y < height - band) continue
      const offset = (y * width + x) * 4
      samples.push({ basis: terms(x, y, width, height), color: [data[offset], data[offset + 1], data[offset + 2]] })
    }
  }

  const median = [0, 1, 2].map((channel) => {
    const values = samples.map((sample) => sample.color[channel]).sort((a, b) => a - b)
    return values[values.length >> 1]
  })
  let fit = median.map((value) => [value, 0, 0, 0, 0, 0])
  const evaluate = (basis: number[]) => fit.map((weights) => weights.reduce((sum, weight, i) => sum + weight * basis[i], 0)) as Rgb

  for (let round = 0; round < 4; round += 1) {
    // Lo que se aleja mucho en el borde suele ser una manga o un bolso que toca la orilla.
    const errors = samples.map(({ basis, color }) => {
      const guess = evaluate(basis)
      return Math.hypot(color[0] - guess[0], color[1] - guess[1], color[2] - guess[2])
    })
    const limit = Math.max(14, [...errors].sort((a, b) => a - b)[errors.length >> 1] * 2.5)
    const matrix = Array.from({ length: TERMS }, () => new Array<number>(TERMS).fill(0))
    const values = [0, 1, 2].map(() => new Array<number>(TERMS).fill(0))
    samples.forEach(({ basis, color }, index) => {
      if (errors[index] > limit) return
      for (let i = 0; i < TERMS; i += 1) {
        for (let j = 0; j < TERMS; j += 1) matrix[i][j] += basis[i] * basis[j]
        for (let channel = 0; channel < 3; channel += 1) values[channel][i] += basis[i] * color[channel]
      }
    })
    fit = values.map((channel) => solve(matrix, channel))
  }

  return (x, y) => evaluate(terms(x, y, width, height)).map((value) => Math.min(255, Math.max(1, value))) as Rgb
}

/** Luminancia suavizada en 5×5, para medir cambios bruscos sin que estorbe el ruido. */
function smoothLuminance({ width, height, data }: PixelImage): Float32Array {
  const count = width * height
  const source = new Float32Array(count)
  for (let i = 0; i < count; i += 1) source[i] = data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114
  const blur = (input: Float32Array, stride: number, length: number, lines: number, lineStride: number) => {
    const output = new Float32Array(count)
    for (let line = 0; line < lines; line += 1) {
      for (let position = 0; position < length; position += 1) {
        let sum = 0
        for (let delta = -2; delta <= 2; delta += 1) {
          const clamped = Math.min(length - 1, Math.max(0, position + delta))
          sum += input[line * lineStride + clamped * stride]
        }
        output[line * lineStride + position * stride] = sum / 5
      }
    }
    return output
  }
  return blur(blur(source, 1, width, height, width), width, height, width, 1)
}

/** Quita las motas sueltas que no son parte de la prenda. */
function removeSpecks(isBackground: Uint8Array, width: number, height: number): void {
  const count = width * height
  const label = new Int32Array(count)
  const queue = new Int32Array(count)
  const sizes = [0]
  for (let start = 0; start < count; start += 1) {
    if (isBackground[start] || label[start]) continue
    const id = sizes.length
    let head = 0
    let tail = 1
    queue[0] = start
    label[start] = id
    while (head < tail) {
      const index = queue[head]
      head += 1
      const x = index % width
      const visit = (next: number) => {
        if (isBackground[next] || label[next]) return
        label[next] = id
        queue[tail] = next
        tail += 1
      }
      if (x > 0) visit(index - 1)
      if (x < width - 1) visit(index + 1)
      if (index >= width) visit(index - width)
      if (index < count - width) visit(index + width)
    }
    sizes.push(tail)
  }
  const smallest = Math.max(...sizes) * 0.02
  for (let index = 0; index < count; index += 1) if (!isBackground[index] && sizes[label[index]] < smallest) isBackground[index] = 1
}

export function removeBackground(image: PixelImage, { intensity }: BackgroundOptions): CutoutImage {
  const { width, height, data } = image
  const count = width * height
  const amount = Math.min(100, Math.max(0, intensity)) / 100
  const tolerance = 10 + amount * 48
  const darkestShadow = 0.8 - amount * 0.45
  const shadowTint = 8 + amount * 16
  const shadowStep = 2.5 + amount * 5

  const backgroundAt = estimateBackground(image)
  const luminance = smoothLuminance(image)
  const isBackground = new Uint8Array(count)
  const queue = new Int32Array(count)
  let head = 0
  let tail = 0

  const enqueue = (index: number, from: number) => {
    if (isBackground[index]) return
    const offset = index * 4
    const background = backgroundAt(index % width, Math.floor(index / width))
    const distance = Math.hypot(data[offset] - background[0], data[offset + 1] - background[1], data[offset + 2] - background[2])
    if (data[offset + 3] > 0 && distance > tolerance) {
      // Una sombra tiene el tono del fondo, es más oscura y cambia de a poco.
      // El borde de una prenda gris o negra, en cambio, es un salto.
      const scale = (data[offset] * background[0] + data[offset + 1] * background[1] + data[offset + 2] * background[2])
        / (background[0] ** 2 + background[1] ** 2 + background[2] ** 2)
      const tint = Math.hypot(data[offset] - scale * background[0], data[offset + 1] - scale * background[1], data[offset + 2] - scale * background[2])
      const isShadow = from >= 0 && scale < 1 && scale >= darkestShadow && tint <= shadowTint && Math.abs(luminance[index] - luminance[from]) <= shadowStep
      if (!isShadow) return
    }
    isBackground[index] = 1
    queue[tail] = index
    tail += 1
  }

  for (let x = 0; x < width; x += 1) {
    enqueue(x, -1)
    enqueue((height - 1) * width + x, -1)
  }
  for (let y = 1; y < height - 1; y += 1) {
    enqueue(y * width, -1)
    enqueue(y * width + width - 1, -1)
  }
  while (head < tail) {
    const index = queue[head]
    head += 1
    const x = index % width
    if (x > 0) enqueue(index - 1, index)
    if (x < width - 1) enqueue(index + 1, index)
    if (index >= width) enqueue(index - width, index)
    if (index < count - width) enqueue(index + width, index)
  }
  removeSpecks(isBackground, width, height)

  const output = new Uint8ClampedArray(data)
  // Dos anillos de píxeles de borde: mezclan prenda y fondo, así que llevan alfa propio.
  const ring = new Uint8Array(count)
  let kept = 0
  for (let pass = 1; pass <= 2; pass += 1) {
    for (let index = 0; index < count; index += 1) {
      if (isBackground[index]) {
        output[index * 4 + 3] = 0
        continue
      }
      if (pass === 1) kept += 1
      if (ring[index]) continue
      const x = index % width
      const touches = (next: number) => (pass === 1 ? isBackground[next] === 1 : ring[next] === 1)
      if ((x > 0 && touches(index - 1)) || (x < width - 1 && touches(index + 1))
        || (index >= width && touches(index - width)) || (index < count - width && touches(index + width))) ring[index] = pass
    }
  }

  for (let index = 0; index < count; index += 1) {
    if (!ring[index]) continue
    const x = index % width
    const y = Math.floor(index / width)
    let red = 0
    let green = 0
    let blue = 0
    let inner = 0
    for (let ny = Math.max(0, y - 3); ny <= Math.min(height - 1, y + 3); ny += 1) {
      for (let nx = Math.max(0, x - 3); nx <= Math.min(width - 1, x + 3); nx += 1) {
        const neighbor = ny * width + nx
        if (isBackground[neighbor] || ring[neighbor]) continue
        red += data[neighbor * 4]
        green += data[neighbor * 4 + 1]
        blue += data[neighbor * 4 + 2]
        inner += 1
      }
    }
    if (!inner) continue
    const offset = index * 4
    const background = backgroundAt(x, y)
    const garment = [red / inner, green / inner, blue / inner]
    let along = 0
    let length = 0
    for (let channel = 0; channel < 3; channel += 1) {
      const axis = garment[channel] - background[channel]
      along += (data[offset + channel] - background[channel]) * axis
      length += axis * axis
    }
    const coverage = length < 400 ? 1 : Math.min(1, Math.max(0, along / length))
    if (coverage > 0.97) continue
    for (let channel = 0; channel < 3; channel += 1) output[offset + channel] = garment[channel]
    output[offset + 3] = Math.round(output[offset + 3] * coverage)
  }

  return { width, height, data: output, conservado: kept / count }
}

/** Rectángulo que ocupa lo que no es transparente. */
export function contentBounds({ width, height, data }: PixelImage): Bounds | null {
  let left = width
  let top = height
  let right = -1
  let bottom = -1
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] < 16) continue
      if (x < left) left = x
      if (x > right) right = x
      if (y < top) top = y
      if (y > bottom) bottom = y
    }
  }
  return right < 0 ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 }
}

export type CutoutProblem = 'sin-prenda' | 'sin-cambios' | null

/** Un recorte que borra casi todo, o casi nada, no sirve para guardar. */
export function cutoutProblem(conservado: number): CutoutProblem {
  if (conservado < 0.04) return 'sin-prenda'
  if (conservado > 0.92) return 'sin-cambios'
  return null
}
