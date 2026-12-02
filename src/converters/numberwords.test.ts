import { describe, expect, it } from 'vitest'
import { digitsToWords, englishToNumber, germanToNumber, numberToEnglish, numberToGerman, wordsToDigits } from './numberwords'

describe('Zahlwörter', () => {
  it('Deutsch schreiben', () => {
    expect(numberToGerman(0)).toBe('null')
    expect(numberToGerman(1)).toBe('eins')
    expect(numberToGerman(21)).toBe('einundzwanzig')
    expect(numberToGerman(101)).toBe('einhunderteins')
    expect(numberToGerman(1234)).toBe('eintausendzweihundertvierunddreissig')
    expect(numberToGerman(1_000_001)).toBe('eine Million eins')
    expect(numberToGerman(2_300_000)).toBe('zwei Millionen dreihunderttausend')
    expect(numberToGerman(-17)).toBe('minus siebzehn')
  })

  it('Deutsch lesen', () => {
    expect(germanToNumber('einundzwanzig')).toBe(21)
    expect(germanToNumber('Dreißig')).toBe(30)
    expect(germanToNumber('hundertelf')).toBe(111)
    expect(germanToNumber('zwei Millionen dreihunderttausend')).toBe(2_300_000)
    expect(germanToNumber('eintausendzweihundertvierunddreissig')).toBe(1234)
    expect(germanToNumber('Hund')).toBeNull()
    for (const n of [0, 7, 19, 40, 99, 100, 512, 1000, 70_001, 999_999, 1_000_001, 1_000_000_009, 2_000_000_001, 12_345_678, 987_654_321_012]) expect(germanToNumber(numberToGerman(n))).toBe(n)
  })

  it('Englisch schreiben und lesen', () => {
    expect(numberToEnglish(1234)).toBe('one thousand two hundred thirty-four')
    expect(englishToNumber('one hundred and five')).toBe(105)
    expect(englishToNumber('twenty-one')).toBe(21)
    for (const n of [0, 13, 90, 101, 1001, 250_000, 3_000_000_017]) expect(englishToNumber(numberToEnglish(n))).toBe(n)
    expect(englishToNumber('cat')).toBeNull()
  })

  it('im Text', () => {
    expect(digitsToWords('Ich habe 3 Katzen und 21 Fische', 'de')).toBe('Ich habe drei Katzen und einundzwanzig Fische')
    expect(wordsToDigits('Ich habe drei Katzen und einundzwanzig Fische', 'de')).toBe('Ich habe 3 Katzen und 21 Fische')
    expect(wordsToDigits('Ein Hund und eine Million Ameisen', 'de')).toBe('Ein Hund und 1000000 Ameisen')
    expect(wordsToDigits('We need one hundred and five apples', 'en')).toBe('We need 105 apples')
  })
})

describe('Zahlwörter: Randfälle', () => {
  it('Bindestrich ist kein Minus, englische Grammatik', () => {
    expect(digitsToWords('2026-12-02', 'de')).toBe('zweitausendsechsundzwanzig-zwölf-zwei')
    expect(digitsToWords('Es sind -5 Grad', 'de')).toBe('Es sind minus fünf Grad')
    expect(englishToNumber('one two three')).toBeNull()
    expect(englishToNumber('one thousand thousand')).toBeNull()
    expect(englishToNumber('fifteen hundred')).toBe(1500)
    expect(englishToNumber('two million three thousand and one')).toBe(2_003_001)
    expect(wordsToDigits('one two three', 'en')).toBe('1 2 3')
  })
})
