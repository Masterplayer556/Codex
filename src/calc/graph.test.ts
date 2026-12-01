import { describe, expect, it } from 'vitest'
import { compileFunction, niceStep, samplePaths, tickLabel, ticks, zoomAt } from './graph'

describe('Graph', () => {
  it('Funktionen kompilieren (auch mit y= und f(x)=)', () => {
    expect(compileFunction('x^2')!(3)).toBe(9)
    expect(compileFunction('y = 2x + 1')!(2)).toBe(5)
    expect(compileFunction('f(x) = sin(x)')!(Math.PI / 2)).toBeCloseTo(1)
    expect(compileFunction('ln(x)')!(Math.E)).toBeCloseTo(1)
    expect(compileFunction('sqrt(x)')!(-1)).toBeNaN()
    expect(compileFunction('x +')).toBeNull()
    expect(compileFunction('a*x')).toBeNull()
    expect(compileFunction('')).toBeNull()
  })

  it('Achsen-Teilung 1/2/5', () => {
    expect(niceStep(20)).toBe(2)
    expect(niceStep(10)).toBe(1)
    expect(niceStep(0.3)).toBeCloseTo(0.05)
    expect(niceStep(5000)).toBe(500)
    expect(ticks(-3, 3, 2)).toEqual([-2, 0, 2])
    expect(tickLabel(0.1 + 0.2)).toBe('0.3')
    expect(tickLabel(-2)).toBe('−2')
  })

  it('Abtastung unterbricht bei Polstellen (1/x) und Lücken (sqrt)', () => {
    const v = { cx: 0, cy: 0, scale: 20 }
    expect(samplePaths(compileFunction('1/x')!, v, 400, 300)).toHaveLength(2)
    // auch bei grobem Massstab (Regression: senkrechte Linie bei x = 0)
    expect(samplePaths(compileFunction('1/x')!, { cx: 0, cy: 0, scale: 14 }, 294, 370)).toHaveLength(2)
    // steile, aber stetige Funktion bleibt ein Linienzug
    expect(samplePaths(compileFunction('3x')!, v, 400, 300)).toHaveLength(1)
    expect(samplePaths(compileFunction('x^2')!, v, 400, 300)).toHaveLength(1)
    const sqrtPaths = samplePaths(compileFunction('sqrt(x)')!, v, 400, 300)
    expect(sqrtPaths).toHaveLength(1)
    expect(sqrtPaths[0][0][0]).toBeGreaterThanOrEqual(200)
    expect(samplePaths(compileFunction('tan(x)')!, { cx: 0, cy: 0, scale: 40 }, 400, 300).length).toBeGreaterThanOrEqual(3)
  })

  it('Zoomen hält den Punkt unter dem Finger fest', () => {
    const v = zoomAt({ cx: 0, cy: 0, scale: 10 }, 2, 300, 100, 400, 200)
    // Weltpunkt unter (300,100) vorher: x = 10, y = 0
    expect((300 - 200) / v.scale + v.cx).toBeCloseTo(10)
    expect(v.scale).toBe(20)
  })
})
