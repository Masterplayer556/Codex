/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseQuadgrams, quadgramScorer, type QuadLang } from '../lang/quadgrams'
import { substitutionAlphabet, substitutionCrack, substitutionDecrypt, substitutionEncrypt } from './substitution'

const load = (l: QuadLang) => {
  const b = readFileSync(`src/lang/quadgrams-${l}.bin`)
  return quadgramScorer(parseQuadgrams(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), l))
}
const scorers = { de: load('de'), en: load('en') }

describe('Substitution', () => {
  it('Schlüsselwort und Geheimalphabet', () => {
    expect(substitutionAlphabet('Geheimnis')).toBe('GEHIMNSABCDFJKLOPQRTUVWXYZ')
    const c = substitutionEncrypt('Hallo Welt!', 'QWERTZUIOPASDFGHJKLYXCVBNM')
    expect(c).toBe('Iqssg Vtsy!')
    expect(substitutionDecrypt(c, 'QWERTZUIOPASDFGHJKLYXCVBNM')).toBe('Hallo Welt!')
  })

  it('knackt deutschen und englischen Text', () => {
    const key = 'QWERTZUIOPASDFGHJKLYXCVBNM'
    const de = 'Der Treffpunkt hat sich geaendert. Wir sammeln uns morgen frueh um acht am alten Bahnhof. Bring die Unterlagen mit und erzaehl niemandem davon, sonst ist alles verloren.'
    const r = substitutionCrack(substitutionEncrypt(de, key), scorers)!
    expect(r[0].lang).toBe('de')
    expect(r[0].text).toBe(de)
    const en = 'The meeting point has changed. We will gather at the old railway station tomorrow morning at eight. Bring the documents and do not tell anyone about our plan until we arrive.'
    const r2 = substitutionCrack(substitutionEncrypt(en, 'ZEBRAS'), scorers)!
    expect(r2[0].lang).toBe('en')
    expect(r2[0].text).toBe(en)
  }, 30000)
})
