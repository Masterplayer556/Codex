import { beforeAll, describe, expect, it } from 'vitest'
import { OPS, ensureCalc, newStep, parseSteps, runChain, type Step } from './ops'

beforeAll(() => ensureCalc())

describe('Werkbank-Verfahren', () => {
  it('jedes Verfahren läuft mit Standardwerten', () => {
    const inputs: Record<string, string> = {
      'base64-decode': 'SGFsbG8=',
      'url-decode': 'a%20b',
      'codes-decode': '72 105',
      'roman-encode': '2026',
      'roman-decode': 'MMXXVI',
      'numbers-convert': '255',
      'units-convert': '10',
      'morse-decode': '... --- ...',
      'pigpen-decode': 'g21 g22',
      'a1z26-decode': '8-9',
      'playfair-decrypt': 'BMOD',
      'bacon-decode': 'AABBB ABAAA',
      'polybius-decode': '23 11',
      'nato-decode': 'Alfa Bravo',
      'base32-decode': 'MZXW6YTBOI======',
      'braille-decode': '⠓⠁',
      'calc-eval': '2+3',
      'adfgvx-decrypt': 'ADFGVX',
      'nihilist-decrypt': '',
      'multitap-decode': '44 2 555',
      'color-convert': '#39E6A1',
    }
    for (const op of OPS) {
      const r = runChain(inputs[op.id] ?? 'Hallo Welt', [newStep(op.id)])
      expect(r[0].error, op.id).toBeUndefined()
      expect(typeof r[0].output, op.id).toBe('string')
    }
  })

  it('Kette: Caesar +3 → Base64 → zurück', () => {
    const steps: Step[] = [
      { op: 'caesar-encrypt', p: { shift: '3' } },
      { op: 'base64-encode', p: {} },
      { op: 'base64-decode', p: {} },
      { op: 'caesar-decrypt', p: { shift: '3' } },
    ]
    const r = runChain('HALLO WELT', steps)
    expect(r.map((x) => x.output)).toEqual(['KDOOR ZHOW', 'S0RPT1IgWkhPVw==', 'KDOOR ZHOW', 'HALLO WELT'])
  })

  it('Kette: Text → Morse → Text, Zahlen, Einheiten, Römisch', () => {
    expect(runChain('SOS', [{ op: 'morse-encode', p: {} }, { op: 'morse-decode', p: {} }]).at(-1)?.output).toBe('SOS')
    expect(runChain('255', [{ op: 'numbers-convert', p: { from: '10', to: '2' } }])[0].output).toBe('1111 1111')
    expect(runChain('100', [{ op: 'units-convert', p: { from: '°C', to: '°F' } }])[0].output).toBe('212')
    expect(runChain('1994', [{ op: 'roman-encode', p: {} }])[0].output).toBe('MCMXCIV')
  })

  it('Rechnen: Ausdruck mit x und ohne Ausdruck', () => {
    expect(runChain('255', [{ op: 'calc-eval', p: { expr: 'x*2' } }])[0].output).toBe('510')
    expect(runChain('sqrt(2)*sin(30)', [{ op: 'calc-eval', p: {} }])[0].output).toBe('0.707106781187')
    expect(runChain('1994', [{ op: 'calc-eval', p: { expr: 'x+32' } }, { op: 'roman-encode', p: {} }]).at(-1)?.output).toBe('MMXXVI')
    expect(runChain('abc', [{ op: 'calc-eval', p: { expr: 'x*2' } }])[0].error).toBeTruthy()
  })

  it('Fehler stoppt die Kette', () => {
    const r = runChain('kein base64!', [{ op: 'base64-decode', p: {} }, { op: 'text-upper', p: {} }])
    expect(r[0].error).toBeTruthy()
    expect(r[1]).toEqual({})
  })

  it('Steps aus URL lesen (kaputte Einträge werden ignoriert)', () => {
    expect(parseSteps('[{"op":"text-upper","p":{}},{"op":"gibtsnicht"},{"x":1}]')).toEqual([{ op: 'text-upper', p: {} }])
    expect(parseSteps('kaputt')).toEqual([])
    expect(parseSteps('[{"op":"caesar-encrypt","p":{"shift":5}}]')).toEqual([{ op: 'caesar-encrypt', p: { shift: '5' } }])
  })
})
