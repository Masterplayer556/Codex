// Goertzel-Algorithmus: Stärke einer Frequenz in einem Block (für die Tonerkennung über Mikrofon).
export function goertzel(samples: Float32Array, sampleRate: number, freq: number): number {
  const n = samples.length
  const k = Math.round((n * freq) / sampleRate)
  const w = (2 * Math.PI * k) / n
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
 * Schwelle mit Hysterese: verfolgt Grundrauschen und Spitze und meldet Ein/Aus-Wechsel.
 */
export class ToneGate {
  private floor = 0
  private peak = 0
  on = false

  /** Liefert true, wenn sich der Zustand geändert hat. */
  push(level: number): boolean {
    // Rauschboden steigt langsam, fällt schnell; Spitze umgekehrt
    this.floor = level < this.floor || this.floor === 0 ? level : this.floor * 0.995 + level * 0.005
    this.peak = level > this.peak ? level : this.peak * 0.998 + level * 0.002
    const span = this.peak - this.floor
    if (span < 0.004) {
      const changed = this.on
      this.on = false
      return changed
    }
    const hi = this.floor + span * 0.55
    const lo = this.floor + span * 0.35
    const next = this.on ? level > lo : level > hi
    const changed = next !== this.on
    this.on = next
    return changed
  }
}
