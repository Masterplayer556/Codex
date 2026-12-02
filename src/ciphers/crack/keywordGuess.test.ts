import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { WORDS_DE, WORDS_EN } from '../../converters/t9words'
import { parseQuadgrams, quadgramScorer } from '../../lang/quadgrams'
import { bifidEncrypt } from '../bifid'
import { playfairEncrypt } from '../playfair'
import { vigenereEncrypt } from '../vigenere'
import { keywordGuess, keywordList } from './keywordGuess'

const load = (l: 'de' | 'en') => {
  const buf = readFileSync(`src/lang/quadgrams-${l}.bin`)
  return quadgramScorer(parseQuadgrams(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), l))
}
const scorers = { de: load('de'), en: load('en') }
const words = keywordList(WORDS_DE, WORDS_EN)

describe('Schlüsselwort per Wörterbuch (I9)', () => {
  it('Vigenère mit kurzem Text', () => {
    const c = vigenereEncrypt('Treffpunkt morgen um acht beim alten Bahnhof', { key: 'SCHULE', umlaut: 'without' })
    expect(keywordGuess('vigenere', c, words, scorers)[0].key).toBe('SCHULE')
  })
  it('Playfair', () => {
    const c = playfairEncrypt('Der Schatz liegt unter der grossen Eiche am Waldrand', { key: 'FREUNDE' })
    // FREUND und FREUNDE ergeben dasselbe Quadrat
    expect(keywordGuess('playfair', c, words, scorers)[0].key).toMatch(/^FREUNDE?$/)
  })
  it('Bifid mit Blocklänge', () => {
    const c = bifidEncrypt('Wir treffen uns heute Abend vor dem Kino in der Stadt', { key: 'WASSER', period: 5 })
    expect(keywordGuess('bifid', c, words, scorers, { period: 5 })[0].key).toBe('WASSER')
  })
})
