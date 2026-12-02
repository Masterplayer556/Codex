// Erkennungs-Treffer → erster Werkbank-Schritt (Verfahren + Einstellungen).
import type { Candidate, Layer } from './detect'

export interface WorkbenchStart {
  op: string
  params?: Record<string, string>
}

/** Alle Werkbank-Schritte eines Treffers (bei Ketten mehrere) */
export function candidateToSteps(c: Candidate): WorkbenchStart[] | null {
  if (c.layers) {
    const steps = c.layers.map((l) => candidateToWorkbench(l))
    return steps.every((x) => x) ? (steps as WorkbenchStart[]) : null
  }
  const one = candidateToWorkbench(c)
  return one ? [one] : null
}

export function candidateToWorkbench(c: Candidate | Layer): WorkbenchStart | null {
  const p = ('target' in c ? c.target?.params : undefined) ?? {}
  switch (c.method) {
    case 'caesar':
      return { op: 'caesar-decrypt', params: { shift: String(c.params.shift) } }
    case 'vigenere':
      return { op: 'vigenere-decrypt', params: { key: String(c.params.key) } }
    case 'affine':
      return { op: 'affine-decrypt', params: { a: String(c.params.a), b: String(c.params.b) } }
    case 'railfence':
      return { op: 'railfence-decrypt', params: { rails: String(c.params.rails), offset: '0', spaces: 'keep' } }
    case 'atbash':
      return { op: 'atbash' }
    case 'rot47':
      return { op: 'rot47' }
    case 'base64':
      return { op: 'base64-decode' }
    case 'base32':
      return { op: 'base32-decode' }
    case 'morse':
      return { op: 'morse-decode' }
    case 'a1z26':
      return { op: 'a1z26-decode' }
    case 'bacon':
      return { op: 'bacon-decode', params: { variant: p.variant ?? '26' } }
    case 'braille':
      return { op: 'braille-decode' }
    case 'nato':
      return { op: 'nato-decode' }
    case 'polybius':
      return { op: 'polybius-decode', params: { variant: 'numbers' } }
    case 'hex':
      return { op: 'codes-decode', params: { format: 'hex', unit: 'utf8' } }
    case 'binary':
      return { op: 'codes-decode', params: { format: 'bin', unit: 'utf8' } }
    case 'decimal':
      return { op: 'codes-decode', params: { format: 'dec', unit: 'codepoint' } }
    case 'reverse':
      return { op: 'text-reverse' }
    case 'url':
      return { op: 'url-decode' }
    case 'number':
      return p.base ? { op: 'numbers-convert', params: { from: p.base, to: '10' } } : null
    default:
      return null
  }
}
