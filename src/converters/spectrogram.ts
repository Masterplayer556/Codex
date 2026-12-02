// Spektrogramm: Text als Töne verstecken (sichtbar im Spektrogramm) und wieder finden.
// Verstecken: Pixelschrift 5×7 → jede Pixelzeile ist eine Frequenz (oben = hoch), jede Pixelspalte ein kurzer Zeitabschnitt.
// Finden: Spektrogramm (FFT) zum Anschauen; Codex-Töne werden zusätzlich automatisch gelesen (Goertzel je Frequenz).
import { transliterate } from '../ciphers/alphabet'

// 5×7-Schrift, jede Zeile 5 Zeichen (# = an)
const FONT: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '#.#.#', '.#.#.'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  '-': ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'],
}
const ROWS = 7
const CELL = 6 // 5 Spalten + 1 Abstand

export const SUPPORTED = Object.keys(FONT)

/** Text → Spalten (je 7 Bit, Bit 0 = oberste Zeile). Leerzeichen = eine leere Zelle */
export function textColumns(text: string): number[] {
  const cols: number[] = []
  for (const raw of transliterate(text.normalize('NFC')).toUpperCase()) {
    const g = FONT[raw]
    if (!g) {
      if (/\s/.test(raw)) for (let i = 0; i < CELL; i++) cols.push(0)
      continue
    }
    for (let c = 0; c < 5; c++) {
      let bits = 0
      for (let r = 0; r < ROWS; r++) if (g[r][c] === '#') bits |= 1 << r
      cols.push(bits)
    }
    cols.push(0)
  }
  return cols
}

export type Band = 'audible' | 'high'
export type Tempo = 'slow' | 'normal' | 'fast'
export const BANDS: Record<Band, [number, number]> = { audible: [1800, 6000], high: [15000, 19000] }
export const TEMPOS: Record<Tempo, number> = { slow: 0.09, normal: 0.06, fast: 0.04 }
const SUB = 3 // Töne je Pixelzeile (dichtere Linien im Spektrogramm)

/** Frequenzen je Pixelzeile (Zeile 0 = oben = höchste Frequenz), je SUB Töne */
export function rowFrequencies(band: Band): number[][] {
  const [lo, hi] = BANDS[band]
  const n = ROWS * SUB
  const step = (hi - lo) / (n - 1)
  return Array.from({ length: ROWS }, (_, r) => Array.from({ length: SUB }, (_, s) => hi - (r * SUB + s) * step))
}

export interface SynthOptions {
  band?: Band
  tempo?: Tempo
  sampleRate?: number
  /** Stille vor und nach dem Text (Sekunden) */
  pad?: number
}

/** Text → Ton (mono, −1 … 1) */
export function synthesize(text: string, o: SynthOptions = {}): Float32Array {
  const sr = o.sampleRate ?? 44100
  const colDur = TEMPOS[o.tempo ?? 'normal']
  const freqs = rowFrequencies(o.band ?? 'audible')
  const cols = textColumns(text)
  const pad = Math.round((o.pad ?? 0.25) * sr)
  const colLen = Math.round(colDur * sr)
  const out = new Float32Array(pad * 2 + cols.length * colLen)
  const fade = Math.max(1, Math.round(0.006 * sr))
  cols.forEach((bits, ci) => {
    if (!bits) return
    // Gleiche Lautstärke für jeden Ton (sonst wären volle Spalten leiser und schwerer zu lesen)
    const amp = 0.9 / (ROWS * SUB)
    const start = pad + ci * colLen
    const prev = ci > 0 ? cols[ci - 1] : 0
    const next = ci + 1 < cols.length ? cols[ci + 1] : 0
    for (let k = 0; k < colLen; k++) {
      const t = (start + k) / sr
      // Weiche Kanten nur, wo eine Zeile ein- bzw. ausschaltet (verhindert Knacken)
      let s = 0
      for (let r = 0; r < ROWS; r++) {
        if (!(bits & (1 << r))) continue
        let env = 1
        if (!(prev & (1 << r)) && k < fade) env = 0.5 - 0.5 * Math.cos((Math.PI * k) / fade)
        if (!(next & (1 << r)) && k > colLen - fade) env = 0.5 - 0.5 * Math.cos((Math.PI * (colLen - k)) / fade)
        for (const f of freqs[r]) s += env * Math.sin(2 * Math.PI * f * t)
      }
      out[start + k] = s * amp
    }
  })
  return out
}

/** Ton leise in vorhandenes Audio mischen (ab Sekunde 0.5, Pegel 0 … 1) */
export function mixInto(base: Float32Array, hidden: Float32Array, level = 0.25, sampleRate = 44100): Float32Array {
  const offset = Math.round(0.5 * sampleRate)
  const out = new Float32Array(Math.max(base.length, offset + hidden.length))
  out.set(base)
  for (let i = 0; i < hidden.length; i++) out[offset + i] += hidden[i] * level
  let max = 0
  for (const v of out) max = Math.max(max, Math.abs(v))
  if (max > 1) for (let i = 0; i < out.length; i++) out[i] /= max
  return out
}

/** WAV (16 Bit PCM, mono) */
export function encodeWav(samples: Float32Array, sampleRate = 44100): Blob {
  const buf = new ArrayBuffer(44 + samples.length * 2)
  const dv = new DataView(buf)
  const str = (o: number, s: string) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)))
  str(0, 'RIFF')
  dv.setUint32(4, 36 + samples.length * 2, true)
  str(8, 'WAVE')
  str(12, 'fmt ')
  dv.setUint32(16, 16, true)
  dv.setUint16(20, 1, true)
  dv.setUint16(22, 1, true)
  dv.setUint32(24, sampleRate, true)
  dv.setUint32(28, sampleRate * 2, true)
  dv.setUint16(32, 2, true)
  dv.setUint16(34, 16, true)
  str(36, 'data')
  dv.setUint32(40, samples.length * 2, true)
  samples.forEach((v, i) => dv.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true))
  return new Blob([buf], { type: 'audio/wav' })
}

// ---------------------------------------------------------------- Spektrogramm (zum Anschauen)

export function fft(re: Float32Array, im: Float32Array) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      ;[re[i], re[j]] = [re[j], re[i]]
      ;[im[i], im[j]] = [im[j], im[i]]
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len
    const wr = Math.cos(ang)
    const wi = Math.sin(ang)
    for (let i = 0; i < n; i += len) {
      let cr = 1
      let ci = 0
      for (let k = 0; k < len / 2; k++) {
        const ar = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci
        const ai = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr
        re[i + k + len / 2] = re[i + k] - ar
        im[i + k + len / 2] = im[i + k] - ai
        re[i + k] += ar
        im[i + k] += ai
        const t = cr * wr - ci * wi
        ci = cr * wi + ci * wr
        cr = t
      }
    }
  }
}

export interface Spectrogram {
  /** frames × bins, Pegel in dB (relativ zum lautesten Wert, 0 … −90) */
  data: Float32Array
  frames: number
  bins: number
  /** Hz je Bin */
  binHz: number
  /** Sekunden je Frame */
  frameSec: number
}

/** STFT mit Hann-Fenster; höchstens maxFrames Spalten (längere Audios werden zusammengefasst) */
export function spectrogram(samples: Float32Array, sampleRate: number, fftSize = 1024, maxFrames = 1600): Spectrogram {
  const total = Math.max(1, Math.floor((samples.length - fftSize) / (fftSize / 4)) + 1)
  const frames = Math.min(maxFrames, total)
  const hop = samples.length > fftSize ? (samples.length - fftSize) / Math.max(1, frames - 1) : 1
  const bins = fftSize / 2
  const data = new Float32Array(frames * bins)
  const win = Float32Array.from({ length: fftSize }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (fftSize - 1)))
  const re = new Float32Array(fftSize)
  const im = new Float32Array(fftSize)
  let max = -Infinity
  for (let f = 0; f < frames; f++) {
    const off = Math.round(f * hop)
    for (let i = 0; i < fftSize; i++) {
      re[i] = (samples[off + i] ?? 0) * win[i]
      im[i] = 0
    }
    fft(re, im)
    for (let b = 0; b < bins; b++) {
      const db = 10 * Math.log10(re[b] * re[b] + im[b] * im[b] + 1e-12)
      data[f * bins + b] = db
      if (db > max) max = db
    }
  }
  for (let i = 0; i < data.length; i++) data[i] = Math.max(-90, data[i] - max)
  return { data, frames, bins, binHz: sampleRate / fftSize, frameSec: hop / sampleRate }
}

// ---------------------------------------------------------------- Codex-Töne lesen

const hannCache = new Map<number, Float32Array>()
const hann = (n: number) => {
  let w = hannCache.get(n)
  if (!w) {
    w = Float32Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)))
    hannCache.set(n, w)
  }
  return w
}

/** Energie bei einer Frequenz (Goertzel mit Hann-Fenster gegen Übersprechen benachbarter Töne) */
function goertzel(samples: Float32Array, start: number, len: number, freq: number, sr: number): number {
  const k = 2 * Math.cos((2 * Math.PI * freq) / sr)
  const w = hann(len)
  let s1 = 0
  let s2 = 0
  for (let i = 0; i < len; i++) {
    const s0 = (samples[start + i] ?? 0) * w[i] + k * s1 - s2
    s2 = s1
    s1 = s0
  }
  return s1 * s1 + s2 * s2 - k * s1 * s2
}

const GLYPHS = Object.keys(FONT).map((ch) => ({ ch, cols: textColumns(ch).slice(0, 5) }))
const bitCount = (x: number) => {
  let n = 0
  for (; x; x &= x - 1) n++
  return n
}

export interface DecodeResult {
  text: string
  band: Band
  tempo: Tempo
  /** 0 … 1: wie gut die Zeichen zur Schrift passen */
  confidence: number
}

/** Liest Codex-Töne (beide Frequenzbänder, alle Tempi). Nichts gefunden → null */
export function decodeSpectro(samples: Float32Array, sampleRate: number): DecodeResult | null {
  let best: DecodeResult | null = null
  for (const band of Object.keys(BANDS) as Band[]) {
    if (BANDS[band][1] > sampleRate / 2) continue
    const freqs = rowFrequencies(band)
    for (const tempo of Object.keys(TEMPOS) as Tempo[]) {
      const r = decodeWith(samples, sampleRate, freqs, TEMPOS[tempo])
      if (r && (!best || r.confidence > best.confidence)) best = { ...r, band, tempo }
    }
  }
  return best && best.confidence >= 0.6 && best.text.trim() ? best : null
}

function decodeWith(samples: Float32Array, sr: number, freqs: number[][], colDur: number): { text: string; confidence: number } | null {
  const colLen = Math.round(colDur * sr)
  const step = Math.max(1, Math.round(colLen / 4))
  const win = Math.round(colLen * 0.6)
  const nSteps = Math.floor((samples.length - win) / step)
  if (nSteps < 8) return null
  // Energie je Zeile und Zeitschritt
  const energy = Array.from({ length: ROWS }, () => new Float32Array(nSteps))
  for (let s = 0; s < nSteps; s++)
    for (let r = 0; r < ROWS; r++) {
      let e = 0
      for (const f of freqs[r]) e += goertzel(samples, s * step, win, f, sr)
      energy[r][s] = e
    }
  // Schwelle je Zeile: deutlich über dem Grundrauschen (Median) und über einem Anteil des Maximums
  const on = energy.map((row) => {
    const sorted = [...row].sort((a, b) => a - b)
    const floor = sorted[Math.floor(sorted.length * 0.2)]
    const max = sorted[sorted.length - 1]
    const thr = Math.max(floor * 20, max * 0.12)
    return Array.from(row, (v) => v > thr && max > 0)
  })
  const active = (s: number) => on.some((row) => row[s])
  const first = Array.from({ length: nSteps }, (_, s) => s).find(active)
  if (first === undefined) return null
  let last = nSteps - 1
  while (last > first && !active(last)) last--
  const startSample = first * step
  const span = (last - first) * step + win
  const nCols = Math.round(span / colLen) + 3
  // Der genaue Beginn ist unscharf: Spalten an 8 Versätzen (Viertelspalten) abtasten, beste Ausrichtung wählen
  let best: { text: string; confidence: number } | null = null
  for (let p = 0; p < 8; p++) {
    const shift = p / 4 - 1
    const cols: number[] = []
    for (let c = 0; c < nCols; c++) {
      const center = startSample + (c + 0.5 + shift) * colLen
      const s = Math.round((center - win / 2) / step)
      let bits = 0
      if (s >= 0 && s < nSteps) for (let r = 0; r < ROWS; r++) if (on[r][s]) bits |= 1 << r
      cols.push(bits)
    }
    for (let off = 0; off < CELL; off++) {
      let text = ''
      let dist = 0
      let letters = 0
      for (let i = -off; i + 5 <= cols.length; i += CELL) {
        const cell = Array.from({ length: 5 }, (_, k) => (i + k >= 0 ? cols[i + k] : 0))
        if (cell.every((x) => !x)) {
          text += ' '
          continue
        }
        let bestG = GLYPHS[0]
        let bestD = Infinity
        for (const g of GLYPHS) {
          let d = 0
          for (let k = 0; k < 5; k++) d += bitCount(g.cols[k] ^ cell[k])
          if (d < bestD) {
            bestD = d
            bestG = g
          }
        }
        text += bestG.ch
        dist += bestD
        letters++
      }
      if (!letters) continue
      const confidence = 1 - dist / (letters * 35) - (dist / letters > 3 ? 0.3 : 0)
      const r = { text: text.trim().replace(/ {2,}/g, ' '), confidence }
      if (!best || r.confidence > best.confidence) best = r
    }
  }
  return best
}
