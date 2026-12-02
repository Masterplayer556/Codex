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
