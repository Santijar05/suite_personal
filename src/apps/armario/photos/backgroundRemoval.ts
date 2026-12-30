export type PixelImage = {
  width: number
  height: number
  data: Uint8ClampedArray
}

export type BackgroundOptions = {
  intensity: number
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function toleranceFor(intensity: number): number {
  return 12 + clamp(intensity, 0, 100) / 100 * 88
}

function pixelDistance(data: Uint8ClampedArray, index: number, background: [number, number, number]): number {
  const offset = index * 4
  return Math.hypot(
    data[offset] - background[0],
    data[offset + 1] - background[1],
    data[offset + 2] - background[2],
  )
}

function estimateBackground({ width, height, data }: PixelImage): [number, number, number] {
  const patch = Math.max(1, Math.floor(Math.min(width, height) * 0.08))
  const samples: number[][] = [[], [], []]
  const corners = [
    [0, 0],
    [width - patch, 0],
    [0, height - patch],
    [width - patch, height - patch],
  ]

  for (const [startX, startY] of corners) {
    for (let y = startY; y < startY + patch; y += 1) {
      for (let x = startX; x < startX + patch; x += 1) {
        const offset = (y * width + x) * 4
        for (let channel = 0; channel < 3; channel += 1) samples[channel].push(data[offset + channel])
      }
    }
  }

  return samples.map((values) => {
    values.sort((a, b) => a - b)
    return values[Math.floor(values.length / 2)]
  }) as [number, number, number]
}

export function removeBackground(image: PixelImage, options: BackgroundOptions): PixelImage {
  const { width, height, data } = image
  const count = width * height
  const output = new Uint8ClampedArray(data)
  const background = estimateBackground(image)
  const tolerance = toleranceFor(options.intensity)
  const visited = new Uint8Array(count)
  const queue = new Int32Array(count)
  let head = 0
  let tail = 0

  const enqueue = (index: number) => {
    if (visited[index] || data[index * 4 + 3] === 0) return
    if (pixelDistance(data, index, background) > tolerance) return
    visited[index] = 1
    queue[tail] = index
    tail += 1
  }

  for (let x = 0; x < width; x += 1) {
    enqueue(x)
    enqueue((height - 1) * width + x)
  }
  for (let y = 1; y < height - 1; y += 1) {
    enqueue(y * width)
    enqueue(y * width + width - 1)
  }

  while (head < tail) {
    const index = queue[head]
    head += 1
    const x = index % width
    const y = Math.floor(index / width)
    if (x > 0) enqueue(index - 1)
    if (x < width - 1) enqueue(index + 1)
    if (y > 0) enqueue(index - width)
    if (y < height - 1) enqueue(index + width)
  }

  const softened = new Uint8Array(count)
  for (let index = 0; index < count; index += 1) {
    if (!visited[index]) continue
    output[index * 4 + 3] = 0
    const x = index % width
    const y = Math.floor(index / width)
    const neighbors = [
      x > 0 ? index - 1 : -1,
      x < width - 1 ? index + 1 : -1,
      y > 0 ? index - width : -1,
      y < height - 1 ? index + width : -1,
    ]
    for (const neighbor of neighbors) {
      if (neighbor >= 0 && !visited[neighbor]) softened[neighbor] = 1
    }
  }

  const softnessRange = tolerance * 0.75 + 1
  for (let index = 0; index < count; index += 1) {
    if (!softened[index]) continue
    const distance = pixelDistance(data, index, background)
    const progress = clamp((distance - tolerance) / softnessRange, 0, 1)
    const factor = 0.35 + progress * 0.65
    const offset = index * 4
    output[offset + 3] = Math.round(output[offset + 3] * factor)
  }

  return { width, height, data: output }
}
