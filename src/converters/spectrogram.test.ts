import { describe, expect, it } from 'vitest'
import { decodeSpectro, encodeWav, mixInto, spectrogram, synthesize, textColumns } from './spectrogram'

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

describe('Spektrogramm', () => {
  it('Pixelschrift: Zellen à 6 Spalten, Leerzeichen eine leere Zelle', () => {
    expect(textColumns('HI')).toHaveLength(12)
    expect(textColumns('H I')).toHaveLength(18)
    expect(textColumns('Ä')).toHaveLength(12) // AE
  })

  it('verstecken und automatisch wiederfinden', () => {
    const r = decodeSpectro(synthesize('HALLO WELT 2026'), 44100)
    expect(r?.text).toBe('HALLO WELT 2026')
    expect(r?.band).toBe('audible')
  })

  it('alle Tempi und das hohe Band', () => {
    for (const tempo of ['slow', 'fast'] as const) expect(decodeSpectro(synthesize('CODEX', { tempo }), 44100)?.text).toBe('CODEX')
    expect(decodeSpectro(synthesize('GEHEIM', { band: 'high' }), 44100)?.text).toBe('GEHEIM')
  })

  it('mit Rauschen und in einem anderen Ton versteckt', () => {
    const rand = rng(3)
    const hidden = synthesize('TREFFPUNKT 8 UHR', { band: 'high' })
    const base = Float32Array.from({ length: hidden.length + 44100 }, (_, i) => 0.3 * Math.sin((2 * Math.PI * 440 * i) / 44100) + (rand() - 0.5) * 0.05)
    const mixed = mixInto(base, hidden, 0.3)
    expect(decodeSpectro(mixed, 44100)?.text).toBe('TREFFPUNKT 8 UHR')
  })

  it('reines Rauschen ergibt nichts', () => {
    const rand = rng(5)
    expect(decodeSpectro(Float32Array.from({ length: 44100 * 2 }, () => (rand() - 0.5) * 0.2), 44100)).toBeNull()
  })

  it('Spektrogramm und WAV', () => {
    const s = spectrogram(synthesize('A'), 44100)
    expect(s.bins).toBe(512)
    expect(s.frames).toBeGreaterThan(10)
    expect(encodeWav(new Float32Array(100)).size).toBe(244)
  })
})
