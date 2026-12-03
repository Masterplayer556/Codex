import { describe, expect, it } from 'vitest'
import { fillFormula, parseVars, evalArith } from './coordFormula'
import { distanceBearing, intersection, parseCoord, project } from './coords'

describe('Formel-Koordinaten (I10)', () => {
  it('liest Variablen und rechnet sicher', () => {
    expect(parseVars('A=3, b = 5; C:7')).toEqual({ A: 3, B: 5, C: 7 })
    expect(evalArith('2+3*4')).toBe(14)
    expect(evalArith('(2+3)×4−1')).toBe(19)
    expect(() => evalArith('alert(1)')).toThrow()
  })

  it('setzt Variablen ein, rechnet Klammern und lässt Himmelsrichtungen stehen', () => {
    const r = fillFormula('N 47° 2A.(B*2)C E 008° 3(A+1).DE(F-1)', parseVars('A=3 B=4 C=1 D=5 E=6 F=9'))
    expect(r.missing).toEqual([])
    expect(r.text).toBe('N 47° 23.81 E 008° 34.568')
    expect(parseCoord(r.text)).not.toBeNull()
  })

  it('meldet fehlende Variablen', () => {
    expect(fillFormula('N 47° 2A.BCD E 8° 1.234', { A: 1 }).missing).toEqual(['B', 'C', 'D'])
  })
})

describe('Kreuzpeilung (I10)', () => {
  it('trifft einen bekannten Punkt aus zwei Peilungen', () => {
    const target = { lat: 47.3769, lon: 8.5417 }
    const a = project(target, 1500, 200) // A liegt südsüdwestlich
    const b = project(target, 2200, 100) // B liegt östlich
    const ba = distanceBearing(a, target).bearing
    const bb = distanceBearing(b, target).bearing
    const x = intersection(a, ba, b, bb)!
    expect(distanceBearing(x, target).km).toBeLessThan(0.001)
  })

  it('voneinander weg zeigende Peilungen ergeben keinen Schnittpunkt', () => {
    const a = { lat: 47, lon: 8 }
    const b = { lat: 47, lon: 8.1 }
    expect(intersection(a, 270, b, 90)).toBeNull()
  })
})
