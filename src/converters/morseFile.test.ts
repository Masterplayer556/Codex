import { describe, expect, it } from 'vitest'
import { morseTimeline, textToMorse } from './morse'
import { findMorseInAudio } from './morseFile'

const SR = 22050

function morseTone(text: string, wpm: number, freq: number, amp: number, lead = 0.5): Float32Array {
  const tl = morseTimeline(textToMorse(text).code, wpm)
  const total = tl.reduce((s, x) => s + x.ms, 0) / 1000 + 2 * lead
  const out = new Float32Array(Math.ceil(total * SR))
  let t = lead
  for (const seg of tl) {
    const n = Math.round((seg.ms / 1000) * SR)
    if (seg.on) {
      const s0 = Math.round(t * SR)
      for (let i = 0; i < n; i++) {
        // weiche Flanken (5 ms) wie bei echten Sendern
        const edge = Math.min(1, i / (0.005 * SR), (n - i) / (0.005 * SR))
        out[s0 + i] += amp * edge * Math.sin((2 * Math.PI * freq * (s0 + i)) / SR)
      }
    }
    t += seg.ms / 1000
  }
  return out
}

/** «Musik»: wechselnde Akkorde aus Sinustönen mit Obertönen und etwas Rauschen */
function music(len: number, seed = 3): Float32Array {
  const out = new Float32Array(len)
  let r = seed
  const rand = () => ((r = (r * 1103515245 + 12345) % 2147483648) / 2147483648)
  const noteLen = Math.round(0.4 * SR)
  for (let s = 0; s < len; s += noteLen) {
    const notes = [0, 1, 2].map(() => 110 * 2 ** (Math.floor(rand() * 36) / 12))
    for (let i = s; i < Math.min(len, s + noteLen); i++) {
      let v = 0
      for (const f of notes) for (let h = 1; h <= 4; h++) v += (0.12 / h) * Math.sin((2 * Math.PI * f * h * i) / SR)
      out[i] = v + (rand() - 0.5) * 0.05
    }
  }
  return out
}

describe('Morse in Audiodateien', () => {
  it('findet Morse ohne Musik', () => {
    const r = findMorseInAudio(morseTone('CQ CQ DE CODEX', 18, 650, 0.5), SR)!
    expect(r.text).toBe('CQ CQ DE CODEX')
    expect(Math.abs(r.freq - 650)).toBeLessThan(50)
  })

  it('findet leises Morse unter Musik', () => {
    const tone = morseTone('TREFFPUNKT BAHNHOF UM ACHT', 15, 1150, 0.12)
    const mix = music(tone.length)
    for (let i = 0; i < tone.length; i++) mix[i] += tone[i]
    const r = findMorseInAudio(mix, SR)!
    expect(r.text).toBe('TREFFPUNKT BAHNHOF UM ACHT')
    expect(r.confidence).toBeGreaterThan(0.7)
    expect(Math.abs(r.freq - 1150)).toBeLessThan(50)
    expect(r.wpm).toBeGreaterThan(10)
  })

  it('reine Musik: nichts oder geringe Sicherheit', () => {
    const r = findMorseInAudio(music(SR * 8), SR)
    expect(r === null || r.confidence < 0.5).toBe(true)
  })
})
