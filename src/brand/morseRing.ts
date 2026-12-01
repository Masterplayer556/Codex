// Bildmarke «Morse-Ring»: CODEX als Morsecode auf einem Ring, die Lücke rechts bildet das C.
// Reine Geometrie (viewBox 0 0 120 120) – genutzt vom Logo in der App und vom Icon-Skript.

const MORSE: Record<string, string> = { C: '-.-.', O: '---', D: '-..', E: '.', X: '-..-' }
const WORD = 'CODEX'

export interface MorseRing {
  /** Strichstärke des Rings */
  sw: number
  /** Dunkle Spur unter den Zeichen (nur so weit wie die Zeichen) */
  track: string
  dashes: string[]
  dots: { x: number; y: number; r: number }[]
  /** Kleines C in der Mitte */
  inner: string
  /** Cursor in der Öffnung */
  cursor: { x: number; y: number; w: number; h: number }
}

const rad = (deg: number) => (deg * Math.PI) / 180
const pt = (cx: number, cy: number, r: number, deg: number) => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))] as const
const f = (n: number) => n.toFixed(2)

/** Bogen im Uhrzeigersinn von a0 nach a1 (Grad, 0 = rechts). */
export function arc(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const [x0, y0] = pt(cx, cy, r, a0)
  const [x1, y1] = pt(cx, cy, r, a1)
  const large = (((a1 - a0) % 360) + 360) % 360 > 180 ? 1 : 0
  return `M${f(x0)} ${f(y0)} A${r} ${r} 0 ${large} 1 ${f(x1)} ${f(y1)}`
}

export function morseRing(r = 43, sw = 4.8): MorseRing {
  const cx = 60
  const cy = 60
  const dot = sw
  const dash = sw * 2.8
  const gapIn = sw * 0.8
  const gapLetter = sw * 2
  const segs: { start: number; len: number; isDot: boolean }[] = []
  let s = 0
  ;[...WORD].forEach((ch, li) => {
    const code = MORSE[ch]
    ;[...code].forEach((e, ei) => {
      const len = e === '.' ? dot : dash
      segs.push({ start: s, len, isDot: e === '.' })
      s += len + (ei < code.length - 1 ? gapIn : 0)
    })
    if (li < WORD.length - 1) s += gapLetter
  })
  const circ = 2 * Math.PI * r
  const sweep = (s / circ) * 360
  const aStart = (360 - sweep) / 2
  const aEnd = 360 - aStart
  // Wie man ein C zeichnet: oben rechts beginnen, gegen den Uhrzeigersinn
  const ang = (pos: number) => aEnd - (pos / circ) * 360

  const dashes: string[] = []
  const dots: MorseRing['dots'] = []
  for (const g of segs) {
    if (g.isDot) {
      const [x, y] = pt(cx, cy, r, ang(g.start + g.len / 2))
      dots.push({ x: Number(f(x)), y: Number(f(y)), r: sw / 2 + 0.6 })
    } else {
      // Runde Enden ragen sw/2 hinaus, darum kürzer zeichnen
      const a0 = ang(g.start + g.len - sw / 2)
      const a1 = ang(g.start + sw / 2)
      const [x0, y0] = pt(cx, cy, r, a0)
      const [x1, y1] = pt(cx, cy, r, a1)
      dashes.push(`M${f(x0)} ${f(y0)} A${r} ${r} 0 0 1 ${f(x1)} ${f(y1)}`)
    }
  }
  return {
    sw,
    track: arc(cx, cy, r, aStart, aEnd),
    dashes,
    dots,
    inner: arc(cx, cy, 16, 45, 315),
    cursor: { x: 96, y: 54, w: 7, h: 12 },
  }
}
