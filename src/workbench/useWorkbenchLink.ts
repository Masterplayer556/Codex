import { navigate } from '../lib/router'
import type { Params } from './ops'

/** «In Werkbank»: Eingabe und Verfahren als ersten Schritt übernehmen */
export function openInWorkbench(input: string, op: string, p: Params = {}) {
  navigate('/workbench', { input, steps: JSON.stringify([{ op, p }]) })
}
