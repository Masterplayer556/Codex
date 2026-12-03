// Fortschritt aus einer laufenden Worker-Aufgabe melden (z. B. bester Playfair-Schlüssel bisher).
// compute.worker.ts setzt den Empfänger vor jedem Aufruf; ausserhalb des Workers passiert nichts.
let sink: ((p: unknown) => void) | null = null

export function setProgressSink(fn: ((p: unknown) => void) | null) {
  sink = fn
}

/** Höchstens alle ~250 ms weitergeben, damit die Oberfläche nicht überflutet wird */
let last = 0
export function reportProgress(p: unknown, force = false) {
  if (!sink) return
  const now = Date.now()
  if (!force && now - last < 250) return
  last = now
  sink(p)
}
