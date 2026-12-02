import { describe, expect, it } from 'vitest'
import { compileFunction, extrema, findFeatures, niceStep, roots, samplePaths, tickLabel, ticks, valueTable, zoomAt } from './graph'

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

describe('Besondere Punkte', () => {
  const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-6)

  it('Nullstellen von x² − 4 und sin(x)', () => {
    const r = roots(compileFunction('x^2 - 4')!, -10, 10)
    expect(r).toHaveLength(2)
    near(r[0], -2)
    near(r[1], 2)
    const s = roots(compileFunction('sin(x)')!, -1, 7)
    expect(s.length).toBe(3)
    near(s[1], Math.PI)
  })

  it('Polstelle von 1/x ist keine Nullstelle', () => {
    expect(roots(compileFunction('1/x')!, -5, 5)).toEqual([])
  })

  it('Hoch- und Tiefpunkte von x³ − 3x', () => {
    const e = extrema(compileFunction('x^3 - 3x')!, -3, 3)
    expect(e.map((x) => x.kind)).toEqual(['max', 'min'])
    near(e[0].x, -1)
    near(e[0].y, 2)
    near(e[1].x, 1)
    near(e[1].y, -2)
  })

  it('Schnittpunkte und Berührpunkt', () => {
    const f = findFeatures([compileFunction('x^2'), compileFunction('x + 2')], -5, 5)
    const cross = f.filter((p) => p.kind === 'cross')
    expect(cross).toHaveLength(2)
    near(cross[0].x, -1)
    near(cross[1].y, 4)
    // x² hat bei 0 einen Tiefpunkt und eine Nullstelle
    expect(f.some((p) => p.kind === 'min' && p.fn === 0 && p.x === 0 && p.y === 0)).toBe(true)
  })

  it('Wertetabelle', () => {
    const t = valueTable([compileFunction('x^2'), null], -2, 0.5, 5)
    expect(t.map((r) => r.x)).toEqual([-2, -1.5, -1, -0.5, 0])
    expect(t[1].ys).toEqual([2.25, null])
  })
})
