import { morseRing } from '../brand/morseRing'

const RING = morseRing()

/** Bildmarke: «CODEX» in Morse rund um einen Ring, innen ein leuchtendes C. Farben per CSS. */
export function Logo({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <svg className={`logo ${className}`} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <path className="logo__track" d={RING.track} fill="none" strokeWidth={RING.sw} strokeLinecap="round" />
      {RING.dashes.map((d) => (
        <path key={d} className="logo__ring" d={d} fill="none" strokeWidth={RING.sw} strokeLinecap="round" />
      ))}
      {RING.dots.map((c) => (
        <circle key={`${c.x},${c.y}`} className="logo__dot" cx={c.x} cy={c.y} r={c.r} />
      ))}
      <circle className="logo__halo" cx={60} cy={60} r={22} />
      <path className="logo__c" d={RING.inner} fill="none" strokeWidth={8} strokeLinecap="round" />
      <rect className="logo__cursor" x={RING.cursor.x} y={RING.cursor.y} width={RING.cursor.w} height={RING.cursor.h} rx={1} />
    </svg>
  )
}
