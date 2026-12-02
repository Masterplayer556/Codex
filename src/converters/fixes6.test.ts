import { describe, expect, it } from 'vitest'
import { brailleToText, textToBraille } from './braille'
import { parseTime } from './timestamp'

describe('Runde 6: Randfälle', () => {
  it('Braille: Buchstaben nach Ziffern', () => {
    expect(brailleToText(textToBraille('Haus 3b'))).toBe('haus 3b')
    expect(brailleToText(textToBraille('1a'))).toBe('1a')
    expect(brailleToText(textToBraille('12 Uhr'))).toBe('12 uhr')
  })

  it('Zeitstempel: Datum als Ortszeit, ungültige Daten abgelehnt', () => {
    expect(parseTime('2026-12-02')!.ms).toBe(parseTime('02.12.2026')!.ms)
    expect(parseTime('2026-12-02 00:00')!.ms).toBe(parseTime('2026-12-02')!.ms)
    expect(parseTime('31.02.2026')).toBeNull()
    expect(parseTime('2026-13-01')).toBeNull()
    expect(new Date(parseTime('01.01.0050')!.ms).getFullYear()).toBe(50)
    expect(parseTime('2026-12-02T10:00:00Z')!.iso).toBe('2026-12-02T10:00:00.000Z')
  })
})

import { codesToText, textToCodes } from './charcodes'
import { base32Decode } from './base32'
import { parseColor } from './colors'
import { formatCoord, parseCoord } from './coords'
import { spell, unspell } from './nato'
import { transliterate } from '../ciphers/alphabet'
import { letterToCode } from '../ciphers/pigpen'
import { a1z26Decode, a1z26Encode } from '../ciphers/a1z26'
import { formatNumber } from '../calc/format'
import { tickLabel } from '../calc/graph'
import { matrixOp } from '../calc/advanced'
import { findOp } from '../workbench/ops'
import { detectSync } from '../detect/detect'

describe('Runde 6: kleine Rechen- und Parserfehler (B23)', () => {
  it('Zeichencodes, Base32, Farben, Koordinaten', () => {
    expect(codesToText(textToCodes('அ', 'hex'), 'hex')).toBe('அ')
    expect(codesToText('48 0B', 'hex', 'codepoint')).toBe('H\u000b')
    expect(() => base32Decode('A')).toThrow()
    expect(parseColor('hsl(0,100%,-10%)')).toBeNull()
    expect(parseCoord('-0 30, 51 30')!.pos.lat).toBeCloseTo(-0.5, 6)
    expect(formatCoord({ lat: 10, lon: 180 }, 'utm')!.startsWith('60')).toBe(true)
  })
  it('Akzente, ß, A1Z26, Zahlenformat', () => {
    expect(transliterate('Ärger')).toBe('Aerger')
    expect(transliterate('Café')).toBe('Cafe')
    expect(unspell(spell('Café 7'))).toBe('CAFE 7')
    expect(letterToCode('ß', 'classic')).toBeNull()
    expect(a1z26Decode(a1z26Encode('Hi!'))).toBe('HI!')
    expect(formatNumber(1.5e-7)).toBe('1.5 × 10⁻⁷')
  })
  it('Graph-Achsen, Matrizen, Werkbank, Erkennung', () => {
    expect(new Set([998.5, 999, 999.5, 1000, 1000.5].map((v) => tickLabel(v, 0.5))).size).toBe(5)
    expect(tickLabel(1.002, 0.001)).toBe('1.002')
    expect(matrixOp('eigs', [[0, -1], [1, 0]])).toEqual(['i', '−i'].length ? expect.arrayContaining([expect.stringContaining('i')]) : [])
    expect(() => matrixOp('inv', [[1e-5, 0, 0], [0, 1e-5, 0], [0, 0, 1e-5]])).not.toThrow()
    expect(findOp('text-reverse')!.run('a🇨🇭b', {})).toBe('b🇨🇭a')
    expect(findOp('units-convert')!.run('1000000000000000', { from: 'mm', to: 'km' })).toBe('1000000000')
    expect(detectSync('12.05.24').candidates[0].method).not.toBe('a1z26')
  })
})
