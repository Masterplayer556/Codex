import { navigate } from '../lib/router'
import type { Params } from './ops'

/** «In Werkbank»: Eingabe und Verfahren als ersten Schritt übernehmen */
export function openInWorkbench(input: string, op: string, p: Params = {}) {
  navigate('/workbench', { input, steps: JSON.stringify([{ op, p }]) })
}

/** Mehrere Schritte auf einmal übernehmen (z. B. erkannte Kette Base64 → Caesar) */
export function openStepsInWorkbench(input: string, steps: { op: string; params?: Params }[]) {
  navigate('/workbench', { input, steps: JSON.stringify(steps.map((s) => ({ op: s.op, p: s.params ?? {} }))) })
}
