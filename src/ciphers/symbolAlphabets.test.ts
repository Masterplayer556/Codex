import { describe, expect, it } from 'vitest'
import { fromMayaDigits, mayaEncode, mayaGeometry, rosicrucianEncode, rosicrucianLetter, rosicrucianOf, toMayaDigits } from './symbolAlphabets'

describe('Rosenkreuzer (I12)', () => {
  it('drei Buchstaben je Feld, Punkt zeigt die Stelle', () => {
    expect(rosicrucianOf('A')).toEqual({ cell: 0, pos: 0 })
    expect(rosicrucianOf('e')).toEqual({ cell: 1, pos: 1 })
    expect(rosicrucianOf('Z')).toEqual({ cell: 8, pos: 1 })
    expect(rosicrucianLetter(8, 2)).toBeNull()
    for (let i = 0; i < 26; i++) {
      const ch = String.fromCharCode(65 + i)
      const s = rosicrucianOf(ch)!
      expect(rosicrucianLetter(s.cell, s.pos)).toBe(ch)
    }
    expect(rosicrucianEncode('Ä!').map((t) => t.kind)).toEqual(['symbol', 'symbol', 'char'])
  })
})

describe('Maya-Zahlen (I12)', () => {
  it('Basis 20, höchste Stelle zuerst', () => {
    expect(toMayaDigits(0)).toEqual([0])
    expect(toMayaDigits(19)).toEqual([19])
    expect(toMayaDigits(20)).toEqual([1, 0])
    expect(toMayaDigits(2025)).toEqual([5, 1, 5])
    expect(fromMayaDigits([5, 1, 5])).toBe(2025)
    expect(() => fromMayaDigits([20])).toThrow()
  })
  it('Ziffer 13 = 2 Striche und 3 Punkte, 0 = Muschel', () => {
    const g = mayaGeometry(13)
    expect(g.lines.length).toBe(2)
    expect(g.dots.length).toBe(3)
    expect(mayaGeometry(0).paths?.length).toBeGreaterThan(0)
    expect(mayaEncode('Jahr 2025')).toEqual(['Jahr', [5, 1, 5]])
  })
})

describe('Maya-Geometrie bleibt im Feld', () => {
  it('alle Ziffern liegen innerhalb 0…24', () => {
    for (let d = 0; d < 20; d++) {
      const g = mayaGeometry(d)
      for (const [x, y] of [...g.dots, ...g.lines.flat()]) {
        expect(x).toBeGreaterThanOrEqual(2)
        expect(x).toBeLessThanOrEqual(22)
        expect(y).toBeGreaterThanOrEqual(2)
        expect(y).toBeLessThanOrEqual(22)
      }
    }
  })
})
