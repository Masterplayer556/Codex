import { describe, expect, it } from 'vitest'
import { atbash } from './atbash'
import { digraphs, playfairDecrypt, playfairEncrypt, playfairSquare } from './playfair'
import { railFenceCrack, railFenceDecrypt, railFenceEncrypt, railGrid } from './railfence'
import { vigenereDecrypt, vigenereEncrypt } from './vigenere'

describe('Atbash', () => {
  it('spiegelt das Alphabet und ist umkehrbar', () => {
    expect(atbash('Hallo Welt', { umlaut: 'without' })).toBe('Szool Dvog')
    expect(atbash(atbash('Codex 2026!', { umlaut: 'without' }), { umlaut: 'without' })).toBe('Codex 2026!')
  })
  it('mit Umlauten: A ↔ ẞ, Ä ↔ D (30 Zeichen)', () => {
    expect(atbash('AÄ', { umlaut: 'with' })).toBe('ẞD')
  })
  it('eigenes Alphabet', () => {
    expect(atbash('ABC', { umlaut: 'without', alphabet: 'ABCD' })).toBe('DCB')
  })
})

describe('Rail Fence', () => {
  it('klassisches Beispiel mit 3 Schienen', () => {
    expect(railFenceEncrypt('WEAREDISCOVEREDFLEEATONCE', { rails: 3 })).toBe('WECRLTEERDSOEEFEAOCAIVDEN')
    expect(railFenceDecrypt('WECRLTEERDSOEEFEAOCAIVDEN', { rails: 3 })).toBe('WEAREDISCOVEREDFLEEATONCE')
  })
  it('Leerzeichen behalten oder entfernen', () => {
    const c = railFenceEncrypt('HALLO WELT', { rails: 2 })
    expect(railFenceDecrypt(c, { rails: 2 })).toBe('HALLO WELT')
    expect(railFenceEncrypt('HALLO WELT', { rails: 2, removeSpaces: true })).toBe('HLOETALWL')
  })
  it('Zickzack-Raster', () => {
    expect(railGrid('ABCDE', { rails: 3 }).map((r) => r.map((c) => c || '.').join(''))).toEqual(['A...E', '.B.D.', '..C..'])
  })
  it('Knacken findet die Schienenzahl', () => {
    const plain = 'Das Wetter ist heute schoen und wir gehen spazieren'
    const best = railFenceCrack(railFenceEncrypt(plain, { rails: 4 }))[0]
    expect(best.rails).toBe(4)
    expect(best.text).toBe(plain)
  })
})

describe('Playfair', () => {
  it('Quadrat aus Schlüsselwort, J = I', () => {
    expect(playfairSquare('PLAYFAIR EXAMPLE').join('')).toBe('PLAYFIREXMBCDGHKNOQSTUVWZ')
  })
  it('Paare: gleiche Buchstaben trennt X, ungerade Länge wird aufgefüllt', () => {
    expect(digraphs('HIDE THE GOLD IN THE TREE STUMP')).toEqual(['HI', 'DE', 'TH', 'EG', 'OL', 'DI', 'NT', 'HE', 'TR', 'EX', 'ES', 'TU', 'MP'])
    expect(digraphs('HALLO')).toEqual(['HA', 'LX', 'LO'])
  })
  it('Wikipedia-Beispiel ver- und entschlüsseln', () => {
    const c = playfairEncrypt('Hide the gold in the tree stump', { key: 'playfair example' })
    expect(c).toBe('BM OD ZB XD NA BE KU DM UI XM MO UV IF')
    expect(playfairDecrypt(c, { key: 'playfair example' })).toBe('HIDETHEGOLDINTHETREESTUMP')
    expect(playfairDecrypt(c, { key: 'playfair example', removeFillers: false })).toBe('HIDETHEGOLDINTHETREXESTUMP')
  })
  it('Füller entfernen: HALLO und Endung', () => {
    const c = playfairEncrypt('HALLO WELT', { key: 'CODEX' })
    expect(playfairDecrypt(c, { key: 'CODEX' })).toBe('HALLOWELT')
    expect(playfairDecrypt(playfairEncrypt('HALLO', { key: 'CODEX' }), { key: 'CODEX' })).toBe('HALLO')
  })
  it('ungerade Länge beim Entschlüsseln ist ein Fehler', () => {
    expect(() => playfairDecrypt('ABC', { key: 'X' })).toThrow()
  })
  it('Variante ohne Q', () => {
    expect(playfairSquare('', 'q')).toHaveLength(25)
    expect(playfairSquare('', 'q').includes('J')).toBe(true)
  })
})

describe('Vigenère-Varianten', () => {
  it('Autokey: Wikipedia-Beispiel', () => {
    const o = { key: 'QUEENLY', umlaut: 'without' as const, variant: 'autokey' as const }
    expect(vigenereEncrypt('ATTACKATDAWN', o)).toBe('QNXEPVYTWTWP')
    expect(vigenereDecrypt('QNXEPVYTWTWP', o)).toBe('ATTACKATDAWN')
  })
  it('Beaufort: Ver- und Entschlüsseln sind gleich', () => {
    const o = { key: 'FORTIFICATION', umlaut: 'without' as const, variant: 'beaufort' as const }
    const c = vigenereEncrypt('DEFENDTHEEASTWALLOFTHECASTLE', o)
    expect(c).toBe('CKMPVCPVWPIWUJOGIUAPVWRIWUUK')
    expect(vigenereDecrypt(c, o)).toBe('DEFENDTHEEASTWALLOFTHECASTLE')
  })
  it('Klassisch bleibt unverändert', () => {
    expect(vigenereEncrypt('HALLO', { key: 'KEY', umlaut: 'without' })).toBe('REJVS')
  })
})
