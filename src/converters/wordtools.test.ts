import { describe, expect, it } from 'vitest'
import { anagrams, buildIndex, letterPattern, patternMatches, wildcard } from './wordtools'

const idx = buildIndex('hallo hello welt otto anna lager regal alles egal ein nie See Größe')

describe('Wortwerkzeuge (I11)', () => {
  it('Buchstabenmuster', () => {
    expect(letterPattern('Hallo')).toBe('ABCCD')
    expect(letterPattern('OTTO')).toBe('ABBA')
  })
  it('findet Wörter mit gleichem Muster', () => {
    expect(patternMatches('XQZZY', idx)).toEqual(['HALLO', 'HELLO'])
    expect(patternMatches('KLLK', idx).sort()).toEqual(['ANNA', 'OTTO'])
  })
  it('Anagramme und Teilwörter', () => {
    const r = anagrams('Lager', idx)
    expect(r.exact).toEqual(['REGAL'])
    expect(r.partial).toContain('EGAL')
    expect(anagrams('nie', idx).exact).toEqual(['EIN'])
  })
  it('Lücken-Suche mit ? und *', () => {
    expect(wildcard('h?llo', idx).sort()).toEqual(['HALLO', 'HELLO'])
    expect(wildcard('*gal', idx).sort()).toEqual(['EGAL', 'REGAL'])
    expect(wildcard('GROESSE', idx)).toEqual(['GROESSE'])
  })
})
