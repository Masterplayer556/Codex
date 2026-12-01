import { describe, expect, it } from 'vitest'
import { ALL_SYMBOLS, codeToLetter, letterToCode, parseCode, pigpenDecode, pigpenEncode, tokensFromString, tokensToString } from './pigpen'

describe('Pigpen', () => {
  it('klassische Variante: A–I Raster, J–R mit Punkt, S–V X, W–Z X mit Punkt', () => {
    expect(letterToCode('A', 'classic')).toBe('g00')
    expect(letterToCode('E', 'classic')).toBe('g11')
    expect(letterToCode('I', 'classic')).toBe('g22')
    expect(letterToCode('J', 'classic')).toBe('g00.')
    expect(letterToCode('R', 'classic')).toBe('g22.')
    expect(letterToCode('S', 'classic')).toBe('xn')
    expect(letterToCode('T', 'classic')).toBe('xw')
    expect(letterToCode('U', 'classic')).toBe('xe')
    expect(letterToCode('V', 'classic')).toBe('xs')
    expect(letterToCode('W', 'classic')).toBe('xn.')
    expect(letterToCode('Z', 'classic')).toBe('xs.')
  })

  it('alternative Variante: J–M X, N–V Raster mit Punkt', () => {
    expect(letterToCode('J', 'alternate')).toBe('xn')
    expect(letterToCode('M', 'alternate')).toBe('xs')
    expect(letterToCode('N', 'alternate')).toBe('g00.')
    expect(letterToCode('V', 'alternate')).toBe('g22.')
    expect(letterToCode('W', 'alternate')).toBe('xn.')
  })

  it('jede Variante nutzt alle 26 Symbole genau einmal', () => {
    for (const v of ['classic', 'alternate'] as const) {
      const codes = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((l) => letterToCode(l, v))
      expect(new Set(codes)).toEqual(new Set(ALL_SYMBOLS))
      for (const l of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') expect(codeToLetter(letterToCode(l, v)!, v)).toBe(l)
    }
  })

  it('Text → Pigpen → Text, Leerzeichen und Satzzeichen bleiben', () => {
    const tokens = pigpenEncode('Hallo Welt!', 'classic', 'without')
    expect(tokens.filter((t) => t.kind === 'symbol')).toHaveLength(9)
    expect(pigpenDecode(tokens, 'classic')).toBe('HALLO WELT!')
  })

  it('Umlaute: «ohne» schreibt um, «mit» lässt sie als Zeichen stehen', () => {
    expect(pigpenDecode(pigpenEncode('Grüße', 'classic', 'without'), 'classic')).toBe('GRUESSE')
    const withU = pigpenEncode('Grüße', 'classic', 'with')
    expect(withU[2]).toEqual({ kind: 'char', ch: 'ü' })
  })

  it('Symbole lesen', () => {
    expect(parseCode('g12.')).toEqual({ shape: 'grid', r: 1, c: 2, dot: true })
    expect(parseCode('xw')).toEqual({ shape: 'x', dir: 'w', dot: false })
    expect(parseCode('g33')).toBeNull()
  })

  it('Textform hin und zurück', () => {
    const tokens = pigpenEncode('Hi du!', 'classic', 'without')
    const s = tokensToString(tokens)
    expect(s).toBe('g21 g22 / g10 xe "!"')
    expect(tokensFromString(s)).toEqual(tokens)
  })
})
