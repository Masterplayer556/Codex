// Erweiterte Funktionen: Statistik, Primfaktoren, ggT/kgV, Gleichungen, Analysis, Matrizen, Einheiten.
import { compileFunction } from './graph'
import { math, safeEvaluate, safeParse } from './engine'
import { loadNerdamer, decimalToFraction } from './exact'
import { formatComplex, formatNumber } from './format'
import { isNiceExact, prettyExact } from './pretty'

// ---------------------------------------------------------------- Zahlenlisten und Statistik

/** Liest eine Zahlenliste. Trenner: Leerzeichen, Zeilenumbruch, Semikolon; Komma nur, wenn sonst keiner vorkommt. */
export function parseNumberList(text: string): number[] {
  const s = text.trim().replace(/'/g, '')
  if (!s) return []
  const parts = /[\s;]/.test(s) ? s.split(/[\s;]+/) : s.split(',')
  return parts.filter(Boolean).map((p) => {
    const v = Number(p.replace(',', '.'))
    if (!Number.isFinite(v)) throw new Error(`number:${p}`)
    return v
  })
}

export interface Stats {
  n: number
  sum: number
  mean: number
  median: number
  modes: number[]
  min: number
  max: number
  range: number
  q1: number
  q3: number
  varPop: number
  varSample: number
  sdPop: number
  sdSample: number
}

/** Quantil mit linearer Interpolation (wie Excel QUARTILE.INC) */
function quantile(sorted: number[], p: number): number {
  const pos = (sorted.length - 1) * p
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

export function stats(xs: number[]): Stats {
  if (!xs.length) throw new Error('empty')
  const s = [...xs].sort((a, b) => a - b)
  const n = s.length
  const sum = s.reduce((a, b) => a + b, 0)
  const mean = sum / n
  const sq = s.reduce((a, x) => a + (x - mean) ** 2, 0)
  const counts = new Map<number, number>()
  s.forEach((x) => counts.set(x, (counts.get(x) ?? 0) + 1))
  const maxCount = Math.max(...counts.values())
  const modes = maxCount > 1 ? [...counts].filter(([, c]) => c === maxCount).map(([x]) => x) : []
  return {
    n,
    sum,
    mean,
    median: quantile(s, 0.5),
    modes,
    min: s[0],
    max: s[n - 1],
    range: s[n - 1] - s[0],
    q1: quantile(s, 0.25),
    q3: quantile(s, 0.75),
    varPop: sq / n,
    varSample: n > 1 ? sq / (n - 1) : NaN,
    sdPop: Math.sqrt(sq / n),
    sdSample: n > 1 ? Math.sqrt(sq / (n - 1)) : NaN,
  }
}

// ---------------------------------------------------------------- Primfaktoren, ggT, kgV

const abs = (a: bigint) => (a < 0n ? -a : a)
export const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? abs(a) : gcd(b, a % b))
export const lcm = (a: bigint, b: bigint): bigint => (a === 0n || b === 0n ? 0n : abs(a * b) / gcd(a, b))

function modPow(b: bigint, e: bigint, m: bigint): bigint {
  let r = 1n
  b %= m
  while (e > 0n) {
    if (e & 1n) r = (r * b) % m
    b = (b * b) % m
    e >>= 1n
  }
  return r
}

/** Miller-Rabin, deterministisch für n < 3.3·10^24 */
export function isPrime(n: bigint): boolean {
  if (n < 2n) return false
  for (const p of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n]) {
    if (n === p) return true
    if (n % p === 0n) return false
  }
  let d = n - 1n
  let r = 0
  while (d % 2n === 0n) {
    d /= 2n
    r++
  }
  outer: for (const a of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n]) {
    let x = modPow(a, d, n)
    if (x === 1n || x === n - 1n) continue
    for (let i = 1; i < r; i++) {
      x = (x * x) % n
      if (x === n - 1n) continue outer
    }
    return false
  }
  return true
}

/** Pollard-Rho (Brent) für grosse Faktoren */
function rho(n: bigint): bigint {
  if (n % 2n === 0n) return 2n
  for (let c = 1n; ; c++) {
    let x = 2n
    let y = 2n
    let d = 1n
    const f = (v: bigint) => (v * v + c) % n
    while (d === 1n) {
      x = f(x)
      y = f(f(y))
      d = gcd(x - y, n)
    }
    if (d !== n) return d
  }
}

/** Primfaktorzerlegung: [[Primzahl, Exponent], …] aufsteigend */
export function primeFactors(n: bigint): [bigint, number][] {
  if (n < 2n) throw new Error('range')
  if (n > 10n ** 30n) throw new Error('tooLarge')
  const found: bigint[] = []
  let m = n
  for (let p = 2n; p < 10000n && p * p <= m; p += p === 2n ? 1n : 2n) {
    while (m % p === 0n) {
      found.push(p)
      m /= p
    }
  }
  const stack = m > 1n ? [m] : []
  while (stack.length) {
    const x = stack.pop()!
    if (isPrime(x)) found.push(x)
    else {
      const d = rho(x)
      stack.push(d, x / d)
    }
  }
  found.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  const out: [bigint, number][] = []
  for (const p of found) {
    const last = out[out.length - 1]
    if (last && last[0] === p) last[1]++
    else out.push([p, 1])
  }
  return out
}

export function parseIntegerList(text: string): bigint[] {
  const parts = text
    .trim()
    .replace(/'/g, '')
    .split(/[\s,;]+/)
    .filter(Boolean)
  return parts.map((p) => {
    if (!/^-?\d+$/.test(p)) throw new Error(`int:${p}`)
    return BigInt(p)
  })
}

// ---------------------------------------------------------------- Gleichungen (nerdamer)

export interface Solution {
  /** Variable → Lösungen (schön formatiert) */
  vars: { name: string; values: string[] }[]
}

const pretty = (raw: string) => {
  try {
    const node = safeParse(raw)
    if (isNiceExact(node)) return prettyExact(raw)
  } catch {
    /* unten */
  }
  // Dezimalzahlen kürzen
  return raw.replace(/-?\d+\.\d{11,}/g, (m) => formatNumber(Number(m)))
}

/** Löst eine Gleichung (Variable automatisch, bevorzugt x) oder ein System (eine Gleichung pro Zeile/Semikolon). */
export async function solveEquations(text: string): Promise<Solution> {
  const nerdamer = await loadNerdamer()
  const eqs = text
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((e) => (e.includes('=') ? e : `${e}=0`))
  if (!eqs.length) throw new Error('empty')
  if (eqs.length === 1) {
    const vars = (nerdamer(eqs[0]).variables() as string[]).filter((v) => v !== 'e' && v !== 'pi')
    const v = vars.includes('x') ? 'x' : vars[0]
    if (!v) throw new Error('novar')
    const res = nerdamer.solve(eqs[0], v).toString() // z. B. {3, 2}
    const values = res
      .replace(/^\[|\]$/g, '')
      .replace(/^\{|\}$/g, '')
      .split(',')
      .map((s: string) => s.trim())
      .filter(Boolean)
    return { vars: [{ name: v, values: values.map(pretty) }] }
  }
  const r = nerdamer.solveEquations(eqs).toString() // [{x => 2, y => 1}]
  const vars: Solution['vars'] = []
  for (const m of r.matchAll(/(\w+)\s*=>\s*([^,}]+)/g)) vars.push({ name: m[1], values: [pretty(m[2].trim())] })
  if (!vars.length) throw new Error('nosolution')
  return { vars }
}

// ---------------------------------------------------------------- Ableiten und Integrieren

export function derivative(expr: string, variable = 'x'): string {
  const d = math.derivative(safeParse(expr.replace(/\bln\(/g, 'log(')), variable)
  return d
    .toString({ implicit: 'hide' })
    .replace(/\blog\(/g, 'ln(')
    .replace(/ \* /g, '·')
    .replace(/ \^ /g, '^')
}

/** Simpson-Regel (adaptiv genug durch viele Teilintervalle) */
export function integrateNumeric(expr: string, a: number, b: number, n = 2000): number {
  const f = compileFunction(expr)
  if (!f) throw new Error('syntax')
  const h = (b - a) / n
  let s = f(a) + f(b)
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h)
  const r = (s * h) / 3
  if (!Number.isFinite(r)) throw new Error('diverges')
  return r
}

/** Stammfunktion in nerdamer-Schreibweise (intern); null, wenn es keine geschlossene Form gibt */
async function antiderivativeRaw(expr: string): Promise<string | null> {
  const nerdamer = await loadNerdamer()
  const raw = nerdamer(`integrate(${expr.replace(/\bln\(/g, 'log(')}, x)`).toString()
  return /integrate\(/.test(raw) ? null : raw
}

/** Stammfunktion zur Anzeige (ln statt log, · statt *) */
export async function antiderivative(expr: string): Promise<string | null> {
  const raw = await antiderivativeRaw(expr)
  return raw ? raw.replace(/\blog\(/g, 'ln(').replace(/\*/g, '·') : null
}

/** Bestimmtes Integral exakt als F(b) − F(a), wenn möglich (gegengeprüft mit Simpson) */
export async function definiteExact(expr: string, a: string, b: string, numeric: number): Promise<string | null> {
  const F = await antiderivativeRaw(expr)
  if (!F) return null
  const nerdamer = await loadNerdamer()
  try {
    const sub = (v: string) => nerdamer(F, { x: decimalToFraction(v.replace(/π/g, 'pi')) }).toString()
    const raw = nerdamer(`(${sub(b)})-(${sub(a)})`).toString()
    const node = safeParse(raw)
    if (!isNiceExact(node)) return null
    const check = Number(node.evaluate())
    if (Math.abs(check - numeric) > 1e-6 * Math.max(1, Math.abs(numeric))) return null
    return prettyExact(raw)
  } catch {
    return null
  }
}

// ---------------------------------------------------------------- Matrizen

/** «1 2; 3 4» oder «[[1,2],[3,4]]» oder Zeilen mit Zeilenumbruch */
export function parseMatrix(text: string): number[][] {
  const s = text.trim()
  if (!s) throw new Error('empty')
  let rows: number[][]
  if (s.startsWith('[')) {
    const v = safeEvaluate(s) as { toArray?: () => unknown } | unknown[]
    const arr = (Array.isArray(v) ? v : (v as { toArray: () => unknown }).toArray()) as unknown[]
    rows = (Array.isArray(arr[0]) ? arr : [arr]) as number[][]
  } else {
    rows = s
      .split(/[;\n]+/)
      .map((r) => r.trim())
      .filter(Boolean)
      .map((r) => r.split(/[\s,]+/).filter(Boolean).map((x) => Number(safeEvaluate(x))))
  }
  const cols = rows[0]?.length ?? 0
  if (!cols || rows.some((r) => r.length !== cols || r.some((x) => typeof x !== 'number' || !Number.isFinite(x)))) throw new Error('shape')
  return rows
}

export type MatrixOp = 'det' | 'inv' | 'transpose' | 'add' | 'sub' | 'mul' | 'eigs'

export function matrixOp(op: MatrixOp, a: number[][], b?: number[][]): number | number[][] | number[] {
  switch (op) {
    case 'det':
      return math.det(a)
    case 'inv': {
      // Singulär relativ zur Grösse der Einträge prüfen (1e-5·I ist invertierbar)
      const scale = Math.max(1e-300, ...a.flat().map(Math.abs)) ** a.length
      if (Math.abs(math.det(a)) <= scale * 1e-12) throw new Error('singular')
      return math.inv(a)
    }
    case 'transpose':
      return math.transpose(a)
    case 'add':
      return math.add(a, b!) as number[][]
    case 'sub':
      return math.subtract(a, b!) as number[][]
    case 'mul':
      return math.multiply(a, b!) as number[][]
    case 'eigs': {
      const r = math.eigs(a) as unknown as { values: number[] | { toArray: () => number[] } }
      const vals = Array.isArray(r.values) ? r.values : r.values.toArray()
      // komplexe Eigenwerte als Text «a ± bi» statt NaN
      return vals.map((v) => (typeof v === 'number' ? v : math.isComplex(v) ? formatComplex((v as math.Complex).re, (v as math.Complex).im) : NaN)) as number[]
    }
  }
}

// ---------------------------------------------------------------- Einheiten

const TEMP = /(-?\d+(?:\.\d+)?)\s*deg([CF])/g

/**
 * Rechnen mit zwei Temperaturen: «30 °C − 20 °C» ist eine Differenz von 10 K (nicht 283 K).
 * Eine Summe zweier Temperaturen ergibt keinen Sinn → Fehler «tempsum». Sonst null (normale Rechnung).
 */
function temperatureDifference(s: string): string | null {
  const [left, target = ''] = s.split(/\s+to\s+/)
  const temps = [...left.matchAll(TEMP)]
  if (temps.length < 2) return null
  const rest = left.replace(TEMP, '')
  if (!/[-+]/.test(rest)) return null
  if (/\+/.test(rest)) throw new Error('tempsum')
  const kelvin = left.replace(TEMP, (_, n: string, u: string) => `(${u === 'C' ? Number(n) + 273.15 : ((Number(n) - 32) * 5) / 9 + 273.15})`)
  const k = safeEvaluate(kelvin) as unknown
  if (typeof k !== 'number') return null
  const t = target.trim()
  // Differenzen: 1 K = 1 °C, 1 K = 1.8 °F
  if (t === 'degF') return `${formatNumber(k * 1.8)} °F`
  if (t === 'degC') return `${formatNumber(k)} °C`
  return `${formatNumber(k)} K`
}

/** «5 km/h to m/s», «100 °C in °F» → Ergebnis mit Einheit */
export function unitCalc(text: string): string {
  const s = text
    .replace(/°\s*C\b/g, 'degC')
    .replace(/°\s*F\b/g, 'degF')
    // nur das letzte «in» vor der Zieleinheit heisst «umrechnen in»; «5 in to cm» meint Zoll
    .replace(/\s+in\s+(?=\S+\s*$)/, ' to ')
    // «min» ist in math.js auch die Funktion Minimum
    .replace(/\bmin\b(?!\s*\()/g, 'minute')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
  const diff = temperatureDifference(s)
  if (diff !== null) return diff
  const v = safeEvaluate(s) as unknown
  if (math.isUnit(v)) {
    const u = v as math.Unit
    const num = u.toNumber()
    const unit = u.formatUnits()
    return `${formatNumber(num)} ${unit.replace(/degC/g, '°C').replace(/degF/g, '°F').replace(/\bminute\b/g, 'min')}`.trim()
  }
  if (typeof v === 'number') return formatNumber(v)
  throw new Error('unit')
}
