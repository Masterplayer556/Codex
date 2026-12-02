import { describe, expect, it } from 'vitest'
import { evaluateProg, formatProg, toSigned, type ProgOptions } from './programmer'

const o = (p: Partial<ProgOptions> = {}): ProgOptions => ({ width: 32, base: 10, signed: true, ...p })
const ev = (s: string, p: Partial<ProgOptions> = {}) => evaluateProg(s, o(p))
const dec = (s: string, p: Partial<ProgOptions> = {}) => formatProg(ev(s, p), 10, o(p))

describe('Programmierer-Rechner', () => {
  it('Grundrechenarten und Vorrang wie in C', () => {
    expect(dec('2+3*4')).toBe('14')
    expect(dec('(2+3)*4')).toBe('20')
    expect(dec('7/2')).toBe('3')
    expect(dec('-7/2')).toBe('−3')
    expect(dec('7%3')).toBe('1')
    expect(dec('1+2<<3')).toBe('24')
    expect(dec('6&3|8')).toBe('10')
  })

  it('Bit-Operationen und Wort-Operatoren', () => {
    expect(dec('0xF0 AND 0x3C')).toBe('48')
    expect(dec('0xF0 OR 0x0F')).toBe('255')
    expect(dec('0xFF XOR 0x0F')).toBe('240')
    expect(dec('NOT 0', { signed: false })).toBe("4'294'967'295")
    expect(dec('~0')).toBe('−1')
    expect(dec('1 << 4')).toBe('16')
    expect(dec('256 >> 4')).toBe('16')
  })

  it('Basen: Eingabe in Hex, Binär, Oktal', () => {
    expect(dec('FF + 1', { base: 16 })).toBe('256')
    expect(dec('1010 + 1', { base: 2 })).toBe('11')
    expect(dec('17', { base: 8 })).toBe('15')
    expect(() => ev('2', { base: 2 })).toThrow()
    expect(() => ev('8', { base: 8 })).toThrow()
    expect(() => ev('FF', { base: 10 })).toThrow()
  })

  it('Bitbreiten und Überlauf (Zweierkomplement)', () => {
    expect(dec('127+1', { width: 8 })).toBe('−128')
    expect(dec('127+1', { width: 8, signed: false })).toBe('128')
    expect(dec('255+1', { width: 8, signed: false })).toBe('0')
    expect(dec('-1', { width: 16, signed: false })).toBe("65'535")
    expect(formatProg(ev('-1', { width: 8 }), 16, o({ width: 8 }))).toBe('FF')
    expect(formatProg(ev('-1', { width: 64 }), 16, o({ width: 64 }))).toBe('FFFF FFFF FFFF FFFF')
    expect(toSigned(0x80n, 8)).toBe(-128n)
  })

  it('Verschieben: arithmetisch (signed) und logisch (unsigned)', () => {
    expect(dec('-16 >> 2')).toBe('−4')
    expect(dec('0xF0 >> 4', { width: 8, signed: false })).toBe('15')
    expect(dec('0x80 >> 1', { width: 8 })).toBe('−64')
    expect(dec('1 << 40')).toBe('0')
  })

  it('Anzeige: 255 = 0xFF = 1111 1111', () => {
    const v = ev('255', { width: 16 })
    expect(formatProg(v, 16, o({ width: 16 }))).toBe('FF')
    expect(formatProg(v, 2, o({ width: 16 }))).toBe('0000 0000 1111 1111')
    expect(formatProg(v, 8, o({ width: 16 }))).toBe('377')
  })

  it('Fehler', () => {
    expect(() => ev('5/0')).toThrow()
    expect(() => ev('(1+2')).toThrow()
    expect(() => ev('1+')).toThrow()
    expect(() => ev('')).toThrow()
  })
})

describe('Programmierer: Eingabe-Randfälle', () => {
  it('0B in Hex ist eine Hex-Zahl, Trennzeichen gehören zur Zahl', () => {
    expect(evaluateProg('0B00', { base: 16, width: 16, signed: false })).toBe(0xb00n)
    expect(evaluateProg("1'000 + 1", { base: 10, width: 32, signed: false })).toBe(1001n)
    expect(evaluateProg('FF FF', { base: 16, width: 32, signed: false })).toBe(0xffffn)
    expect(evaluateProg('FF AND 0F', { base: 16, width: 16, signed: false })).toBe(0xfn)
    expect(evaluateProg('0b101 + 1', { base: 10, width: 16, signed: false })).toBe(6n)
  })
})
