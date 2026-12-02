import { useRef, useState } from 'react'
import type { Pt } from '../../ciphers/pigpenDeskew'
import { useT } from '../../i18n/useT'

interface Props {
  url: string
  width: number
  height: number
  onApply: (quad: Pt[]) => void
  onCancel: () => void
}

/** Vier Ecken des Blatts auf dem Foto setzen (ziehen), dann entzerren. */
export function CornerEditor({ url, width, height, onApply, onCancel }: Props) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const inset = 0.08
  const [quad, setQuad] = useState<Pt[]>([
    [width * inset, height * inset],
    [width * (1 - inset), height * inset],
    [width * (1 - inset), height * (1 - inset)],
    [width * inset, height * (1 - inset)],
  ])
  const [drag, setDrag] = useState<number | null>(null)

  const move = (e: React.PointerEvent) => {
    if (drag === null || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    const x = Math.min(width, Math.max(0, ((e.clientX - r.left) / r.width) * width))
    const y = Math.min(height, Math.max(0, ((e.clientY - r.top) / r.height) * height))
    setQuad((q) => q.map((p, i) => (i === drag ? [x, y] : p)) as Pt[])
  }
  const names = [t('pigpen.corner.tl'), t('pigpen.corner.tr'), t('pigpen.corner.br'), t('pigpen.corner.bl')]
  const nudge = (i: number, dx: number, dy: number) =>
    setQuad((q) => q.map((p, k) => (k === i ? [Math.min(width, Math.max(0, p[0] + dx)), Math.min(height, Math.max(0, p[1] + dy))] : p)) as Pt[])

  return (
    <div className="stack">
      <p className="hint">{t('pigpen.cornersHint')}</p>
      <div
        ref={ref}
        className="pp-corners"
        style={{ aspectRatio: `${width} / ${height}` }}
        onPointerMove={move}
        onPointerUp={() => setDrag(null)}
        onPointerCancel={() => setDrag(null)}
      >
        <img src={url} alt={t('pigpen.photoPreview')} draggable={false} />
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
          <polygon points={quad.map((p) => p.join(',')).join(' ')} />
        </svg>
        {quad.map(([x, y], i) => (
          <button
            key={i}
            type="button"
            className="pp-corners__handle"
            style={{ left: `${(x / width) * 100}%`, top: `${(y / height) * 100}%` }}
            aria-label={names[i]}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              setDrag(i)
            }}
            onPointerMove={move}
            onPointerUp={() => setDrag(null)}
            onKeyDown={(e) => {
              const s = Math.max(width, height) / 100
              if (e.key === 'ArrowLeft') nudge(i, -s, 0)
              else if (e.key === 'ArrowRight') nudge(i, s, 0)
              else if (e.key === 'ArrowUp') nudge(i, 0, -s)
              else if (e.key === 'ArrowDown') nudge(i, 0, s)
              else return
              e.preventDefault()
            }}
          />
        ))}
      </div>
      <div className="btn-row">
        <button type="button" className="btn btn--primary" onClick={() => onApply(quad)}>
          {t('pigpen.cornersApply')}
        </button>
        <button type="button" className="btn btn--secondary" onClick={onCancel}>
          {t('pigpen.cornersCancel')}
        </button>
      </div>
    </div>
  )
}
