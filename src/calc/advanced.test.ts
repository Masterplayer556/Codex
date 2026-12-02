import { describe, expect, it } from 'vitest'
import {
  antiderivative,
  definiteExact,
  derivative,
  gcd,
  integrateNumeric,
  isPrime,
  lcm,
  matrixOp,
  parseIntegerList,
  parseMatrix,
  parseNumberList,
  primeFactors,
  solveEquations,
  stats,
  unitCalc,
} from './advanced'

describe('Statistik', () => {
  it('bekannte Werte (2, 4, 4, 4, 5, 5, 7, 9)', () => {
    const s = stats([2, 4, 4, 4, 5, 5, 7, 9])
    expect(s.n).toBe(8)
    expect(s.mean).toBe(5)
    expect(s.median).toBe(4.5)
    expect(s.modes).toEqual([4])
    expect(s.sdPop).toBe(2)
    expect(s.sdSample).toBeCloseTo(2.138089935, 9)
    expect(s.q1).toBe(4)
    expect(s.q3).toBe(5.5)
    expect(s.range).toBe(7)
  })
  it('Zahlenlisten lesen', () => {
    expect(parseNumberList('1 2.5\n3; 4')).toEqual([1, 2.5, 3, 4])
    expect(parseNumberList('1,2,3')).toEqual([1, 2, 3])
    expect(parseNumberList('1,5 2,5')).toEqual([1.5, 2.5])
    expect(() => parseNumberList('1 x')).toThrow()
  })
})

describe('Primfaktoren, ggT, kgV', () => {
  it('Zerlegung', () => {
    expect(primeFactors(360n)).toEqual([[2n, 3], [3n, 2], [5n, 1]])
    expect(primeFactors(600851475143n)).toEqual([[71n, 1], [839n, 1], [1471n, 1], [6857n, 1]])
    expect(primeFactors(97n)).toEqual([[97n, 1]])
    expect(primeFactors(1000000007n * 998244353n)).toEqual([[998244353n, 1], [1000000007n, 1]])
  })
  it('Primzahltest', () => {
    expect(isPrime(2n ** 61n - 1n)).toBe(true)
    expect(isPrime(561n)).toBe(false)
  })
  it('ggT/kgV', () => {
    expect(gcd(48n, 18n)).toBe(6n)
    expect(lcm(4n, 6n)).toBe(12n)
    expect(parseIntegerList("12, 18 1'000")).toEqual([12n, 18n, 1000n])
  })
})

describe('Gleichungen', () => {
  it('quadratisch, kubisch, linear, numerisch', async () => {
    expect((await solveEquations('x^2-5x+6=0')).vars[0].values.sort()).toEqual(['2', '3'])
    expect((await solveEquations('x^3-6x^2+11x-6')).vars[0].values.sort()).toEqual(['1', '2', '3'])
    expect((await solveEquations('2y+4=0')).vars).toEqual([{ name: 'y', values: ['−2'] }])
    expect((await solveEquations('x^2=2')).vars[0].values.sort()).toEqual(['√2', '−√2'].sort())
    const cos = (await solveEquations('cos(x)=x')).vars[0].values[0]
    expect(Number(cos)).toBeCloseTo(0.7390851332, 9)
  })
  it('Gleichungssystem', async () => {
    const r = await solveEquations('2x+3y=12\nx-y=1')
    expect(r.vars).toEqual([
      { name: 'x', values: ['3'] },
      { name: 'y', values: ['2'] },
    ])
  })
})

describe('Analysis', () => {
  it('Ableiten', () => {
    expect(derivative('x^2*sin(x)')).toBe('2·x·sin(x) + x^2·cos(x)')
    expect(derivative('ln(x)')).toBe('1 / x')
  })
  it('Integrieren', async () => {
    expect(await antiderivative('x^2')).toBe('(1/3)·x^3')
    expect(await antiderivative('e^(x^2)')).toBeNull()
    expect(integrateNumeric('sin(x)', 0, Math.PI)).toBeCloseTo(2, 10)
    expect(integrateNumeric('x^2', 0, 3)).toBeCloseTo(9, 10)
    expect(await definiteExact('sin(x)', '0', 'π', 2)).toBe('2')
    expect(await definiteExact('x^2', '0', '1', 1 / 3)).toBe('1/3')
  })
})

describe('Matrizen', () => {
  it('Determinante, Inverse, Produkt', () => {
    const a = parseMatrix('1 2; 3 4')
    expect(matrixOp('det', a)).toBeCloseTo(-2)
    expect(matrixOp('inv', a)).toEqual([
      [-2, 1],
      [1.5, -0.5],
    ])
    expect(matrixOp('mul', a, parseMatrix('[[1,0],[0,1]]'))).toEqual(a)
    expect(matrixOp('transpose', a)).toEqual([
      [1, 3],
      [2, 4],
    ])
    expect(() => matrixOp('inv', parseMatrix('1 2; 2 4'))).toThrow()
    expect(() => parseMatrix('1 2; 3')).toThrow()
  })
  it('Eigenwerte', () => {
    const v = (matrixOp('eigs', parseMatrix('2 0; 0 3')) as number[]).sort()
    expect(v).toEqual([2, 3])
  })
})

describe('Einheiten-Rechnen', () => {
  it('5 km/h to m/s und mehr', () => {
    expect(unitCalc('5 km/h to m/s')).toBe('1.388888889 m / s')
    expect(unitCalc('100 °C in °F')).toBe('212 °F')
    expect(unitCalc('2 h + 30 min to min')).toBe('150 min')
    expect(unitCalc('1 inch to cm')).toBe('2.54 cm')
  })
})

describe('Einheiten: Randfälle', () => {
  it('Zoll und Temperaturdifferenzen', () => {
    expect(unitCalc('5 in to cm')).toBe('12.7 cm')
    expect(unitCalc('100 °C in °F')).toBe('212 °F')
    expect(unitCalc('30 °C - 20 °C to K')).toBe('10 K')
    expect(unitCalc('(30 °C - 20 °C) to °F')).toBe('18 °F')
    expect(() => unitCalc('10 °C + 10 °F')).toThrow('tempsum')
  })
})
