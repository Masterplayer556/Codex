import { describe, expect, it } from 'vitest'
import { makeAlphabet, swapCase, transliterate, validateAlphabet } from './alphabet'

describe('Alphabet', () => {
  it('Umlautmodus «ohne»: Ä/Ö/Ü/ß werden umgeschrieben, Schreibweise bleibt', () => {
    expect(transliterate('Grüße aus Zürich')).toBe('Gruesse aus Zuerich')
    expect(transliterate('ÄRGER')).toBe('AERGER')
    expect(transliterate('Ärger')).toBe('Aerger')
    expect(transliterate('Ö')).toBe('OE')
    expect(transliterate('STRAẞE')).toBe('STRASSE')
  })

  it('ß hat ẞ als Grossbuchstaben', () => {
    expect(swapCase('ß')).toBe('ẞ')
    expect(swapCase('ẞ')).toBe('ß')
    expect(swapCase('a')).toBe('A')
    expect(swapCase('5')).toBeNull()
  })

  it('findet Buchstaben unabhängig von der Schreibweise', () => {
    const a = makeAlphabet('ABC')
    expect(a.lookup.get('b')).toEqual({ i: 1, swapped: true })
    expect(a.lookup.get('B')).toEqual({ i: 1, swapped: false })
  })

  it('prüft eigene Alphabete', () => {
    expect(validateAlphabet('ABCA')).toBe('duplicate')
    expect(validateAlphabet('A')).toBe('tooShort')
    expect(validateAlphabet('ABC123')).toBeNull()
  })
})
