import { describe, expect, it } from 'vitest'
import { base32Decode, base32Encode } from './base32'
import { brailleToText, textToBraille } from './braille'
import { crc32, md5, sha1, sha256 } from './hash'
import { spell, unspell } from './nato'
import { parseTime } from './timestamp'

describe('Braille', () => {
  it('Buchstaben, Ziffern, Umlaute', () => {
    expect(textToBraille('Hallo 2026')).toBe('⠓⠁⠇⠇⠕ ⠼⠃⠚⠃⠋')
    expect(brailleToText('⠓⠁⠇⠇⠕ ⠼⠃⠚⠃⠋')).toBe('hallo 2026')
    expect(brailleToText(textToBraille('Grüße!'))).toBe('grüße!')
  })
})

describe('Buchstabiertafeln', () => {
  it('NATO und zurück', () => {
    expect(spell('SOS 1')).toBe('Sierra Oscar Sierra / One')
    expect(unspell('Sierra Oscar Sierra / One')).toBe('SOS 1')
    expect(unspell('alpha bravo')).toBe('AB')
  })
  it('DIN 5009', () => {
    expect(spell('Köln', 'din')).toBe('Köln Umlaut-Offenbach Leipzig Nürnberg')
    expect(unspell('Köln Umlaut-Offenbach Leipzig Nürnberg')).toBe('KÖLN')
  })
  it('unbekanntes Wort', () => {
    expect(unspell('Alfa Banane')).toBeNull()
  })
})

describe('Hashes', () => {
  it('bekannte Werte', () => {
    expect(md5('')).toBe('d41d8cd98f00b204e9800998ecf8427e')
    expect(md5('The quick brown fox jumps over the lazy dog')).toBe('9e107d9d372bb6826bd81d3542a419d6')
    expect(sha1('abc')).toBe('a9993e364706816aba3e25717850c26c9cd0d89d')
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    expect(sha256('x'.repeat(100))).toHaveLength(64)
    expect(crc32('123456789')).toBe('cbf43926')
  })
  it('UTF-8', () => {
    expect(md5('ä')).toBe('8419b71c87a225a2c70b50486fbee545')
  })
})

describe('Base32', () => {
  it('RFC 4648', () => {
    expect(base32Encode('foobar')).toBe('MZXW6YTBOI======')
    expect(base32Decode('MZXW6YTBOI======')).toBe('foobar')
    expect(base32Decode(base32Encode('Grüße'))).toBe('Grüße')
    expect(() => base32Decode('1!')).toThrow()
  })
})

describe('Zeitstempel', () => {
  it('Sekunden, Millisekunden, Datum', () => {
    expect(parseTime('0')?.iso).toBe('1970-01-01T00:00:00.000Z')
    expect(parseTime('1700000000')?.iso).toBe('2023-11-14T22:13:20.000Z')
    expect(parseTime('1700000000000')).toMatchObject({ wasMs: true, seconds: 1700000000 })
    expect(parseTime('2023-11-14T22:13:20Z')?.seconds).toBe(1700000000)
    expect(parseTime('02.12.2026')?.ms).toBe(new Date(2026, 11, 2).getTime())
    expect(parseTime('morgen')).toBeNull()
  })
})
