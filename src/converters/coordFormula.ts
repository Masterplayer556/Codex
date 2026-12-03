// Formel-Koordinaten (Geocaching): «N 47° 2A.(B*2)C E 008° 3(A+1).DEF» mit A=…, B=… ausfüllen.

/** «A=3, B=5; C:7» → { A: 3, B: 5, C: 7 } */
export function parseVars(s: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const m of s.matchAll(/([A-Za-z])\s*[=:]\s*(-?\d+(?:[.,]\d+)?)/g)) out[m[1].toUpperCase()] = Number(m[2].replace(',', '.'))
  return out
}

/** Kleiner Rechner nur für + − × ÷ und Klammern (kein eval) */
export function evalArith(expr: string): number {
  const src = expr.replace(/\s+/g, '').replace(/[x×·]/g, '*').replace(/[÷:]/g, '/').replace(/[−–]/g, '-')
  let i = 0
  const num = (): number => {
    if (src[i] === '-') {
      i++
      return -num()
    }
    if (src[i] === '+') {
      i++
      return num()
    }
    if (src[i] === '(') {
      i++
      const v = sum()
      if (src[i] !== ')') throw new Error('paren')
      i++
      return v
    }
    const m = /^\d+(?:[.,]\d+)?/.exec(src.slice(i))
    if (!m) throw new Error('number')
    i += m[0].length
    return Number(m[0].replace(',', '.'))
  }
  const product = (): number => {
    let v = num()
    while (src[i] === '*' || src[i] === '/') {
      const op = src[i++]
      const r = num()
      v = op === '*' ? v * r : v / r
    }
    return v
  }
  const sum = (): number => {
    let v = product()
    while (src[i] === '+' || src[i] === '-') {
      const op = src[i++]
      const r = product()
      v = op === '+' ? v + r : v - r
    }
    return v
  }
  const v = sum()
  if (i !== src.length || !Number.isFinite(v)) throw new Error('syntax')
  return v
}

const fmt = (v: number) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6))

/** Ist der Buchstabe an Stelle i eine Himmelsrichtung (vor einer Gradzahl) und keine Variable? */
function isHemisphere(s: string, i: number): boolean {
  if (!/[NSEWO]/.test(s[i])) return false
  const before = i === 0 ? ' ' : s[i - 1]
  if (!/[\s,;/]/.test(before)) return false
  return /^\s*[\d(]/.test(s.slice(i + 1)) || /^\s*[A-Z]{0,2}\d*\s*°/.test(s.slice(i + 1))
}

export interface FormulaResult {
  text: string
  /** Variablen ohne Wert */
  missing: string[]
  /** Rechenfehler in Klammern */
  error?: boolean
}

export function fillFormula(template: string, vars: Record<string, number>): FormulaResult {
  const missing = new Set<string>()
  let s = template.toUpperCase().replace(/[−–]/g, '-')
  let error = false
  // Klammern von innen nach aussen ausrechnen; nebeneinander stehende Werte darin = mal (2A → 2*A)
  for (let guard = 0; guard < 50 && /\([^()]*\)/.test(s); guard++) {
    s = s.replace(/\(([^()]*)\)/, (_, inner: string) => {
      let expr = inner.replace(/[A-Z]/g, (ch) => {
        if (vars[ch] === undefined) {
          missing.add(ch)
          return '0'
        }
        return `(${vars[ch]})`
      })
      expr = expr.replace(/(\d|\))\s*\(/g, '$1*(').replace(/\)\s*(\d)/g, ')*$1')
      try {
        return fmt(evalArith(expr))
      } catch {
        error = true
        return '?'
      }
    })
  }
  // Einzelne Variablen ausserhalb von Klammern: Ziffern einsetzen (2A → 23 bei A=3)
  let out = ''
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (/[A-Z]/.test(ch) && !isHemisphere(s, i)) {
      if (vars[ch] === undefined) {
        missing.add(ch)
        out += ch
      } else out += fmt(vars[ch])
    } else out += ch
  }
  return { text: out, missing: [...missing].sort(), error }
}
