import { describe, expect, it } from 'vitest'
import { distanceBearing, formatCoord, fromLv95, parseCoord, project, toLv95, toUtm } from './coords'

const ZH = { lat: 47.378177, lon: 8.540192 } // Zürich HB

describe('Koordinaten', () => {
  it('liest alle Formate', () => {
    const cases = [
      '47.378177, 8.540192',
      'N 47° 22.691 E 008° 32.412',
      '47°22\'41.4"N 8°32\'24.7"E',
      'N47 22.691 E8 32.412',
    ]
    for (const c of cases) {
      const p = parseCoord(c)!
      expect(Math.abs(p.pos.lat - ZH.lat), c).toBeLessThan(0.0001)
      expect(Math.abs(p.pos.lon - ZH.lon), c).toBeLessThan(0.0001)
    }
    expect(parseCoord('N 47° 22.691 E 008° 32.412')!.from).toBe('dmm')
    expect(parseCoord('-33.8568, 151.2153')!.pos.lat).toBeCloseTo(-33.8568, 4)
    expect(parseCoord('S 33° 51.408 E 151° 12.918')!.pos.lat).toBeCloseTo(-33.8568, 3)
    expect(parseCoord('Hallo')).toBeNull()
    expect(parseCoord('95, 10')).toBeNull()
  })

  it('Schweizer Koordinaten (swisstopo-Beispiel)', () => {
    // swisstopo: 46° 2' 38.87" N, 8° 43' 49.79" E → LV95 2'700'000 / 1'100'000 (auf ~1 m)
    const p = { lat: 46 + 2 / 60 + 38.87 / 3600, lon: 8 + 43 / 60 + 49.79 / 3600 }
    const { e, n } = toLv95(p)
    expect(Math.abs(e - 2700000)).toBeLessThan(2)
    expect(Math.abs(n - 1100000)).toBeLessThan(2)
    const back = fromLv95(2700000, 1100000)
    expect(Math.abs(back.lat - p.lat)).toBeLessThan(0.00002)
    expect(parseCoord("2'683'256 / 1'248'116")!.from).toBe('lv95')
    expect(parseCoord('683256 248116')!.from).toBe('lv03')
    expect(Math.abs(parseCoord("2'683'256 / 1'248'116")!.pos.lat - ZH.lat)).toBeLessThan(0.0005)
    expect(formatCoord({ lat: 40, lon: -74 }, 'lv95')).toBeNull()
  })

  it('UTM hin und zurück', () => {
    const u = toUtm(ZH)
    expect(u.zone).toBe(32)
    expect(u.band).toBe('T')
    expect(Math.round(u.e)).toBeGreaterThan(465000)
    const s = formatCoord(ZH, 'utm')!
    const p = parseCoord(s)!
    expect(p.from).toBe('utm')
    expect(Math.abs(p.pos.lat - ZH.lat)).toBeLessThan(0.00002)
    expect(Math.abs(p.pos.lon - ZH.lon)).toBeLessThan(0.00002)
  })

  it('schreibt Geocaching-Format und Grad/Minuten/Sekunden', () => {
    expect(formatCoord(ZH, 'dmm')).toBe('N 47° 22.691 O 008° 32.412')
    expect(formatCoord(ZH, 'dmm', 'en')).toBe('N 47° 22.691 E 008° 32.412')
    expect(formatCoord(ZH, 'dms')).toBe('47°22\'41.4"N 8°32\'24.7"O')
  })

  it('Entfernung, Richtung und Projektion', () => {
    const bern = { lat: 46.948825, lon: 7.439122 }
    const r = distanceBearing(ZH, bern)
    expect(r.km).toBeGreaterThan(94)
    expect(r.km).toBeLessThan(97)
    expect(r.bearing).toBeGreaterThan(235)
    expect(r.bearing).toBeLessThan(245)
    const q = project(ZH, 1000, 90)
    expect(distanceBearing(ZH, q).km).toBeCloseTo(1, 3)
  })
})
