import type { PointerEvent } from 'react'

/** Lichtreflex folgt dem Finger: setzt --gx/--gy (Prozent) auf dem Glas-Element. */
export function glassLight(e: PointerEvent<HTMLElement>): void {
  const el = e.currentTarget
  const r = el.getBoundingClientRect()
  if (!r.width || !r.height) return
  el.style.setProperty('--gx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`)
  el.style.setProperty('--gy', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`)
}
