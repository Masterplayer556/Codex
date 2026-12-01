// Goertzel-Algorithmus: Stärke einer Frequenz in einem Block (für die Tonerkennung über Mikrofon).
export function goertzel(samples: Float32Array, sampleRate: number, freq: number): number {
  const n = samples.length
  // Exakte Frequenz statt gerundetem Raster (verallgemeinerter Goertzel)
  const w = (2 * Math.PI * freq) / sampleRate
  const coeff = 2 * Math.cos(w)
  let s1 = 0
  let s2 = 0
  for (let i = 0; i < n; i++) {
    const s0 = samples[i] + coeff * s1 - s2
    s2 = s1
    s1 = s0
  }
  const power = s1 * s1 + s2 * s2 - coeff * s1 * s2
  return Math.sqrt(Math.max(0, power)) / (n / 2)
}

/** Kandidaten-Frequenzen für die automatische Suche (400–1000 Hz in 25-Hz-Schritten) */
export const SCAN_FREQS = Array.from({ length: 25 }, (_, i) => 400 + i * 25)

/**
 * Schwelle mit Hysterese und Rauschabstand:
 * - Rauschen = Pegel in den Pausen; fällt schnell, steigt langsam (Randblöcke eines Tons zählen kaum)
 * - wird erst nach der Entscheidung nachgeführt, damit ein Ton sein eigenes Rauschmass nicht anhebt
 * - ein Ton muss deutlich über dem Rauschen liegen (mind. 6-fach), sonst bleibt alles «aus»
 */
export class ToneGate {
  private noise = -1
  private peak = 0
  private seen = 0
  private warmup: number
  on = false

  /** @param warmup Blöcke am Anfang, die nur das Rauschen messen (Knacks beim Öffnen des Mikrofons) */
  constructor(warmup = 0) {
    this.warmup = warmup
  }

  /** Liefert true, wenn sich der Zustand geändert hat. */
  push(level: number): boolean {
    if (this.seen++ < this.warmup) {
      this.noise = this.noise < 0 ? level : this.noise * 0.8 + level * 0.2
      return false
    }
    if (this.noise < 0) this.noise = level
    this.peak = level > this.peak ? level : this.peak * 0.998 + level * 0.002
    const n = Math.max(this.noise, 1e-5)
    const span = this.peak - n
    const hi = Math.max(n * 6, n + span * 0.5)
    const lo = Math.max(n * 3, n + span * 0.3)
    const next = this.on ? level > lo : level > hi
    const changed = next !== this.on
    this.on = next
    if (!next) this.noise = level < this.noise ? this.noise * 0.7 + level * 0.3 : this.noise * 0.98 + level * 0.02
    return changed
  }
}
