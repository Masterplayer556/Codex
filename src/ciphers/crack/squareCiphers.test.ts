import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseQuadgrams, quadgramScorer } from '../../lang/quadgrams'
import { bifidEncrypt } from '../bifid'
import { foursquareEncrypt } from '../foursquare'
import { onlyAlphabet, ABC25 } from '../squares'
import { bifidCrack, foursquareCrack } from './squareCiphers'

const buf = readFileSync('src/lang/quadgrams-de.bin')
const score = quadgramScorer(parseQuadgrams(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), 'de'))

const PLAIN =
  'Am naechsten Morgen gingen wir frueh los, denn der Weg zur alten Muehle war weit und das Wetter sollte am Nachmittag schlechter werden. ' +
  'Unterwegs erzaehlte der Grossvater von den Wintern seiner Kindheit, als der See jedes Jahr zufror und die ganze Familie darauf Schlittschuh lief. ' +
  'Bei der Muehle angekommen setzten wir uns auf die Bank vor dem Haus und assen das Brot, das die Mutter am Abend gebacken hatte.'

const share = (a: string, b: string) => {
  let same = 0
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] === b[i]) same++
  return same / Math.max(a.length, 1)
}

describe('Quadrat-Verfahren knacken (I13)', () => {
  it('zu kurzer Text: null', () => {
    expect(bifidCrack('ABCDEFG', 5)).toBeNull()
    expect(foursquareCrack('ABCDEFG')).toBeNull()
  })

  it('Bifid mit Blocklänge 5', () => {
    const c = bifidEncrypt(PLAIN, { key: 'WINTERABEND', period: 5 })
    const best = bifidCrack(c, 5, { score, goodPerLetter: -10.6, budgetMs: 25000, seed: 7 })![0]
    expect(share(best.text, onlyAlphabet(PLAIN, ABC25))).toBeGreaterThan(0.9)
  }, 40000)

  it('Vierquadrat', () => {
    const c = foursquareEncrypt(PLAIN, { key1: 'GROSSVATER', key2: 'MUEHLE' })
    const best = foursquareCrack(c, { score, goodPerLetter: -10.6, budgetMs: 30000, seed: 3 })![0]
    expect(share(best.text, onlyAlphabet(PLAIN, ABC25))).toBeGreaterThan(0.9)
  }, 45000)
})
