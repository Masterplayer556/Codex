import { describe, expect, it } from 'vitest'
import { buildDictionary, multitapDecode, multitapEncode, t9Decode, t9Encode } from './t9'
import { WORDS_DE, WORDS_EN } from './t9words'

describe('Handy-Tastatur', () => {
  it('Multi-Tap hin und zurück', () => {
    expect(multitapEncode('Hallo Welt')).toBe('44 2 555 555 666 0 9 33 555 8')
    expect(multitapDecode('44 2 555 555 666 0 9 33 555 8')).toBe('hallo welt')
    expect(multitapDecode('4433555 555666')).toBe('hello')
    expect(multitapDecode('abc')).toBeNull()
  })

  it('T9 mit Wörterbuch', () => {
    expect(t9Encode('Treffen wir uns morgen')).toBe('8733336 947 867 667436')
    const dict = buildDictionary(WORDS_DE, WORDS_EN)
    const r = t9Decode('8733336 947 867 667436', dict)!
    expect(r.map((w) => w.options[0])).toEqual(['treffen', 'wir', 'uns', 'morgen'])
    expect(t9Decode('4663', dict)![0].options).toContain('home')
    expect(t9Decode('4663', dict)![0].options).toContain('good')
    // unbekanntes Wort: geraten, aber ein Ergebnis
    const g = t9Decode('2662735', dict)![0]
    expect(g.options.length).toBeGreaterThan(0)
  })
})
