// Text ↔ Zeichencodes (Unicode-Codepunkte oder UTF-8-Bytes) in Dezimal, Hex oder Binär.
export type CodeFormat = 'dec' | 'hex' | 'bin'
export type CodeUnit = 'codepoint' | 'utf8'

const RADIX: Record<CodeFormat, number> = { dec: 10, hex: 16, bin: 2 }

function fmt(n: number, f: CodeFormat, unit: CodeUnit): string {
  if (f === 'dec') return String(n)
  if (f === 'hex') return n.toString(16).toUpperCase().padStart(unit === 'utf8' || n < 256 ? 2 : 4, '0')
  return n.toString(2).padStart(unit === 'utf8' || n < 256 ? 8 : 16, '0')
}

export function textToCodes(text: string, f: CodeFormat = 'dec', unit: CodeUnit = 'codepoint'): string {
  const nums = unit === 'utf8' ? [...new TextEncoder().encode(text)] : [...text].map((c) => c.codePointAt(0)!)
  return nums.map((n) => fmt(n, f, unit)).join(' ')
}

/** Codes → Text. Trenner: Leerzeichen, Komma, Semikolon; Präfixe 0x/0b/U+ erlaubt. Wirft bei ungültigen Werten. */
export function codesToText(input: string, f: CodeFormat = 'dec', unit: CodeUnit = 'codepoint'): string {
  const parts = input
    .trim()
    .split(/[\s,;]+/)
    .filter(Boolean)
  const nums = parts.map((p) => {
    // Präfix nur passend zum Format entfernen: in Hex ist «0B85» die Zahl B85
    const s = p.replace(f === 'bin' ? /^0b/i : f === 'hex' ? /^(0x|u\+|\\u)/i : /^$/, '')
    const re = f === 'dec' ? /^\d+$/ : f === 'hex' ? /^[0-9a-f]+$/i : /^[01]+$/
    if (!re.test(s)) throw new Error('invalid')
    return parseInt(s, RADIX[f])
  })
  if (unit === 'utf8') {
    if (nums.some((n) => n > 255)) throw new Error('invalid')
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(nums))
  }
  if (nums.some((n) => n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff))) throw new Error('invalid')
  return String.fromCodePoint(...nums)
}
