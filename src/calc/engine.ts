// Rechenkern auf Basis von math.js: Grad/Bogenmass, ln/log, Ans, saubere Rundung bei Trigonometrie.
import { all, create, type MathNode } from 'mathjs'
import { formatComplex, formatNumber } from './format'
import { preprocess } from './preprocess'

export const math = create(all, {})

/**
 * Eingaben aus URL, Verlauf oder Werkbank-Rezepten dürfen den Tab nicht lahmlegen: Funktionen, die math.js
 * umbauen (import, createUnit, config …), weitere Ausdrücke auswerten oder riesige Matrizen anlegen, sind gesperrt;
 * ebenso Bereiche «1:1e9». Gilt für alles, was Nutzer tippen (Rechner, Erweitert, Werkbank «Rechnen»).
 */
const BLOCKED = new Set([
  'import', 'createUnit', 'config', 'evaluate', 'parse', 'compile', 'simplify', 'derivative', 'resolve', 'reviver', 'replacer',
  'zeros', 'ones', 'identity', 'range', 'matrix', 'sparse', 'random', 'randomInt', 'pickRandom', 'diag', 'reshape', 'resize',
  'kron', 'combinations', 'combinationsWithRep', 'permutations', 'bellNumbers', 'stirlingS2', 'composition', 'catalan', 'chain', 'typed', 'Unit',
])
export class UnsafeExpression extends Error {}
export function checkSafe(node: MathNode): MathNode {
  node.traverse((n) => {
    if (n.type === 'RangeNode' || n.type === 'FunctionAssignmentNode') throw new UnsafeExpression('blocked')
    if (n.type === 'FunctionNode' && BLOCKED.has((n as math.FunctionNode).fn.name)) throw new UnsafeExpression('blocked')
    if (n.type === 'SymbolNode' && BLOCKED.has((n as math.SymbolNode).name)) throw new UnsafeExpression('blocked')
    if (n.type === 'AccessorNode') throw new UnsafeExpression('blocked')
  })
  return node
}
/** math.parse mit Sperrliste */
export const safeParse = (s: string): MathNode => checkSafe(math.parse(s))
/** math.evaluate mit Sperrliste */
export const safeEvaluate = (s: string, scope?: Record<string, unknown>): unknown => safeParse(s).evaluate(scope ?? {})

export type AngleUnit = 'deg' | 'rad'

const TRIG = new Set(['sin', 'cos', 'tan', 'sec', 'csc', 'cot'])
const ATRIG = new Set(['asin', 'acos', 'atan', 'asec', 'acsc', 'acot'])

const p = (s: string) => math.parse(s)

function hasAngleUnit(n: MathNode): boolean {
  let found = false
  n.traverse((c) => {
    if (c.type === 'SymbolNode' && ((c as math.SymbolNode).name === 'deg' || (c as math.SymbolNode).name === 'rad')) found = true
  })
  return found
}

/**
 * Gemeinsame Umformung für Dezimal- und exakte Berechnung:
 * deg → (pi/180), rad → 1, ln → log, log(x) → log10(x), Winkel im Gradmodus umrechnen.
 */
export function transform(node: MathNode, angle: AngleUnit, ans?: MathNode): MathNode {
  const rec = (n: MathNode): MathNode => {
    if (n.type === 'SymbolNode') {
      const name = (n as math.SymbolNode).name
      if (name === 'deg') return p('(pi / 180)')
      if (name === 'rad') return p('1')
      if (name === 'Ans' && ans) return new math.ParenthesisNode(ans.cloneDeep())
      return n
    }
    if (n.type === 'FunctionNode') {
      const f = n as math.FunctionNode
      const name = f.fn.name
      const explicit = f.args.some(hasAngleUnit)
      const args = f.args.map(rec)
      if (name === 'ln') return new math.FunctionNode('log', args)
      if (name === 'log' && args.length === 1) return new math.FunctionNode('log10', args)
      if (angle === 'deg' && TRIG.has(name) && !explicit) {
        return new math.FunctionNode(name, [new math.OperatorNode('*', 'multiply', [new math.ParenthesisNode(args[0]), p('(pi / 180)')])])
      }
      if (angle === 'deg' && ATRIG.has(name)) {
        return new math.ParenthesisNode(new math.OperatorNode('*', 'multiply', [new math.FunctionNode(name, args), p('(180 / pi)')]))
      }
      return new math.FunctionNode(f.fn, args)
    }
    return n.map(rec)
  }
  return rec(node)
}

// Trigonometrie ohne Rundungsreste: sin(π) = 0 statt 1.2e-16, tan(90°) = nicht definiert
const chop = (x: number) => (Math.abs(x) < 1e-15 ? 0 : x)
math.import(
  {
    csin: (x: number | math.Complex) => (typeof x === 'number' ? chop(Math.sin(x)) : math.sin(x)),
    ccos: (x: number | math.Complex) => (typeof x === 'number' ? chop(Math.cos(x)) : math.cos(x)),
    ctan: (x: number | math.Complex) => {
      if (typeof x !== 'number') return math.tan(x)
      const c = Math.cos(x)
      if (Math.abs(c) < 1e-15) throw new Error('undefined')
      return chop(Math.sin(x) / c)
    },
    // sec, csc, cot: gleiche Behandlung (Pole → nicht definiert, Reste → 0)
    csec: (x: number | math.Complex) => {
      if (typeof x !== 'number') return math.sec(x)
      const c = chop(Math.cos(x))
      if (c === 0) throw new Error('undefined')
      return 1 / c
    },
    ccsc: (x: number | math.Complex) => {
      if (typeof x !== 'number') return math.csc(x)
      const sn = chop(Math.sin(x))
      if (sn === 0) throw new Error('undefined')
      return 1 / sn
    },
    ccot: (x: number | math.Complex) => {
      if (typeof x !== 'number') return math.cot(x)
      const sn = Math.sin(x)
      if (Math.abs(sn) < 1e-15) throw new Error('undefined')
      return chop(Math.cos(x) / sn)
    },
    // Division durch 0 ist nicht definiert (math.js liefert sonst ∞)
    cdiv: (a: unknown, b: unknown) => {
      if ((typeof b === 'number' && b === 0) || (math.isComplex(b) && b.re === 0 && b.im === 0)) throw new Error('divzero')
      return math.divide(a as number, b as number)
    },
    cpow: (a: unknown, b: unknown) => {
      if (typeof a === 'number' && a === 0 && typeof b === 'number' && b < 0) throw new Error('divzero')
      return math.pow(a as number, b as number)
    },
  },
  { override: true },
)

function numericNode(node: MathNode): MathNode {
  return node.transform((n) => {
    if (n.type === 'FunctionNode') {
      const f = n as math.FunctionNode
      const map: Record<string, string> = { sin: 'csin', cos: 'ccos', tan: 'ctan', sec: 'csec', csc: 'ccsc', cot: 'ccot' }
      if (map[f.fn.name]) return new math.FunctionNode(map[f.fn.name], f.args.map(numericNode))
    }
    if (n.type === 'OperatorNode') {
      const op = n as math.OperatorNode
      if (op.fn === 'divide' && op.args.length === 2) return new math.FunctionNode('cdiv', op.args.map(numericNode))
      if (op.fn === 'pow' && op.args.length === 2) return new math.FunctionNode('cpow', op.args.map(numericNode))
    }
    return n
  })
}

export type CalcError = 'empty' | 'syntax' | 'unknown' | 'undefined' | 'divzero' | 'overflow' | 'other'

export type CalcResult =
  | { ok: true; value: unknown; display: string; numeric: number | null; node: MathNode }
  | { ok: false; error: CalcError; detail?: string }

export interface CalcOptions {
  angle: AngleUnit
  /** Letztes Ergebnis (Ans) */
  ans?: number | math.Complex | null
  /** Weitere Variablen, z. B. x in der Werkbank */
  scope?: Record<string, unknown>
}

export function parseExpression(input: string): MathNode {
  return safeParse(preprocess(input))
}

export function formatValue(v: unknown): string {
  if (typeof v === 'number') return formatNumber(v)
  if (math.isComplex(v)) return formatComplex(v.re, v.im)
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  return math.format(v, { precision: 10 })
}

export function calculate(input: string, o: CalcOptions): CalcResult {
  if (!input.trim()) return { ok: false, error: 'empty' }
  let node: MathNode
  try {
    node = transform(parseExpression(input), o.angle)
  } catch (e) {
    return { ok: false, error: 'syntax', detail: (e as Error).message }
  }
  try {
    const scope = new Map<string, unknown>()
    scope.set('Ans', o.ans ?? 0)
    for (const [k, v] of Object.entries(o.scope ?? {})) scope.set(k, v)
    const value = numericNode(node).evaluate(scope)
    if (typeof value === 'number' && Number.isNaN(value)) return { ok: false, error: 'undefined' }
    // ∞ ist keine Zahl: log(0) u. Ä. → nicht definiert, sonst zu gross für den Rechner
    if (typeof value === 'number' && !Number.isFinite(value)) return { ok: false, error: /\blog|\bln/.test(input) ? 'undefined' : 'overflow' }
    if (math.isComplex(value) && (!Number.isFinite(value.re) || !Number.isFinite(value.im))) return { ok: false, error: 'overflow' }
    if (typeof value === 'function') return { ok: false, error: 'syntax' }
    const numeric = typeof value === 'number' ? value : null
    return { ok: true, value, display: formatValue(value), numeric, node }
  } catch (e) {
    const msg = (e as Error).message
    if (/Undefined symbol|Undefined function/i.test(msg)) return { ok: false, error: 'unknown', detail: msg.replace(/^.*?(symbol|function)\s*/i, '') }
    if (msg === 'undefined') return { ok: false, error: 'undefined' }
    if (msg === 'divzero') return { ok: false, error: 'divzero' }
    return { ok: false, error: 'other', detail: msg }
  }
}
