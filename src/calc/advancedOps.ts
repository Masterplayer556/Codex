// Erweitert: alle Berechnungen gebündelt, damit sie im Web Worker laufen (math.js/nerdamer nie im Hauptthread).
// Rückgaben sind reine Daten (übertragbar).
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
  type MatrixOp,
  type Solution,
  type Stats,
} from './advanced'
import { calculate, math, type AngleUnit } from './engine'
import { formatNumber } from './format'

export type AdvRequest =
  | { kind: 'solve'; text: string }
  | { kind: 'calculus'; f: string; a: string; b: string }
  | { kind: 'matrix'; a: string; b: string; op: MatrixOp }
  | { kind: 'complex'; input: string; angle: AngleUnit }
  | { kind: 'stats'; text: string }
  | { kind: 'primes'; text: string }
  | { kind: 'units'; text: string }

export interface CalculusResult {
  deriv: string | null
  F: string | null
  numeric: number | null
  exact: string | null
}

export type AdvResult =
  | { kind: 'solve'; solution: Solution | null }
  | { kind: 'calculus'; result: CalculusResult }
  | { kind: 'matrix'; value: number | number[] | number[][] | null; error: 'singular' | 'shape' | 'dims' | null }
  | { kind: 'complex'; cart: string | null; polar: string | null }
  | { kind: 'stats'; stats: Stats | null }
  | { kind: 'primes'; rows: { n: string; prime: boolean; factors: [string, number][] }[]; gcd: string | null; lcm: string | null; error: 'tooLarge' | 'invalid' | null }
  | { kind: 'units'; value: string | null; error?: 'tempsum' }

const fmt = (n: number) => (Number.isFinite(n) ? formatNumber(n) : '—')

export async function runAdvanced(r: AdvRequest): Promise<AdvResult> {
  switch (r.kind) {
    case 'solve':
      return { kind: 'solve', solution: r.text.trim() ? await solveEquations(r.text).catch(() => null) : null }
    case 'calculus': {
      let deriv: string | null = null
      try {
        deriv = derivative(r.f)
      } catch {
        deriv = null
      }
      const bound = (s: string) => {
        const c = calculate(s, { angle: 'rad' })
        return c.ok ? c.numeric : null
      }
      const a = bound(r.a)
      const b = bound(r.b)
      let numeric: number | null = null
      if (a !== null && b !== null) {
        try {
          numeric = integrateNumeric(r.f, a, b)
        } catch {
          numeric = null
        }
      }
      const F = await antiderivative(r.f).catch(() => null)
      const exact = numeric !== null ? await definiteExact(r.f, r.a, r.b, numeric).catch(() => null) : null
      return { kind: 'calculus', result: { deriv, F, numeric, exact } }
    }
    case 'matrix': {
      try {
        const A = parseMatrix(r.a)
        const needsB = r.op === 'add' || r.op === 'sub' || r.op === 'mul'
        return { kind: 'matrix', value: matrixOp(r.op, A, needsB ? parseMatrix(r.b) : undefined), error: null }
      } catch (e) {
        const m = (e as Error).message
        return { kind: 'matrix', value: null, error: m === 'singular' ? 'singular' : m === 'shape' || m === 'empty' ? 'shape' : 'dims' }
      }
    }
    case 'complex': {
      const c = calculate(r.input, { angle: r.angle })
      if (!c.ok) return { kind: 'complex', cart: null, polar: null }
      const z = math.complex(c.value as never)
      const mag = math.abs(z) as unknown as number
      const arg = math.arg(z) as unknown as number
      const a = r.angle === 'deg' ? (arg * 180) / Math.PI : arg
      return { kind: 'complex', cart: c.display, polar: `${fmt(mag)} ∠ ${fmt(a)}${r.angle === 'deg' ? '°' : ' rad'}` }
    }
    case 'stats': {
      try {
        return { kind: 'stats', stats: stats(parseNumberList(r.text)) }
      } catch {
        return { kind: 'stats', stats: null }
      }
    }
    case 'primes': {
      try {
        const nums = parseIntegerList(r.text)
        const rows = nums
          .filter((n) => n >= 2n)
          .map((n) => ({ n: n.toString(), prime: isPrime(n), factors: primeFactors(n).map(([p, e]) => [p.toString(), e] as [string, number]) }))
        return {
          kind: 'primes',
          rows,
          gcd: nums.length > 1 ? nums.reduce(gcd).toString() : null,
          lcm: nums.length > 1 ? nums.reduce(lcm).toString() : null,
          error: null,
        }
      } catch (e) {
        return { kind: 'primes', rows: [], gcd: null, lcm: null, error: (e as Error).message === 'tooLarge' ? 'tooLarge' : 'invalid' }
      }
    }
    case 'units': {
      try {
        return { kind: 'units', value: unitCalc(r.text) }
      } catch (e) {
        return { kind: 'units', value: null, error: (e as Error).message === 'tempsum' ? 'tempsum' : undefined }
      }
    }
  }
}
