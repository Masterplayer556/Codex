import { memo } from 'react'
import { glyphGeometry, glyphPath } from '../../ciphers/pigpenGeometry'

/** Ein Pigpen-Symbol als SVG (Linien in currentColor, 2 px, Punkt gefüllt). */
export const PigpenGlyph = memo(function PigpenGlyph({ code, size = 28 }: { code: string; size?: number }) {
  const g = glyphGeometry(code)
  if (!g) return null
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="pigpen-glyph">
      <path d={glyphPath(g)} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      {g.dot && <circle cx={g.dot[0]} cy={g.dot[1]} r={1.9} fill="currentColor" />}
    </svg>
  )
})
