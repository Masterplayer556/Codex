import { describe, expect, it } from 'vitest'
import { playfairEncrypt } from '../ciphers/playfair'
import { vigenereEncrypt } from '../ciphers/vigenere'
import { columnarEncrypt } from '../ciphers/columnar'
import { fingerprint } from './fingerprint'

const DE =
  'Am naechsten Morgen gingen wir frueh los, denn der Weg zur alten Muehle war weit und das Wetter sollte am Nachmittag schlechter werden. Unterwegs erzaehlte der Grossvater von den Wintern seiner Kindheit.'

describe('Chiffre-Fingerabdruck (I8)', () => {
  it('Transposition: Buchstaben unverändert', () => {
    expect(fingerprint(columnarEncrypt(DE, 'SCHLUESSEL')).hints[0]).toBe('fp.transposition')
  })
  it('Vigenère: niedriger Koinzidenzindex', () => {
    expect(fingerprint(vigenereEncrypt(DE, { key: 'GEHEIMNIS', umlaut: 'without' })).hints).toContain('fp.polyStrong')
  })
  it('Playfair: gerade Anzahl, kein J, keine Doppelbuchstaben im Paar', () => {
    expect(fingerprint(playfairEncrypt(DE, { key: 'MUEHLE' })).hints).toContain('fp.playfair')
  })
  it('ADFGVX und Polybios an den Zeichen', () => {
    expect(fingerprint('ADFGX VXAFD GGAXD FVAXD').hints).toContain('fp.adfgvx')
    expect(fingerprint('23 15 31 31 34').hints).toContain('fp.polybius')
  })
})
