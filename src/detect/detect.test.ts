import { describe, expect, it } from 'vitest'
import { affineEncrypt } from '../ciphers/affine'
import { railFenceEncrypt } from '../ciphers/railfence'
import { vigenereEncrypt } from '../ciphers/vigenere'
import { decodeA1Z26, decodeBase64, decodeBinary, decodeDecimalCodes, decodeHex, parseNumberLiteral } from './decoders'
import { CALIBRATION_CHARS, PRIORS, calibrationWeight, detectSync } from './detect'
import { rot } from '../ciphers/rot47'

const top = (s: string) => detectSync(s).candidates[0]

describe('Decoder', () => {
  it('Base64, Hex, Binär, Dezimal, A1Z26', () => {
    expect(decodeBase64('SGFsbG8=')).toBe('Hallo')
    expect(decodeBase64('SGFsbG8')).toBe('Hallo')
    expect(decodeBase64('Test')).toBeNull()
    expect(decodeHex('48 61 6c 6c 6f')).toBe('Hallo')
    expect(decodeHex('0x48 0x69')).toBe('Hi')
    expect(decodeBinary('01001000 01101001')).toBe('Hi')
    expect(decodeBinary('11111111')).toBeNull()
    expect(decodeDecimalCodes('72 97 108 108 111')).toBe('Hallo')
    expect(decodeDecimalCodes('1 2 3')).toBeNull()
    expect(decodeA1Z26('8-1-12-12-15 23-5-12-20')).toBe('HALLO WELT')
    expect(decodeA1Z26('8 1 12 12 15')).toBe('HALLO')
    expect(decodeA1Z26('8 1 27')).toBeNull()
    expect(parseNumberLiteral('0xFF')).toEqual({ base: 16, digits: 2, value: 255n })
  })

  it('Ausgangschancen ergeben 100 %', () => {
    expect(Object.values(PRIORS).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10)
  })
})

describe('Erkennung: richtiges Verfahren auf Platz 1', () => {
  const cases: [string, string, string, Record<string, unknown>?][] = [
    ['KDOOR ZHOW', 'caesar', 'HALLO WELT', { shift: 3 }],
    ['XQBBE MUBJ', 'caesar', 'HALLO WELT', { shift: 16 }],
    ['Uryyb Jbeyq, guvf vf n frperg zrffntr', 'caesar', 'Hello World, this is a secret message', { shift: 13 }],
    ['Wkh vwrub ehjlqv dw plgqljkw', 'caesar', 'The story begins at midnight', { shift: 3 }],
    ['SGFsbG8gV2VsdA==', 'base64', 'Hallo Welt'],
    ['RGllcyBpc3QgZWluIFRlc3Q=', 'base64', 'Dies ist ein Test'],
    ['48616c6c6f2057656c74', 'hex', 'Hallo Welt'],
    ['01001000 01100001 01101100 01101100 01101111', 'binary', 'Hallo'],
    ['72 97 108 108 111 32 87 101 108 116', 'decimal', 'Hallo Welt'],
    ['8-1-12-12-15 23-5-12-20', 'a1z26', 'HALLO WELT'],
    ['.... .- .-.. .-.. --- / .-- . .-.. -', 'morse', 'HALLO WELT'],
    ['... --- ...', 'morse', 'SOS'],
    ['Das ist ein ganz normaler Satz.', 'plain', 'Das ist ein ganz normaler Satz.'],
    ['The weather is nice today.', 'plain', 'The weather is nice today.'],
    ['0xFF', 'number', '255 = 0xFF = 0b11111111'],
    ['255', 'number', '255 = 0xFF = 0b11111111'],
    ['42', 'number', '42 = 0x2A = 0b101010'],
    ['Szool Dvog', 'atbash', 'Hallo Welt'],
    [rot('Treffpunkt morgen um 8 Uhr am Bahnhof', 'rot47'), 'rot47', 'Treffpunkt morgen um 8 Uhr am Bahnhof'],
    ['AABBB AABAA ABABB ABABB ABBBA / BABBA AABAA ABABB BAABB', 'bacon', 'HELLO WELT'],
    ['⠓⠁⠇⠇⠕ ⠺⠑⠇⠞', 'braille', 'hallo welt'],
    ['Hotel Alfa Lima Lima Oscar', 'nato', 'HALLO'],
    ['JBQWY3DPEBLWK3DU', 'base32', 'Hallo Welt'],
    ['23 11 31 31 34 / 52 15 31 44', 'polybius', 'HALLO WELT'],
    [affineEncrypt('Hallo Welt, wie geht es dir heute?', { a: 7, b: 3, umlaut: 'without' }), 'affine', 'Hallo Welt, wie geht es dir heute?', { a: 7, b: 3 }],
    ['Gsv jfrxp yildm ulc qfnkh levi gsv ozab wlt', 'atbash', 'The quick brown fox jumps over the lazy dog'],
    [railFenceEncrypt('Morgen treffen wir uns am alten Bahnhof', { rails: 3 }), 'railfence', 'Morgen treffen wir uns am alten Bahnhof', { rails: 3 }],
  ]
  for (const [input, method, output, params] of cases) {
    it(`${input} → ${method}`, () => {
      const c = top(input)
      expect(c.method).toBe(method)
      expect(c.output).toBe(output)
      if (params) expect(c.params).toMatchObject(params)
    })
  }

  it('Vigenère mit längerem Text', () => {
    const plain =
      'Am Morgen ging die Familie in den Wald, um Pilze zu sammeln. Der Vater kannte viele gute Plätze, doch es hatte lange nicht geregnet.'
    const enc = vigenereEncrypt(plain, { umlaut: 'without', key: 'GEHEIM' })
    const c = top(enc)
    expect(c.method).toBe('vigenere')
    expect(c.params.key).toBe('GEHEIM')
    expect(c.target?.params.key).toBe('GEHEIM')
  })

  it('Prozentwerte: zwischen 0 und 1, Platz 1 klar vorne bei eindeutigen Fällen', () => {
    const r = detectSync('SGFsbG8gV2VsdA==')
    expect(r.candidates[0].probability).toBeGreaterThan(0.95)
    for (const c of r.candidates) {
      expect(c.probability).toBeGreaterThanOrEqual(0)
      expect(c.probability).toBeLessThanOrEqual(1)
    }
  })

  it('Weiterleitung enthält Eingabe und Einstellungen', () => {
    const c = top('KDOOR ZHOW')
    expect(c.target).toEqual({ path: '/decoder/caesar', params: { input: 'KDOOR ZHOW', mode: 'decrypt', shift: '3' } })
  })

  it('Kalibrierung: kurze Texte bekommen vorsichtigere Prozentwerte', () => {
    expect(calibrationWeight('Hi')).toBeCloseTo(0.3)
    expect(calibrationWeight('x'.repeat(CALIBRATION_CHARS))).toBe(1)
    expect(top('Hi').probability).toBeLessThan(0.5)
    // Kurz, aber eindeutig: bleibt vorne, aber unter «sehr wahrscheinlich»
    const c = top('KDOOR ZHOW')
    expect(c.params).toMatchObject({ shift: 3 })
    expect(c.probability).toBeGreaterThan(0.5)
    expect(c.probability).toBeLessThan(0.9)
    // Lange, eindeutige Eingaben bleiben sicher
    expect(top('Uryyb Jbeyq, guvf vf n frperg zrffntr').probability).toBeGreaterThan(0.95)
  })

  it('leere Eingabe', () => {
    expect(detectSync('   ').candidates).toEqual([])
  })
})
