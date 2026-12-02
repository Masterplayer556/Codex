/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseQuadgrams, quadgramScorer } from '../../lang/quadgrams'
import { enigma } from '../enigma'
import { playfairEncrypt } from '../playfair'
import { vigenereEncrypt } from '../vigenere'
import { autokeyCrack } from './autokey'
import { beaufortCrack } from './beaufort'
import { enigmaCribSearch, enigmaIocSearch } from './enigma'
import { playfairCrack } from './playfair'

const DE =
  'Am Morgen ging die Familie in den Wald, um Pilze zu sammeln. Der Vater kannte viele gute Plaetze, doch es hatte lange nicht geregnet. ' +
  'Nach einer Stunde fanden sie endlich einen grossen Steinpilz unter einer alten Buche, und alle freuten sich sehr darueber.'
const EN =
  'It was a bright cold day in April and the clocks were striking thirteen. Winston Smith slipped quickly through the glass doors of Victory Mansions, ' +
  'though not quickly enough to prevent a swirl of gritty dust from entering along with him.'

describe('Knacken', () => {
  it('Beaufort findet den Schlüssel', () => {
    const c = vigenereEncrypt(DE, { key: 'NEBEL', umlaut: 'without', variant: 'beaufort' })
    const r = beaufortCrack(c)
    expect(r.status).toBe('ok')
    if (r.status === 'ok') {
      expect(r.candidates[0].key).toBe('NEBEL')
      expect(r.candidates[0].text).toBe(DE)
    }
  })

  it('Autokey findet den Schlüssel', () => {
    const c = vigenereEncrypt(EN, { key: 'ORWELL', umlaut: 'without', variant: 'autokey' })
    const best = autokeyCrack(c)![0]
    expect(best.key).toBe('ORWELL')
    expect(best.text).toBe(EN)
  })

  it('Playfair findet das Quadrat (deutscher Text, Quadgramme)', () => {
    const buf = readFileSync('src/lang/quadgrams-de.bin')
    const score = quadgramScorer(parseQuadgrams(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), 'de'))
    const c = playfairEncrypt(DE, { key: 'GEHEIMNIS' })
    const best = playfairCrack(c, { score, goodPerLetter: -11.2, budgetMs: 25000 })![0]
    expect(best.text.slice(0, 30)).toBe('AMMORGENGINGDIEFAMILIEINDENWAL')
  }, 30000)

  it('Enigma mit Crib (Turing-Bombe vereinfacht)', () => {
    const settings = { rotors: ['IV', 'I', 'V'] as const, reflector: 'B' as const, rings: [0, 0, 0] as [number, number, number], positions: [16, 4, 21] as [number, number, number], plugboard: '' }
    const plain = 'WETTERBERICHT FUER HEUTE REGEN IM NORDEN UND SONNE IM SUEDEN'
    const c = enigma(plain, { ...settings, rotors: [...settings.rotors] }).output
    const hits = enigmaCribSearch(c, 'WETTERBERICHT', { offset: 0 })
    expect(hits[0].rotors).toEqual(['IV', 'I', 'V'])
    expect(hits[0].positions).toEqual([16, 4, 21])
    expect(hits[0].text).toBe(plain)
  }, 60000)

  it('Enigma mit Crib an unbekannter Stelle', () => {
    const plain = 'HEUTE KEINE BESONDEREN VORKOMMNISSE WETTERBERICHT KLAR'
    const c = enigma(plain, { rotors: ['II', 'III', 'I'], reflector: 'B', rings: [0, 0, 0], positions: [2, 14, 7], plugboard: '' }).output
    const hits = enigmaCribSearch(c, 'WETTERBERICHT', { rotors: ['I', 'II', 'III'] })
    expect(hits[0].text).toBe(plain)
  }, 60000)

  it('Enigma ohne Crib mit Steckerbrett (langer Text)', () => {
    const plain = (DE + ' ' + DE).toUpperCase()
    const c = enigma(plain, { rotors: ['III', 'I', 'II'], reflector: 'B', rings: [0, 0, 0], positions: [5, 17, 9], plugboard: 'AQ GT' }).output
    const best = enigmaIocSearch(c)[0]
    // Mehrere Grundstellungen ergeben denselben Text (der mittlere Rotor schaltet erst später), darum Text vergleichen
    expect(best.rotors).toEqual(['III', 'I', 'II'])
    expect(best.text).toBe(plain)
  }, 120000)
})
