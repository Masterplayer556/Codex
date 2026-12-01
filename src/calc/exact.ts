// Exakte Form über nerdamer (wird erst bei Bedarf geladen).
import type { MathNode } from 'mathjs'
import { math, parseExpression, transform, type AngleUnit } from './engine'
import { isNiceExact, prettyExact } from './pretty'

type Nerdamer = typeof import('nerdamer')
let nerdamerPromise: Promise<Nerdamer> | null = null
export function loadNerdamer(): Promise<Nerdamer> {
  nerdamerPromise ??= import('nerdamer').then((m) => (m.default ?? m) as unknown as Nerdamer)
  return nerdamerPromise
}

/** Dezimalzahl als exakter Bruch: "0.125" → "(125/1000)", "1e-5" → "(1/100000)" */
export function decimalToFraction(s: string): string {
  const m = /^(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(s)
  if (!m) return s
  const [, int, frac = '', expStr = '0'] = m
  let num = BigInt(int + frac)
  let den = 10n ** BigInt(frac.length)
  const exp = Number(expStr)
  if (exp > 0) num *= 10n ** BigInt(exp)
  else if (exp < 0) den *= 10n ** BigInt(-exp)
  return den === 1n ? num.toString() : `(${num}/${den})`
}

/** math.js-Baum → nerdamer-Syntax */
export function toNerdamer(node: MathNode): string {
  return node.toString({
    implicit: 'show',
    parenthesis: 'all',
    handler: (n: MathNode, options: object): string | undefined => {
      if (n.type === 'ConstantNode') {
        const v = (n as math.ConstantNode).value
        if (typeof v === 'number') return decimalToFraction(String(v))
      }
      if (n.type === 'FunctionNode') {
        const f = n as math.FunctionNode
        const a = f.args.map((x) => x.toString(options))
        if (f.fn.name === 'cbrt') return `((${a[0]})^(1/3))`
        if (f.fn.name === 'nthRoot') return `((${a[0]})^(1/(${a[1]})))`
        if (f.fn.name === 'exp') return `(e^(${a[0]}))`
      }
      return undefined
    },
  })
}

export interface ExactOptions {
  angle: AngleUnit
  /** Exakte Form von Ans (nerdamer-Syntax), falls vorhanden */
  ansExact?: string | null
  /** Dezimalwert zum Gegenprüfen */
  numeric: number | null
}

export interface ExactResult {
  /** Anzeige, z. B. √2/2 */
  display: string
  /** nerdamer-Text (für Ans) */
  raw: string
}

/** Liefert die exakte Form oder null, wenn es keine schöne exakte Form gibt. */
export async function exactForm(input: string, o: ExactOptions): Promise<ExactResult | null> {
  const nerdamer = await loadNerdamer()
  try {
    const ans = o.ansExact ? math.parse(o.ansExact) : undefined
    const node = transform(parseExpression(input), o.angle, ans)
    const raw = nerdamer(toNerdamer(node)).toString()
    const parsed = /^-?\d+$/.test(raw) ? null : math.parse(raw)
    if (parsed && !isNiceExact(parsed)) return null
    // Gegenprobe mit dem Dezimalwert
    if (o.numeric !== null) {
      const check = parsed ? Number(parsed.evaluate()) : Number(raw)
      if (!Number.isFinite(check)) return null
      const tol = 1e-9 * Math.max(1, Math.abs(o.numeric))
      if (Math.abs(check - o.numeric) > tol && !(Math.abs(o.numeric) > 1e15 && Math.abs(check / o.numeric - 1) < 1e-9)) return null
    }
    return { display: prettyExact(raw), raw }
  } catch {
    return null
  }
}
