// Erkennt Morse aus Ein/Aus-Zeiten (Taste oder Ton). Passt sich an das Tempo an:
// - kurze und lange Drücke werden in zwei Gruppen geteilt (Grenze dazwischen),
// - solange es erst eine Gruppe gibt, gilt die Tempo-Schätzung (Startwert aus WPM).
import { morseToText } from './morse'

export interface KeyerState {
  /** Erkannte Zeichen als Morse (Buchstaben mit Leerzeichen, Wörter mit « / ») */
  code: string
  /** Laufender Buchstabe (noch nicht abgeschlossen) */
  current: string
  /** Geschätzte Punktlänge in ms */
  dotMs: number
}

const HISTORY = 16

export class MorseKeyer {
  private code = ''
  private letter: number[] = []
  private dot: number
  private threshold: number | null = null
  private presses: number[] = []
  /** Pausen innerhalb von Buchstaben (≈ 1 Punkt) */
  private gaps: number[] = []
  private downAt: number | null = null
  private upAt: number | null = null
  private wordClosed = true

  constructor(initialDotMs = 120) {
    this.dot = initialDotMs
  }

  private isDash(d: number) {
    return this.threshold !== null ? d > this.threshold : d > 2 * this.dot
  }

  private symbols(): string {
    return this.letter.map((d) => (this.isDash(d) ? '-' : '.')).join('')
  }

  /** Zwei Gruppen (kurz/lang) bilden, sobald sich die Drücke deutlich unterscheiden */
  private recluster() {
    const xs = this.presses.map(Math.log)
    let a = Math.min(...xs)
    let b = Math.max(...xs)
    if (b - a < Math.log(2)) {
      this.threshold = null
      return
    }
    for (let i = 0; i < 6; i++) {
      const mid = (a + b) / 2
      const lo = xs.filter((x) => x <= mid)
      const hi = xs.filter((x) => x > mid)
      if (!lo.length || !hi.length) break
      a = lo.reduce((s, x) => s + x, 0) / lo.length
      b = hi.reduce((s, x) => s + x, 0) / hi.length
    }
    if (b - a < Math.log(2)) {
      this.threshold = null
      return
    }
    this.threshold = Math.exp((a + b) / 2)
    const parts = [Math.exp(a), Math.exp(b) / 3]
    const g = median(this.gaps)
    if (g !== null) parts.push(g)
    this.dot = parts.reduce((s, x) => s + x, 0) / parts.length
  }

  down(t: number) {
    if (this.downAt !== null) return
    this.tick(t)
    // Pause im laufenden Buchstaben ≈ 1 Punkt: beste Tempo-Schätzung, solange kurz/lang noch unklar ist
    if (this.letter.length && this.upAt !== null) {
      this.gaps = [...this.gaps, t - this.upAt].slice(-HISTORY)
      if (this.threshold === null) this.dot = median(this.gaps)!
    }
    this.downAt = t
  }

  up(t: number) {
    if (this.downAt === null) return
    const d = t - this.downAt
    this.downAt = null
    if (d < 15) return // Prellen ignorieren
    this.upAt = t
    this.letter.push(d)
    this.wordClosed = false
    this.presses = [...this.presses, d].slice(-HISTORY)
    this.recluster()
  }

  /** Regelmässig aufrufen: schliesst Buchstaben (> 2.5 Punkte Pause) und Wörter (> 5 Punkte Pause) ab. */
  tick(t: number) {
    if (this.downAt !== null || this.upAt === null) return
    const gap = t - this.upAt
    if (this.letter.length && gap > 2.5 * this.dot) {
      this.code += (this.code && !this.code.endsWith('/ ') ? ' ' : '') + this.symbols()
      this.letter = []
    }
    if (!this.letter.length && !this.wordClosed && gap > 5 * this.dot) {
      this.code += ' / '
      this.wordClosed = true
    }
  }

  state(): KeyerState {
    return { code: this.code.replace(/ \/ $/, ''), current: this.symbols(), dotMs: this.dot }
  }

  text(): string {
    const s = this.state()
    return morseToText([s.code, s.current].filter(Boolean).join(' '))
  }

  reset() {
    this.code = ''
    this.letter = []
    this.downAt = null
    this.upAt = null
    this.wordClosed = true
  }
}

function median(xs: number[]): number | null {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
