import { describe, expect, it } from 'vitest'
import { a1z26Decode, a1z26Encode } from './a1z26'

describe('A1Z26', () => {
  it('HALLO WELT ↔ 8-1-12-12-15 23-5-12-20', () => {
    expect(a1z26Encode('HALLO WELT')).toBe('8-1-12-12-15 23-5-12-20')
    expect(a1z26Decode('8-1-12-12-15 23-5-12-20')).toBe('HALLO WELT')
    expect(a1z26Decode('8 1 12 12 15 / 23 5 12 20')).toBe('HALLO WELT')
    expect(a1z26Decode('8,1,12,12,15')).toBe('HALLO')
  })
  it('Varianten A=0 und rückwärts', () => {
    expect(a1z26Encode('AZ', 'a0')).toBe('0-25')
    expect(a1z26Decode('0-25', 'a0')).toBe('AZ')
    expect(a1z26Encode('AZ', 'reverse')).toBe('26-1')
    expect(a1z26Decode('26-1', 'reverse')).toBe('AZ')
  })
  it('Umlaute und Satzzeichen', () => {
    expect(a1z26Encode('Grüße!')).toBe('7-18-21-5-19-19-5-!')
    expect(a1z26Encode('Hi, du')).toBe('8-9-, 4-21')
  })
  it('ungültig', () => {
    expect(() => a1z26Decode('27')).toThrow()
    expect(() => a1z26Decode('8-x')).toThrow()
  })
})

describe('Buchstabenwortwert (I3)', () => {
  it('summiert je Wort und gesamt, mit Quersumme', async () => {
    const { wordValues, digitSum, digitalRoot } = await import('./a1z26')
    const r = wordValues('Hallo Welt!')
    expect(r.words).toEqual([
      { word: 'HALLO', value: 48 },
      { word: 'WELT', value: 60 },
    ])
    expect(r.total).toBe(108)
    expect(digitSum(108)).toBe(9)
    expect(digitalRoot(9875)).toBe(2)
    expect(wordValues('Grüsse').total).toBe(wordValues('Gruesse').total)
  })
})
