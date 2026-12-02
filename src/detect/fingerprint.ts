// Chiffre-Fingerabdruck: einfache Kennzahlen des Geheimtexts und was sie über das Verfahren verraten.
import { transliterate } from '../ciphers/alphabet'
import type { MessageKey } from '../i18n/de'

export interface Fingerprint {
  chars: number
  letters: number
  digits: number
  distinct: number
  /** Koinzidenzindex A–Z (ab 20 Buchstaben, sonst null) */
  ioc: number | null
  /** Hinweise, wahrscheinlichste zuerst */
  hints: MessageKey[]
}

const COMMON = new Set('ENISRATHO')

export function fingerprint(text: string): Fingerprint {
  const t = text.normalize('NFC')
  const visible = [...t].filter((c) => !/\s/.test(c))
  const az = [...transliterate(t).toUpperCase()].filter((c) => c >= 'A' && c <= 'Z')
  const letters = az.length
  const digits = visible.filter((c) => /\d/.test(c)).length
  const counts = new Map<string, number>()
  for (const c of az) counts.set(c, (counts.get(c) ?? 0) + 1)
  let ioc: number | null = null
  if (letters >= 20) {
    let s = 0
    for (const v of counts.values()) s += (v * (v - 1)) / (letters * (letters - 1))
    ioc = Math.round(s * 10000) / 10000
  }
  const hints: MessageKey[] = []
  const compact = visible.join('')

  if (compact && /^[ADFGVX]+$/i.test(compact) && compact.length >= 10) hints.push(compact.length % 2 ? 'fp.adfgvxOdd' : 'fp.adfgvx')
  else if (compact && /^[1-5]+$/.test(compact) && compact.length >= 6) hints.push('fp.polybius')
  else if (/^\s*\d{2,3}(\s+\d{2,3})+\s*$/.test(t)) {
    const nums = t.trim().split(/\s+/).map(Number)
    if (nums.every((n) => n >= 22 && n <= 110)) hints.push('fp.nihilist')
  }

  if (letters >= 40 && letters >= visible.length * 0.8 && ioc !== null) {
    const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 6)
    const common = top.filter(([c]) => COMMON.has(c)).length
    if (ioc >= 0.06) hints.push(common >= 5 ? 'fp.transposition' : 'fp.mono')
    else if (ioc < 0.055) {
      const noJ = !counts.has('J')
      const even = letters % 2 === 0
      let doubled = false
      for (let i = 0; i + 1 < az.length; i += 2) if (az[i] === az[i + 1]) doubled = true
      if (noJ && even && !doubled) hints.push('fp.playfair')
      if (noJ && counts.size <= 25) hints.push('fp.square')
      hints.push(ioc < 0.045 ? 'fp.polyStrong' : 'fp.poly')
    }
  } else if (letters > 0 && letters < 40 && letters >= visible.length * 0.8) hints.push('fp.short')

  return { chars: [...t].length, letters, digits, distinct: new Set(visible).size, ioc, hints }
}
