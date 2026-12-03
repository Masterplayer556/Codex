import { describe, expect, it } from 'vitest'
import { OPS } from '../workbench/ops'
import { detect } from './detect'
import { candidateToWorkbench } from './toWorkbench'

describe('Erkennung → Werkbank (I4)', () => {
  it('jeder Treffer mit Werkbank-Schritt ergibt im ersten Schritt dieselbe Ausgabe', async () => {
    const inputs = ['Uryyb Jbeyq, qvrf vfg rva Grfg', 'SGFsbG8gV2VsdA==', '48 61 6c 6c 6f', '8-1-12-12-15', '.... .- .-.. .-.. ---', 'Svool Dliow']
    for (const input of inputs) {
      const r = await detect(input)
      const c = r.candidates[0]
      const wb = candidateToWorkbench(c)
      expect(wb, `${input}: ${c.method}`).not.toBeNull()
      const op = OPS.find((o) => o.id === wb!.op)!
      expect(op, wb!.op).toBeTruthy()
      const out = op.run(input, { ...op.defaults, ...wb!.params })
      expect(out.trim().toUpperCase(), `${c.method}`).toBe(c.output.trim().toUpperCase())
    }
  })
})
