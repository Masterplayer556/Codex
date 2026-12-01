import { describe, expect, it } from 'vitest'
import { caesarCrack, caesarDecrypt, caesarEncrypt } from './caesar'

const latin = { umlaut: 'without' as const }

describe('Caesar', () => {
  it('Caesar +3: HALLO WELT → KDOOR ZHOW', () => {
    expect(caesarEncrypt('HALLO WELT', { ...latin, shift: 3 })).toBe('KDOOR ZHOW')
    expect(caesarDecrypt('KDOOR ZHOW', { ...latin, shift: 3 })).toBe('HALLO WELT')
  })

  it('ROT13: KDOOR ZHOW → XQBBE MUBJ (und zurück)', () => {
    expect(caesarEncrypt('KDOOR ZHOW', { ...latin, shift: 13 })).toBe('XQBBE MUBJ')
    expect(caesarEncrypt('XQBBE MUBJ', { ...latin, shift: 13 })).toBe('KDOOR ZHOW')
  })

  it('bekanntes Beispiel: THE QUICK BROWN FOX, Verschiebung 23', () => {
    expect(caesarEncrypt('THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG', { ...latin, shift: 23 })).toBe(
      'QEB NRFZH YOLTK CLU GRJMP LSBO QEB IXWV ALD',
    )
  })

  it('Gross-/Kleinschreibung und Satzzeichen bleiben erhalten', () => {
    expect(caesarEncrypt('Hallo, Welt! 123', { ...latin, shift: 3 })).toBe('Kdoor, Zhow! 123')
  })

  it('Umlautmodus «ohne»: Grüße → Gruesse, dann verschoben', () => {
    expect(caesarEncrypt('Grüße', { umlaut: 'without', shift: 1 })).toBe('Hsvfttf')
  })

  it('Umlautmodus «mit»: Alphabet A–Z ÄÖÜẞ (30 Zeichen)', () => {
    expect(caesarEncrypt('Z', { umlaut: 'with', shift: 1 })).toBe('Ä')
    expect(caesarEncrypt('Grüße', { umlaut: 'with', shift: 1 })).toBe('Hsßaf')
    expect(caesarDecrypt('Hsßaf', { umlaut: 'with', shift: 1 })).toBe('Grüße')
    expect(caesarEncrypt('ẞ', { umlaut: 'with', shift: 1 })).toBe('A')
  })

  it('eigenes Alphabet mit Ziffern', () => {
    const o = { umlaut: 'without' as const, alphabet: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', shift: 3 }
    expect(caesarEncrypt('XYZ 123', o)).toBe('012 456')
    expect(caesarDecrypt('012 456', o)).toBe('XYZ 123')
  })

  it('Knacken: richtige Verschiebung auf Platz 1', () => {
    const top = caesarCrack('KDOOR ZHOW', latin)[0]
    expect(top.shift).toBe(3)
    expect(top.text).toBe('HALLO WELT')
    expect(top.lang).toBe('de')
  })

  it('Knacken: englischer Text', () => {
    const plain = 'The quick brown fox jumps over the lazy dog and runs into the forest'
    const r = caesarCrack(caesarEncrypt(plain, { ...latin, shift: 11 }), latin)
    expect(r[0].shift).toBe(11)
    expect(r[0].text).toBe(plain)
    expect(r[0].lang).toBe('en')
    expect(r[0].probability).toBeGreaterThan(0.99)
  })

  it('Knacken: 25 Kandidaten, Wahrscheinlichkeiten ergeben 100 %', () => {
    const r = caesarCrack('Wkh vwrub ehjlqv', latin)
    expect(r).toHaveLength(25)
    expect(r.reduce((s, c) => s + c.probability, 0)).toBeCloseTo(1, 6)
  })

  it('Knacken mit Umlauten', () => {
    const plain = 'Die Bären schlafen über den Winter in einer Höhle'
    const r = caesarCrack(caesarEncrypt(plain, { umlaut: 'with', shift: 7 }), { umlaut: 'with' })
    expect(r).toHaveLength(29)
    expect(r[0].shift).toBe(7)
    expect(r[0].text).toBe(plain)
  })
})
