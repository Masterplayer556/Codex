import { armVector, type Arms } from '../../converters/semaphore'

/** Figur mit zwei Flaggen (Sicht des Betrachters). Rot-gelbe Flaggen wie auf See. */
export function SemaphoreFigure({ arms, size = 64 }: { arms: Arms; size?: number }) {
  const sy = 40
  const L = 28
  // Arm nach links (Sicht des Betrachters) an der linken Schulter, nach rechts an der rechten; senkrechte Arme
  // nehmen die Schulter, die der andere Arm frei lässt
  const side = (d: number) => (d >= 1 && d <= 3 ? -1 : d >= 5 && d <= 7 ? 1 : 0)
  const shoulders = arms.map((d, i) => {
    const s = side(d) || -side(arms[1 - i]) || (i === 0 ? -1 : 1)
    return 50 + s * 7
  })
  if (shoulders[0] === shoulders[1] && side(arms[0]) === 0) shoulders[0] = 100 - shoulders[1]
  if (shoulders[0] === shoulders[1] && side(arms[1]) === 0) shoulders[1] = 100 - shoulders[0]
  return (
    <svg className="sema" viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <circle cx={50} cy={24} r={8} className="sema__body" />
      <line x1={50} y1={33} x2={50} y2={66} className="sema__body" />
      <line x1={43} y1={sy} x2={57} y2={sy} className="sema__body" />
      <line x1={50} y1={66} x2={41} y2={92} className="sema__body" />
      <line x1={50} y1={66} x2={59} y2={92} className="sema__body" />
      {arms.map((dir, i) => {
        const sx = shoulders[i]
        const [vx, vy] = armVector(dir)
        const hx = sx + vx * L
        const hy = sy + vy * L
        // Flagge nach aussen (weg von der Körpermitte), bei senkrechten Armen nach rechts bzw. links
        let px = -vy
        let py = vx
        if (Math.abs(vx) > 0.1 ? Math.sign(px) !== Math.sign(vx) && Math.abs(px) > 0.1 : (i === 0 ? px < 0 : px > 0)) {
          px = -px
          py = -py
        }
        const f = 13
        const a = `${hx},${hy}`
        const b = `${hx + vx * f},${hy + vy * f}`
        const c = `${hx + vx * f + px * f},${hy + vy * f + py * f}`
        const d = `${hx + px * f},${hy + py * f}`
        return (
          <g key={i}>
            <line x1={sx} y1={sy} x2={hx + vx * f} y2={hy + vy * f} className="sema__arm" />
            <polygon points={`${a} ${b} ${c}`} className="sema__red" />
            <polygon points={`${a} ${c} ${d}`} className="sema__yellow" />
          </g>
        )
      })}
    </svg>
  )
}
