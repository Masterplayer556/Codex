import { memo } from 'react'
import { parseCode } from '../../ciphers/pigpen'

/** Ein Pigpen-Symbol als SVG (Linien in currentColor, 2 px, Punkt gefüllt). */
export const PigpenGlyph = memo(function PigpenGlyph({ code, size = 28 }: { code: string; size?: number }) {
  const s = parseCode(code)
  if (!s) return null
  let shape: string
  let dot: [number, number] = [12, 12]
  if (s.shape === 'grid') {
    const segs: string[] = []
    if (s.c > 0) segs.push('M4 4V20')
    if (s.c < 2) segs.push('M20 4V20')
    if (s.r > 0) segs.push('M4 4H20')
    if (s.r < 2) segs.push('M4 20H20')
    shape = segs.join('')
  } else {
    const paths = {
      n: ['M4 5L12 19L20 5', [12, 10]],
      s: ['M4 19L12 5L20 19', [12, 14]],
      w: ['M5 4L19 12L5 20', [10, 12]],
      e: ['M19 4L5 12L19 20', [14, 12]],
    } as const
    shape = paths[s.dir][0]
    dot = [...paths[s.dir][1]]
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="pigpen-glyph">
      <path d={shape} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      {s.dot && <circle cx={dot[0]} cy={dot[1]} r={1.9} fill="currentColor" />}
    </svg>
  )
})
