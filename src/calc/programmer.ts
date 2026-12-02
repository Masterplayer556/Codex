// Programmierer-Rechner: ganze Zahlen mit fester Bitbreite (Zweierkomplement), Eingabe in Hex/Dez/Okt/Bin.
// Vorrang wie in C: ~ (unär), * / %, + -, << >>, &, ^, |

export type Width = 8 | 16 | 32 | 64
export type PBase = 2 | 8 | 10 | 16

export interface ProgOptions {
  width: Width
  base: PBase
  signed: boolean
}

type Tok = { t: 'num'; v: bigint } | { t: 'op'; v: string } | { t: '(' } | { t: ')' }

const WORDS: Record<string, string> = { and: '&', or: '|', xor: '^', not: '~', shl: '<<', shr: '>>', mod: '%' }
const DIGITS: Record<PBase, RegExp> = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^[0-9]+$/, 16: /^[0-9a-f]+$/i }

export class ProgError extends Error {}

export function mask(width: Width): bigint {
  return (1n << BigInt(width)) - 1n
}

/** Auf Bitbreite kürzen (unsigned Darstellung) */
export const wrap = (v: bigint, w: Width) => v & mask(w)

/** Unsigned-Bitmuster als vorzeichenbehaftete Zahl lesen */
export function toSigned(v: bigint, w: Width): bigint {
  const top = 1n << BigInt(w - 1)
  return v & top ? v - (1n << BigInt(w)) : v
}

function tokenize(input: string, base: PBase): Tok[] {
  // Tausender- und Gruppentrenner (1'000, FFFF FFFF, 1010_1010) gehören zur Zahl, wie in der eigenen Anzeige
  const s = input
    .replace(/[×·]/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–]/g, '-')
    .replace(/(?<=[0-9a-z])['_]+(?=[0-9a-z])/gi, '')
    .split(/\s+/)
    .filter(Boolean)
    .reduce<string[]>((acc, w) => {
      const prev = acc[acc.length - 1]
      const isNum = (x: string) => DIGITS[base].test(x) && !WORDS[x.toLowerCase()]
      if (prev !== undefined && isNum(prev) && isNum(w)) acc[acc.length - 1] = prev + w
      else acc.push(w)
      return acc
    }, [])
    .join(' ')
  const out: Tok[] = []
  let i = 0
  while (i < s.length) {
    const c = s[i]
    if (c === ' ') {
      i++
      continue
    }
    if (c === '(' || c === ')') {
      out.push({ t: c })
      i++
      continue
    }
    if (s.startsWith('<<', i) || s.startsWith('>>', i)) {
      out.push({ t: 'op', v: s.slice(i, i + 2) })
      i += 2
      continue
    }
    if ('+-*/%&|^~'.includes(c)) {
      out.push({ t: 'op', v: c })
      i++
      continue
    }
    // Wort-Operatoren (AND, OR …), nur als eigenes Wort (sonst Zahl, z. B. Hex «AD»)
    const word = /^[a-z]+/i.exec(s.slice(i))?.[0].toLowerCase()
    if (word && WORDS[word] && !/[0-9a-z]/i.test(s[i - 1] ?? ' ') && !/[0-9a-z]/i.test(s[i + word.length] ?? ' ')) {
      out.push({ t: 'op', v: WORDS[word] })
      i += word.length
      continue
    }
    // In Hex ist «0B00» die Zahl B00, kein Binär-Präfix
    const m = (base === 16 ? /^(0x[0-9a-f]+|[0-9a-z]+)/i : /^(0x[0-9a-f]+|0b[01]+|0o[0-7]+|[0-9a-z]+)/i).exec(s.slice(i))
    if (!m) throw new ProgError(`char:${c}`)
    const lit = m[0]
    let v: bigint
    if (/^0x/i.test(lit)) v = BigInt(lit)
    else if (base !== 16 && /^0b/i.test(lit)) v = BigInt(lit)
    else if (/^0o/i.test(lit)) v = BigInt(lit)
    else {
      if (!DIGITS[base].test(lit)) throw new ProgError(`digit:${lit}`)
      v = base === 10 ? BigInt(lit) : BigInt((base === 16 ? '0x' : base === 2 ? '0b' : '0o') + lit)
    }
    out.push({ t: 'num', v })
    i += lit.length
  }
  return out
}

const PREC: Record<string, number> = { '|': 1, '^': 2, '&': 3, '<<': 4, '>>': 4, '+': 5, '-': 5, '*': 6, '/': 6, '%': 6 }

/** Wertet einen Ausdruck aus und liefert das Bitmuster (unsigned, auf Breite gekürzt). */
export function evaluateProg(input: string, o: ProgOptions): bigint {
  const toks = tokenize(input, o.base)
  if (!toks.length) throw new ProgError('empty')
  let pos = 0
  const w = o.width
  const W = BigInt(w)

  const unary = (): bigint => {
    const tk = toks[pos]
    if (!tk) throw new ProgError('syntax')
    if (tk.t === 'op' && (tk.v === '~' || tk.v === '-' || tk.v === '+')) {
      pos++
      const v = unary()
      return tk.v === '~' ? wrap(~v, w) : tk.v === '-' ? wrap(-v, w) : v
    }
    if (tk.t === '(') {
      pos++
      const v = binary(0)
      if (toks[pos]?.t !== ')') throw new ProgError('paren')
      pos++
      return v
    }
    if (tk.t === 'num') {
      pos++
      return wrap(tk.v, w)
    }
    throw new ProgError('syntax')
  }

  const apply = (op: string, a: bigint, b: bigint): bigint => {
    const sa = o.signed ? toSigned(a, w) : a
    const sb = o.signed ? toSigned(b, w) : b
    switch (op) {
      case '+':
        return wrap(a + b, w)
      case '-':
        return wrap(a - b, w)
      case '*':
        return wrap(a * b, w)
      case '/':
        if (b === 0n) throw new ProgError('div0')
        return wrap(sa / sb, w) // BigInt-Division rundet gegen 0 (wie C)
      case '%':
        if (b === 0n) throw new ProgError('div0')
        return wrap(sa % sb, w)
      case '&':
        return a & b
      case '|':
        return a | b
      case '^':
        return a ^ b
      case '<<':
        return b >= W ? 0n : wrap(a << b, w)
      case '>>':
        // signed: arithmetisch (Vorzeichen bleibt), unsigned: logisch
        if (b >= W) return o.signed && sa < 0n ? mask(w) : 0n
        return wrap(o.signed ? sa >> b : a >> b, w)
    }
    throw new ProgError('op')
  }

  const binary = (minPrec: number): bigint => {
    let left = unary()
    for (;;) {
      const tk = toks[pos]
      if (!tk || tk.t !== 'op' || !(tk.v in PREC) || PREC[tk.v] < minPrec) return left
      pos++
      const right = binary(PREC[tk.v] + 1)
      left = apply(tk.v, left, right)
    }
  }

  const v = binary(0)
  if (pos !== toks.length) throw new ProgError('syntax')
  return v
}

/** Anzeige eines Bitmusters in einer Basis */
export function formatProg(v: bigint, base: PBase, o: Pick<ProgOptions, 'width' | 'signed'>): string {
  if (base === 10) {
    const n = o.signed ? toSigned(v, o.width) : v
    const s = (n < 0n ? -n : n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "'")
    return (n < 0n ? '−' : '') + s
  }
  if (base === 2) {
    const s = v.toString(2).padStart(o.width, '0')
    return s.replace(/(.{4})(?=.)/g, '$1 ')
  }
  if (base === 16) return v.toString(16).toUpperCase().replace(/\B(?=([0-9A-F]{4})+(?![0-9A-F]))/g, ' ')
  return v.toString(8)
}

/** Wert als Eingabe in einer Basis (ohne Trenner), für «Bit umschalten» und Basiswechsel */
export function literal(v: bigint, base: PBase): string {
  return v.toString(base).toUpperCase()
}
