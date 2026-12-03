// Zahlenformat: 10 signifikante Stellen, Dezimalpunkt, Tausendertrennung im Schweizer Stil (1'000'000).

const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' }
export const superscript = (s: string) => [...s].map((c) => SUP[c] ?? c).join('')

/** Tausendertrennung für einen Ganzzahl-String (mit optionalem Minus). */
export function groupThousands(int: string): string {
  const neg = int.startsWith('-')
  const d = neg ? int.slice(1) : int
  const out = d.replace(/\B(?=(\d{3})+(?!\d))/g, "'")
  return (neg ? '−' : '') + out
}

export const SIG_DIGITS = 10

export function formatNumber(x: number, digits = SIG_DIGITS): string {
  if (Number.isNaN(x)) return 'NaN'
  if (!Number.isFinite(x)) return x > 0 ? '∞' : '−∞'
  if (x === 0) return '0'
  const abs = Math.abs(x)
  // JavaScript schreibt ab < 1e-6 selbst Exponenten («1e-7»): ab dort einheitlich «× 10⁻⁷»
  if (abs >= 1e15 || abs < 1e-6) {
    const [m, e] = x.toExponential(digits - 1).split('e')
    const mant = m.replace(/\.?0+$/, '').replace('-', '−')
    return `${mant} × 10${superscript(String(Number(e)))}`
  }
  const s = Number(x.toPrecision(digits)).toString()
  // toString kann bei sehr kleinen Zahlen Exponenten liefern; oben abgefangen
  const [int, frac] = s.split('.')
  return groupThousands(int) + (frac ? '.' + frac : '')
}

/** Komplexe Zahl a + bi */
export function formatComplex(re: number, im: number): string {
  const r = Math.abs(re) < 1e-15 * Math.max(1, Math.abs(im)) ? 0 : re
  const i = Math.abs(im) < 1e-15 * Math.max(1, Math.abs(re)) ? 0 : im
  if (i === 0) return formatNumber(r)
  const imAbs = Math.abs(i)
  const imStr = imAbs === 1 ? 'i' : `${formatNumber(imAbs)}i`
  if (r === 0) return (i < 0 ? '−' : '') + imStr
  return `${formatNumber(r)} ${i < 0 ? '−' : '+'} ${imStr}`
}
