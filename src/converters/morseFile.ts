// Morse in einer Audiodatei finden – auch leise unter Musik.
// 1. Kurzzeit-Spektrum (alle 10 ms). Ein Morseton ist schmal: je Frequenz zählt, wie weit sie über ihren Nachbarn liegt.
// 2. Die Frequenz, deren Pegel am deutlichsten zwischen «an» und «aus» springt (zwei Gruppen, viele Wechsel), gewinnt.
// 3. Ihr Verlauf wird mit Hysterese in Ein/Aus geteilt und vom selben Keyer gelesen wie beim Mikrofon.
import { MorseKeyer } from './keyer'
import { fft } from './spectrogram'

export interface MorseFileResult {
  freq: number
  text: string
  code: string
  wpm: number
  /** Trennschärfe in dB (an − aus) */
  contrast: number
  /** 0–1: wie gut die Töne zu Morse passen (kurz/lang 1 : 3, wenige unbekannte Zeichen) */
  confidence: number
  /** Verlauf (0–1) und Ein/Aus für die Anzeige, höchstens 600 Punkte */
  envelope: number[]
  on: boolean[]
}

const HOP_SEC = 0.01

/** Otsu-Schwelle: teilt Werte in zwei Gruppen mit grösstem Abstand */
function otsu(xs: Float32Array): { t: number; lo: number; hi: number; pOn: number } {
  let min = Infinity
  let max = -Infinity
  for (const x of xs) {
    if (x < min) min = x
    if (x > max) max = x
  }
  const B = 64
  const hist = new Float64Array(B)
  const w = (max - min) / B || 1
  for (const x of xs) hist[Math.min(B - 1, Math.floor((x - min) / w))]++
  const n = xs.length
  let sum = 0
  for (let i = 0; i < B; i++) sum += i * hist[i]
  let sumB = 0
  let wB = 0
  let best = { v: -1, i: 0, m0: 0, m1: 0, w1: 0 }
  for (let i = 0; i < B; i++) {
    wB += hist[i]
    if (!wB || wB === n) continue
    sumB += i * hist[i]
    const m0 = sumB / wB
    const m1 = (sum - sumB) / (n - wB)
    const v = wB * (n - wB) * (m0 - m1) ** 2
    if (v > best.v) best = { v, i, m0, m1, w1: (n - wB) / n }
  }
  return { t: min + (best.i + 1) * w, lo: min + (best.m0 + 0.5) * w, hi: min + (best.m1 + 0.5) * w, pOn: best.w1 }
}

/** Tiefpass 2. Ordnung (RBJ), Zustand im Objekt */
function lowpass(fc: number, sr: number, q: number) {
  const w = (2 * Math.PI * fc) / sr
  const cos = Math.cos(w)
  const alpha = Math.sin(w) / (2 * q)
  const a0 = 1 + alpha
  const b0 = (1 - cos) / 2 / a0
  const b1 = (1 - cos) / a0
  const a1 = (-2 * cos) / a0
  const a2 = (1 - alpha) / a0
  let x1 = 0
  let x2 = 0
  let y1 = 0
  let y2 = 0
  return (x: number) => {
    const y = b0 * x + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2
    x2 = x1
    x1 = x
    y2 = y1
    y1 = y
    return y
  }
}

/**
 * Hüllkurve wie ein Morse-Empfänger: auf die Tonfrequenz heruntermischen (I/Q) und mit einem Tiefpass 4. Ordnung
 * (25 Hz) filtern. Musik, die mehr als ~40 Hz daneben liegt, fällt fast ganz weg. Ergebnis in dB je 10 ms.
 */
export function demodulate(samples: Float32Array, sr: number, freq: number, fc = 25): Float32Array {
  const hop = Math.round(sr * HOP_SEC)
  const frames = Math.floor(samples.length / hop)
  const out = new Float32Array(frames)
  const li = [lowpass(fc, sr, 0.5412), lowpass(fc, sr, 1.3066)]
  const lq = [lowpass(fc, sr, 0.5412), lowpass(fc, sr, 1.3066)]
  const w = (2 * Math.PI * freq) / sr
  // Drehzeiger statt sin/cos je Sample
  let c = 1
  let s = 0
  const dc = Math.cos(w)
  const ds = Math.sin(w)
  for (let f = 0; f < frames; f++) {
    let e = 0
    for (let k = 0; k < hop; k++) {
      const x = samples[f * hop + k]
      const i = li[1](li[0](x * c))
      const q = lq[1](lq[0](x * s))
      e += i * i + q * q
      const nc = c * dc - s * ds
      s = s * dc + c * ds
      c = nc
    }
    // Zeiger gelegentlich auf Länge 1 bringen (Rundungsfehler)
    const m = Math.hypot(c, s)
    c /= m
    s /= m
    out[f] = 10 * Math.log10(e / hop + 1e-14)
  }
  // Stille nicht tiefer als 45 dB unter dem lautesten Ton zählen (sonst teilt die Schwelle «Stille» gegen «alles andere»)
  let max = -Infinity
  for (const v of out) if (v > max) max = v
  for (let f = 0; f < frames; f++) out[f] = Math.max(out[f], max - 45)
  return out
}

function segments(on: boolean[]): number[] {
  const out: number[] = []
  let run = 0
  for (const v of on) {
    if (v) run++
    else if (run) {
      out.push(run)
      run = 0
    }
  }
  if (run) out.push(run)
  return out
}

export function findMorseInAudio(samples: Float32Array, sampleRate: number, o: { minFreq?: number; maxFreq?: number } = {}): MorseFileResult | null {
  const fftSize = sampleRate > 30000 ? 1024 : 512
  const hop = Math.round(sampleRate * HOP_SEC)
  const frames = Math.floor((samples.length - fftSize) / hop) + 1
  if (frames < 50) return null
  const binHz = sampleRate / fftSize
  const b0 = Math.max(2, Math.floor((o.minFreq ?? 250) / binHz))
  const b1 = Math.min(fftSize / 2 - 8, Math.ceil((o.maxFreq ?? 3000) / binHz))
  const nb = b1 - b0 + 1
  const spec = new Float32Array(frames * (fftSize / 2))
  const win = Float32Array.from({ length: fftSize }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (fftSize - 1)))
  const re = new Float32Array(fftSize)
  const im = new Float32Array(fftSize)
  const half = fftSize / 2
  for (let f = 0; f < frames; f++) {
    const off = f * hop
    for (let i = 0; i < fftSize; i++) {
      re[i] = samples[off + i] * win[i]
      im[i] = 0
    }
    fft(re, im)
    for (let b = 0; b < half; b++) spec[f * half + b] = 10 * Math.log10(re[b] * re[b] + im[b] * im[b] + 1e-12)
  }

  // Schmalband-Überschuss: Bin minus Nachbarn (±3 … ±6 Bins, die ruhigere Seite, falls links oder rechts Musik liegt)
  const excess = (f: number, b: number) => {
    const row = f * half
    let l = 0
    let r = 0
    for (let d = 3; d <= 6; d++) {
      l += spec[row + b - d]
      r += spec[row + b + d]
    }
    // Nachbar-Bin mitnehmen: ein Ton liegt oft zwischen zwei Bins
    return Math.max(spec[row + b], spec[row + b + 1] - 1) - Math.min(l, r) / 4
  }

  /** Anteil der Töne, die zu «kurz» oder «3 × kurz» passen (Morse ≈ 1, Musik deutlich weniger) */
  const regularity = (segs: number[]) => {
    const sorted = [...segs].sort((a, c) => a - c)
    const short = sorted[Math.floor(sorted.length * 0.2)]
    let ok = 0
    for (const n of segs) if (Math.abs(n - short) <= Math.max(1.5, short * 0.4) || Math.abs(n - 3 * short) <= Math.max(2, short * 1.0)) ok++
    return ok / segs.length
  }

  let best: { b: number; score: number; contrast: number } | null = null
  const x = new Float32Array(frames)
  for (let k = 0; k < nb; k++) {
    const b = b0 + k
    for (let f = 0; f < frames; f++) x[f] = excess(f, b)
    const th = otsu(x)
    const contrast = th.hi - th.lo
    if (th.pOn < 0.08 || th.pOn > 0.75 || contrast < 6) continue
    const on = Array.from(x, (v) => v > th.t)
    const segs = segments(on).filter((n) => n >= 2)
    if (segs.length < 6) continue
    const reg = regularity(segs)
    if (reg < 0.6) continue
    const score = contrast * reg * Math.min(1, segs.length / 25)
    if (!best || score > best.score) best = { b, score, contrast }
  }
  if (!best) return null

  // Frequenz genau bestimmen: Spektrum der «an»-Frames minus «aus»-Frames um den Bin (Musik liegt in beiden und fällt
  // weg), Spitze mit Parabel interpolieren
  for (let f = 0; f < frames; f++) x[f] = excess(f, best.b)
  const th0 = otsu(x)
  const diff: number[] = []
  for (let k = best.b - 4; k <= best.b + 5; k++) {
    let on = 0
    let off = 0
    let nOn = 0
    let nOff = 0
    for (let f = 0; f < frames; f++) {
      const p = 10 ** (spec[f * half + k] / 10)
      if (x[f] > th0.t) {
        on += p
        nOn++
      } else {
        off += p
        nOff++
      }
    }
    diff.push(Math.max(1e-14, on / Math.max(1, nOn) - off / Math.max(1, nOff)))
  }
  const pk = diff.indexOf(Math.max(...diff))
  let delta = 0
  if (pk > 0 && pk < diff.length - 1) {
    const [a, b2, c] = [diff[pk - 1], diff[pk], diff[pk + 1]].map((v) => Math.log(v))
    const den = a - 2 * b2 + c
    if (den < 0) delta = Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / den))
  }
  const freq = (best.b - 4 + pk + delta) * binHz
  // Filterbreite nach dem Tempo: so schmal wie möglich (weniger Musik), so breit wie nötig (Punkte bleiben scharf)
  const coarseSegs = segments(Array.from(x, (v) => v > th0.t)).filter((k) => k >= 2).sort((a, c) => a - c)
  const coarseDot = (coarseSegs[Math.floor(coarseSegs.length * 0.25)] ?? 8) * HOP_SEC
  const env = demodulate(samples, sampleRate, freq, Math.min(30, Math.max(10, 0.9 / coarseDot)))
  const n = Math.min(frames, env.length)
  for (let f = 0; f < n; f++) x[f] = env[f]
  for (let f = n; f < frames; f++) x[f] = env[n - 1] ?? 0
  // Örtliche Schwelle: Boden (10 %) und Spitze (90 %) über ±0.6 s. Musik, die eine Weile auf derselben Frequenz
  // liegt, hebt sonst die Pausen an; leisere Stellen bekommen eine eigene Schwelle.
  const W = Math.round(0.6 / HOP_SEC)
  const lowT = new Float32Array(frames)
  const highT = new Float32Array(frames)
  const buf: number[] = []
  for (let f = 0; f < frames; f++) {
    buf.length = 0
    for (let k = Math.max(0, f - W); k <= Math.min(frames - 1, f + W); k++) buf.push(x[k])
    buf.sort((a, c) => a - c)
    const lo = buf[Math.floor(buf.length * 0.1)]
    const hi = Math.max(buf[Math.floor(buf.length * 0.9)], lo + 6)
    // Ton = höchstens ~10 dB unter der örtlichen Spitze (in dB, darum nicht die Mitte zwischen Boden und Spitze)
    lowT[f] = Math.max(hi - 11, lo + (hi - lo) * 0.35)
    highT[f] = Math.max(hi - 9, lo + (hi - lo) * 0.45)
  }
  const th = otsu(x)
  const on: boolean[] = []
  let state = false
  for (let f = 0; f < frames; f++) {
    // Zusätzlich über dem allgemeinen Ruhepegel, sonst gilt Rauschen in langen Pausen als Ton
    state = x[f] > th.lo + 3 && (state ? x[f] > lowT[f] : x[f] > highT[f])
    on.push(state)
  }
  // Ausreisser von einem Frame glätten
  for (let f = 1; f < frames - 1; f++) if (on[f - 1] === on[f + 1] && on[f] !== on[f - 1]) on[f] = on[f - 1]

  const segs = segments(on).filter((n) => n >= 2)
  const sorted = [...segs].sort((a, c) => a - c)
  const dotMs = (sorted[Math.floor(sorted.length * 0.25)] ?? 6) * HOP_SEC * 1000
  const keyer = new MorseKeyer(dotMs)
  let prev = false
  for (let f = 0; f < frames; f++) {
    const t = f * HOP_SEC * 1000
    if (on[f] !== prev) {
      if (on[f]) keyer.down(t)
      else keyer.up(t)
      prev = on[f]
    }
    keyer.tick(t)
  }
  const end = frames * HOP_SEC * 1000
  if (prev) keyer.up(end)
  keyer.tick(end + 60_000)
  const st = keyer.state()

  const step = Math.max(1, Math.ceil(frames / 600))
  const envelope: number[] = []
  const onView: boolean[] = []
  for (let f = 0; f < frames; f += step) {
    let m = -Infinity
    let any = false
    for (let k = f; k < Math.min(frames, f + step); k++) {
      m = Math.max(m, x[k])
      any ||= on[k]
    }
    envelope.push(Math.min(1, Math.max(0, (m - th.lo) / Math.max(1e-6, th.hi - th.lo))))
    onView.push(any)
  }
  const text = keyer.text()
  const finalSegs = segments(on).filter((k) => k >= 2)
  const unknown = text.replace(/\s/g, '').length ? (text.match(/#/g)?.length ?? 0) / text.replace(/\s/g, '').length : 1
  const confidence = finalSegs.length >= 6 ? Math.round(regularity(finalSegs) * Math.max(0, 1 - 2 * unknown) * 100) / 100 : 0
  return {
    freq: Math.round(freq),
    confidence,
    text,
    code: st.code,
    wpm: Math.round(1200 / st.dotMs),
    contrast: Math.round(th.hi - th.lo),
    envelope,
    on: onView,
  }
}
