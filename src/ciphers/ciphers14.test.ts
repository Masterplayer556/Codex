import { describe, expect, it } from 'vitest'
import { affineCrack, affineDecrypt, affineEncrypt, validA } from './affine'
import { baconDecode, baconEncode } from './bacon'
import { columnarDecrypt, columnarEncrypt, columnOrder } from './columnar'
import { DEFAULT_ENIGMA, enigma, parsePlugboard, step, type EnigmaSettings } from './enigma'
import { polybiusDecode, polybiusEncode } from './polybius'

describe('Enigma', () => {
  it('Standardstellung I-II-III, UKW B, AAA: AAAAA → BDZGO', () => {
    expect(enigma('AAAAA', DEFAULT_ENIGMA).output).toBe('BDZGO')
  })
  it('ist umkehrbar (gleiche Einstellung ver- und entschlüsselt)', () => {
    const s: EnigmaSettings = { rotors: ['IV', 'II', 'V'], reflector: 'C', rings: [4, 10, 21], positions: [6, 0, 19], plugboard: 'AB CD EF GH' }
    const c = enigma('Treffpunkt morgen um acht', s).output
    expect(enigma(c, s).output).toBe('TREFFPUNKT MORGEN UM ACHT')
  })
  it('kein Buchstabe wird zu sich selbst', () => {
    const c = enigma('A'.repeat(200), DEFAULT_ENIGMA).output
    expect(c.includes('A')).toBe(false)
  })
  it('Doppelschritt der mittleren Walze (ADU → ADV → AEW → BFX)', () => {
    let p: [number, number, number] = [0, 3, 20]
    const seen: string[] = []
    for (let i = 0; i < 3; i++) {
      p = step(p, ['I', 'II', 'III'])
      seen.push(p.map((x) => String.fromCharCode(65 + x)).join(''))
    }
    expect(seen).toEqual(['ADV', 'AEW', 'BFX'])
  })
  it('Ringstellung: I-II-III, Ringe BBB, AAA: AAAAA → EWTYX', () => {
    expect(enigma('AAAAA', { ...DEFAULT_ENIGMA, rings: [1, 1, 1] }).output).toBe('EWTYX')
  })
  it('Steckerbrett prüft doppelte Buchstaben', () => {
    expect(parsePlugboard('AB CD')).not.toBeNull()
    expect(parsePlugboard('AB AC')).toBeNull()
    expect(parsePlugboard('A')).toBeNull()
  })
})

describe('Affine Chiffre', () => {
  it('a = 5, b = 8: AFFINE CIPHER → IHHWVC SWFRCP', () => {
    expect(affineEncrypt('AFFINE CIPHER', { a: 5, b: 8, umlaut: 'without' })).toBe('IHHWVC SWFRCP')
    expect(affineDecrypt('IHHWVC SWFRCP', { a: 5, b: 8, umlaut: 'without' })).toBe('AFFINE CIPHER')
  })
  it('a muss teilerfremd sein', () => {
    expect(validA(26)).toEqual([1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25])
    expect(() => affineEncrypt('A', { a: 2, b: 0, umlaut: 'without' })).toThrow()
  })
  it('Knacken findet a und b', () => {
    const c = affineEncrypt('Morgen treffen wir uns am alten Bahnhof', { a: 7, b: 3, umlaut: 'without' })
    const best = affineCrack(c, { umlaut: 'without' })[0]
    expect([best.a, best.b]).toEqual([7, 3])
  })
})

describe('Bacon', () => {
  it('26 Buchstaben', () => {
    expect(baconEncode('Hi')).toBe('AABBB ABAAA')
    expect(baconDecode('AABBB ABAAA')).toBe('HI')
    expect(baconDecode('aabbb abaaa / 00000')).toBe('HI A')
  })
  it('24 Buchstaben (I = J, U = V)', () => {
    expect(baconEncode('JV', '24')).toBe(baconEncode('IU', '24'))
    expect(baconDecode(baconEncode('Hallo Welt', '24'), '24')).toBe('HALLO WELT')
  })
  it('ungültig', () => {
    expect(baconDecode('ABAB')).toBeNull()
    expect(baconDecode('XYZ')).toBeNull()
  })
})

describe('Polybios und Klopfcode', () => {
  it('Zahlen', () => {
    expect(polybiusEncode('Hallo Welt')).toBe('23 11 31 31 34 / 52 15 31 44')
    expect(polybiusDecode('23 11 31 31 34 / 52 15 31 44')).toBe('HALLO WELT')
  })
  it('mit Schlüsselwort', () => {
    expect(polybiusDecode(polybiusEncode('GEHEIM', 'numbers', 'CODEX'), 'numbers', 'CODEX')).toBe('GEHEIM')
  })
  it('Klopfcode: K wird C', () => {
    const c = polybiusEncode('Kino', 'tap')
    expect(c.startsWith('· ···')).toBe(true)
    expect(polybiusDecode(c, 'tap')).toBe('CINO')
  })
})

describe('Spaltentransposition', () => {
  it('Reihenfolge der Spalten', () => {
    expect(columnOrder('ZEBRAS')).toEqual([4, 2, 1, 3, 5, 0])
  })
  it('Wikipedia-Beispiel ZEBRAS', () => {
    const plain = 'WEAREDISCOVEREDFLEEATONCEQKJEU'
    const c = columnarEncrypt(plain, 'ZEBRAS')
    expect(c).toBe('EVLNEACDTKESEAQROFOJDEECUWIREE')
    expect(columnarDecrypt(c, 'ZEBRAS')).toBe(plain)
  })
  it('unvollständige letzte Zeile und Leerzeichen', () => {
    const c = columnarEncrypt('Treffpunkt um acht', 'GEHEIM')
    expect(columnarDecrypt(c, 'GEHEIM')).toBe('Treffpunkt um acht')
  })
})
