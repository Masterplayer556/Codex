import { Minus, Plus } from 'lucide-react'
import { useRef, useState, type PointerEvent } from 'react'
import { useT } from '../../i18n/useT'

interface Props {
  /** Zeichen des Alphabets (Reihenfolge = Ring) */
  chars: string[]
  /** Verschiebung 1 … n−1 */
  shift: number
  onChange: (shift: number) => void
  decrypt?: boolean
}

const C = 120 // Mitte (viewBox 240)

/**
 * Caesar-Walze: Aussenring (Klartext) steht, Innenring (Geheimtext) dreht sich.
 * −/+ drehen um eine Stelle (mit Umlauf), Ziehen mit dem Finger dreht frei und rastet ein.
 * Für Tastatur und Screenreader bleibt der Regler darunter die Hauptbedienung.
 */
export function Rotor({ chars, shift, onChange, decrypt }: Props) {
  const t = useT()
  const n = chars.length
  const step = 360 / n
  const wrap = (v: number) => (((v - 1) % (n - 1)) + (n - 1)) % (n - 1) + 1

  // Laufende Position, damit die Walze immer den kürzeren Weg dreht (auch beim Umlauf 25 → 1)
  const [rot, setRot] = useState({ shift, pos: shift })
  let pos = rot.pos
  if (rot.shift !== shift) {
    let d = (((shift - rot.shift) % n) + n) % n
    if (d > n / 2) d -= n
    pos = rot.pos + d
    setRot({ shift, pos })
  }

  const drag = useRef<{ id: number; last: number; acc: number; start: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const angleOf = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI
  }

  const from = decrypt ? chars[shift % n] : chars[0]
  const to = decrypt ? chars[0] : chars[shift % n]
  const font = Math.min(15, (15 * 26) / n)

  const ring = (r: number, size: number, cls: string) =>
    chars.map((ch, i) => {
      const a = ((i * step - 90) * Math.PI) / 180
      const x = C + r * Math.cos(a)
      const y = C + r * Math.sin(a)
      return (
        <text key={ch} x={x.toFixed(1)} y={y.toFixed(1)} transform={`rotate(${(i * step).toFixed(2)} ${x.toFixed(1)} ${y.toFixed(1)})`} className={i === 0 ? `${cls} ${cls}--zero` : cls} fontSize={size} textAnchor="middle" dominantBaseline="central">
          {ch}
        </text>
      )
    })

  return (
    <div className="rotor-wrap">
      <div className="rotor-row">
        <button type="button" className="keycap-btn keycap-btn--lg" aria-label={t('caesar.prev')} onClick={() => onChange(wrap(shift - 1))}>
          <Minus size={22} strokeWidth={2.4} aria-hidden="true" />
        </button>
        <svg
          className={`rotor${dragging ? ' rotor--dragging' : ''}`}
          viewBox="0 0 240 240"
          role="img"
          aria-label={t('caesar.rotor', { from, to })}
          onPointerDown={(e) => {
            const a = angleOf(e)
            drag.current = { id: e.pointerId, last: a, acc: 0, start: shift }
            e.currentTarget.setPointerCapture?.(e.pointerId)
            setDragging(true)
          }}
          onPointerMove={(e) => {
            const d = drag.current
            if (!d || d.id !== e.pointerId) return
            const a = angleOf(e)
            let delta = a - d.last
            if (delta > 180) delta -= 360
            if (delta < -180) delta += 360
            d.last = a
            d.acc += delta
            // Im Uhrzeigersinn drehen holt frühere Buchstaben nach oben → Verschiebung sinkt
            const next = wrap(d.start - Math.round(d.acc / step))
            if (next !== shift) onChange(next)
          }}
          onPointerUp={() => {
            drag.current = null
            setDragging(false)
          }}
          onPointerCancel={() => {
            drag.current = null
            setDragging(false)
          }}
        >
          <title>{t('caesar.turn')}</title>
          <circle className="rotor__plate" cx={C} cy={C} r={118} />
          {chars.map((ch, i) => {
            const a = ((i * step - 90 + step / 2) * Math.PI) / 180
            return <line key={ch} className="rotor__tick" x1={C + 112 * Math.cos(a)} y1={C + 112 * Math.sin(a)} x2={C + 117 * Math.cos(a)} y2={C + 117 * Math.sin(a)} />
          })}
          <circle className="rotor__outer" cx={C} cy={C} r={92} />
          {ring(104, font, 'rotor__plain')}
          <g className="rotor__inner" style={{ transform: `rotate(${(-pos * step).toFixed(3)}deg)`, transformOrigin: `${C}px ${C}px` }}>
            <circle className="rotor__disc" cx={C} cy={C} r={89} />
            <circle className="rotor__groove" cx={C} cy={C} r={58} />
            {ring(76, font * 0.9, 'rotor__cipher')}
          </g>
          <rect className="rotor__window" x={C - 13} y={4} width={26} height={60} rx={13} />
          <circle className="rotor__hub" cx={C} cy={C} r={25} />
          <text className="rotor__num" x={C} y={C + 1} textAnchor="middle" dominantBaseline="central">
            {String(shift).padStart(2, '0')}
          </text>
        </svg>
        <button type="button" className="keycap-btn keycap-btn--lg" aria-label={t('caesar.next')} onClick={() => onChange(wrap(shift + 1))}>
          <Plus size={22} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>
      <p className="rotor-map mono" aria-hidden="true">
        <span>{from}</span>
        <span className="rotor-map__arrow">→</span>
        <span>{to}</span>
      </p>
    </div>
  )
}
