let context: AudioContext | null = null

/** Los navegadores solo dejan sonar después de un toque: se prepara al iniciar. */
export function prepararSonido(): void {
  if (typeof AudioContext === 'undefined') return
  context ??= new AudioContext()
  void context.resume()
}

export function avisarFin(): void {
  navigator.vibrate?.([200, 100, 200])
  if (!context) return
  const start = context.currentTime + 0.05
  for (const [index, frequency] of [659, 784, 988].entries()) {
    const at = start + index * 0.22
    const tone = context.createOscillator()
    const volume = context.createGain()
    tone.frequency.value = frequency
    volume.gain.setValueAtTime(0.0001, at)
    volume.gain.exponentialRampToValueAtTime(0.3, at + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.7)
    tone.connect(volume).connect(context.destination)
    tone.start(at)
    tone.stop(at + 0.75)
  }
}
