// Schöne Darstellung exakter Ergebnisse: (1/2)*2^(1/2) → √2/2, (3/2)*pi → 3π/2.
import { math } from './engine'
import { groupThousands, superscript } from './format'
import type { MathNode } from 'mathjs'

type Fraction = { n: bigint; d: bigint }
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b))
function frac(n: bigint, d: bigint): Fraction {
  if (d < 0n) {
    n = -n
    d = -d
  }
  const g = gcd(n, d) || 1n
  return { n: n / g, d: d / g }
}
const mul = (a: Fraction, b: Fraction) => frac(a.n * b.n, a.d * b.d)

/** Konstante als Bruch, falls ganzzahlig; sonst null */
function constFraction(n: MathNode): Fraction | null {
  if (n.type === 'ConstantNode') {
    const v = (n as math.ConstantNode).value
    if (typeof v === 'number' && Number.isSafeInteger(v)) return frac(BigInt(v), 1n)
  }
  return null
}

interface Factor {
  base: MathNode
  exp: Fraction
}

const unwrap = (n: MathNode): MathNode => (n.type === 'ParenthesisNode' ? unwrap((n as math.ParenthesisNode).content) : n)

/** Zerlegt ein Produkt in Zahlfaktor und Potenzen. */
function collect(node: MathNode, coef: { f: Fraction }, factors: Factor[], sign = 1n): void {
  const n = unwrap(node)
  const c = constFraction(n)
  if (c) {
    coef.f = mul(coef.f, sign === 1n ? c : frac(c.d, c.n))
    return
  }
  if (n.type === 'OperatorNode') {
    const o = n as math.OperatorNode
    if (o.op === '*' && o.args.length === 2) {
      o.args.forEach((a) => collect(a, coef, factors, sign))
      return
    }
    if (o.op === '/' && o.args.length === 2) {
      collect(o.args[0], coef, factors, sign)
      collect(o.args[1], coef, factors, -sign)
      return
    }
    if (o.op === '-' && o.args.length === 1) {
      coef.f = mul(coef.f, frac(-1n, 1n))
      collect(o.args[0], coef, factors, sign)
      return
    }
    if (o.op === '^') {
      const e = exponentFraction(o.args[1])
      if (e) {
        const base = unwrap(o.args[0])
        const bc = constFraction(base)
        // ganzzahlige Potenz einer Zahl direkt ausrechnen
        if (bc && e.d === 1n && e.n >= 0n && e.n < 64n) {
          const pw = { n: bc.n ** e.n, d: bc.d ** e.n }
          coef.f = mul(coef.f, sign === 1n ? pw : frac(pw.d, pw.n))
          return
        }
        factors.push({ base, exp: sign === 1n ? e : frac(-e.n, e.d) })
        return
      }
    }
  }
  factors.push({ base: n, exp: frac(sign, 1n) })
}

function exponentFraction(node: MathNode): Fraction | null {
  const n = unwrap(node)
  const c = constFraction(n)
  if (c) return c
  if (n.type === 'OperatorNode') {
    const o = n as math.OperatorNode
    if (o.op === '-' && o.args.length === 1) {
      const f = exponentFraction(o.args[0])
      return f ? frac(-f.n, f.d) : null
    }
    if (o.op === '/' && o.args.length === 2) {
      const a = exponentFraction(o.args[0])
      const b = exponentFraction(o.args[1])
      return a && b && b.n !== 0n ? frac(a.n * b.d, a.d * b.n) : null
    }
  }
  return null
}

const isAtomic = (s: string) => /^[\p{L}\p{N}.'√∛⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+$/u.test(s) && !/^[√∛].*[\s+−-]/u.test(s)
const wrap = (s: string) => (isAtomic(s) ? s : `(${s})`)

function powerString(base: MathNode, e: Fraction): string {
  const b = render(base)
  if (e.n === 1n && e.d === 1n) return b
  if (e.n === 1n && e.d === 2n) return '√' + wrap(b)
  if (e.n === 1n && e.d === 3n) return '∛' + wrap(b)
  if (e.d === 1n) return wrap(b) + superscript(e.n.toString())
  return `${wrap(b)}^(${e.n}/${e.d})`
}

function joinFactors(parts: string[]): string {
  let out = ''
  for (const s of parts) {
    if (out && /\d$/.test(out) && /^\d/.test(s)) out += '·'
    out += s
  }
  return out
}

function renderProduct(node: MathNode): string {
  const coef = { f: frac(1n, 1n) }
  const factors: Factor[] = []
  collect(node, coef, factors)
  const num = factors.filter((f) => f.exp.n > 0n).map((f) => powerString(f.base, f.exp))
  const den = factors.filter((f) => f.exp.n < 0n).map((f) => powerString(f.base, frac(-f.exp.n, f.exp.d)))
  const neg = coef.f.n < 0n
  const cn = neg ? -coef.f.n : coef.f.n
  const denParts = [...(coef.f.d !== 1n ? [groupThousands(coef.f.d.toString())] : []), ...den.map(wrapSum)]
  const numCount = num.length + (cn !== 1n ? 1 : 0)
  // Summen klammern, sobald sie mit etwas multipliziert oder durch etwas geteilt werden
  const numParts = [
    ...(cn !== 1n || num.length === 0 ? [groupThousands(cn.toString())] : []),
    ...num.map((s) => (numCount > 1 || denParts.length ? wrapSum(s) : s)),
  ]
  let s = joinFactors(numParts)
  if (denParts.length) {
    const d = joinFactors(denParts)
    s += '/' + (denParts.length > 1 ? `(${d})` : d)
  }
  return (neg ? '−' : '') + s
}

const wrapSum = (s: string) => (/[+−]/.test(s.replace(/^−/, '')) && !/^\(.*\)$/.test(s) ? `(${s})` : s)

function renderSum(node: MathNode): string {
  const terms: { neg: boolean; node: MathNode }[] = []
  const flat = (n: MathNode, neg: boolean) => {
    const u = unwrap(n)
    if (u.type === 'OperatorNode') {
      const o = u as math.OperatorNode
      if (o.op === '+' && o.args.length === 2) {
        flat(o.args[0], neg)
        flat(o.args[1], neg)
        return
      }
      if (o.op === '-' && o.args.length === 2) {
        flat(o.args[0], neg)
        flat(o.args[1], !neg)
        return
      }
    }
    terms.push({ neg, node: u })
  }
  flat(node, false)
  return terms
    .map((t, i) => {
      let s = renderProduct(t.node)
      let neg = t.neg
      if (s.startsWith('−')) {
        s = s.slice(1)
        neg = !neg
      }
      return i === 0 ? (neg ? '−' : '') + s : (neg ? ' − ' : ' + ') + s
    })
    .join('')
}

export function render(node: MathNode): string {
  const n = unwrap(node)
  switch (n.type) {
    case 'ConstantNode': {
      const v = (n as math.ConstantNode).value
      return typeof v === 'number' && Number.isSafeInteger(v) ? groupThousands(String(v)) : String(v)
    }
    case 'SymbolNode': {
      const name = (n as math.SymbolNode).name
      return name === 'pi' ? 'π' : name
    }
    case 'FunctionNode': {
      const f = n as math.FunctionNode
      if (f.fn.name === 'sqrt') return '√' + wrap(render(f.args[0]))
      if (f.fn.name === 'abs') return `|${render(f.args[0])}|`
      return `${f.fn.name}(${f.args.map(render).join(', ')})`
    }
    case 'OperatorNode': {
      const o = n as math.OperatorNode
      if ((o.op === '+' || o.op === '-') && o.args.length === 2) return renderSum(o)
      return renderProduct(o)
    }
    default:
      return n.toString()
  }
}

/** Erlaubte Bausteine einer «schönen» exakten Form */
export function isNiceExact(node: MathNode): boolean {
  let ok = true
  node.traverse((c) => {
    if (c.type === 'FunctionNode' && !['sqrt', 'abs'].includes((c as math.FunctionNode).fn.name)) ok = false
    else if (c.type === 'SymbolNode' && !['pi', 'e', 'i', 'sqrt', 'abs'].includes((c as math.SymbolNode).name)) ok = false
    else if (c.type === 'ConstantNode' && !Number.isSafeInteger((c as math.ConstantNode).value as number)) ok = false
  })
  return ok
}

export function prettyExact(nerdamerText: string): string {
  if (/^-?\d+$/.test(nerdamerText)) return groupThousands(nerdamerText)
  return render(math.parse(nerdamerText))
}
