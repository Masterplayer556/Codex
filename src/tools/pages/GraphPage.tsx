import { Home, Minus, Plus, X } from 'lucide-react'
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { compileFunction, findFeatures, niceStep, samplePaths, tickLabel, ticks, valueTable, zoomAt, type Feature, type View } from '../../calc/graph'
import { CalcModeSelect } from '../../components/calc/CalcModeSelect'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import { useT } from '../../i18n/useT'

/** Linienfarben aus den Bereichsfarben (passen zu Hell und Dunkel) */
const COLORS = ['--c-calc', '--c-convert', '--c-decoder', '--c-workbench', '--c-history', '--brass']
const START: View = { cx: 0, cy: 0, scale: 0 } // scale 0 = an Breite anpassen (x von −10 bis 10)

function ValueTable({ fns, start, step, fmt }: { fns: (ReturnType<typeof compileFunction> | null)[]; start: string; step: string; fmt: (n: number) => string }) {
  const s = Number(start.replace(',', '.').replace('−', '-'))
  const d = Number(step.replace(',', '.').replace('−', '-'))
  if (!Number.isFinite(s) || !Number.isFinite(d) || d === 0) return null
  const rows = valueTable(fns, s, d)
  const used = fns.map((f, i) => (f ? i : -1)).filter((i) => i >= 0)
  return (
    <div className="display graph-table">
      <table>
        <thead>
          <tr>
            <th scope="col">x</th>
            {used.map((i) => (
              <th key={i} scope="col">
                f{i + 1}(x)
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.x}>
              <th scope="row">{fmt(r.x)}</th>
              {used.map((i) => {
                const y = r.ys[i]
                return <td key={i}>{y === null || !Number.isFinite(y) ? '–' : fmt(y)}</td>
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function css(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

export default function GraphPage() {
  const t = useT()
  const q = useToolQuery()
  const [fns, setFns] = useState<string[]>(() => {
    const raw = q.getAll('f').filter(Boolean)
    return raw.length ? raw.slice(0, 6) : ['sin(x)', 'x^2/4']
  })
  const deferred = useDeferredValue(fns)
  const compiled = useMemo(() => deferred.map((f) => (f.trim() ? compileFunction(f) : null)), [deferred])
  const canvas = useRef<HTMLCanvasElement>(null)
  const view = useRef<View>(START)
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null)
  const [showPoints, setShowPoints] = useState(true)
  // Sichtbarer x-Bereich (für die Liste der besonderen Punkte; wird nach Gesten aktualisiert)
  const [range, setRange] = useState<[number, number]>([-10, 10])
  // Erst nach dem ersten Bild rechnen (schneller Start), danach bei jeder Bereichsänderung
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 400)
    return () => clearTimeout(id)
  }, [])
  const features = useMemo(() => (ready ? findFeatures(compiled, range[0], range[1]) : []), [ready, compiled, range])
  const [tableStart, setTableStart] = useState('-5')
  const [tableStep, setTableStep] = useState('1')

  useHistoryRecorder({
    tool: 'graph',
    mode: 'graph',
    input: deferred.filter(Boolean).join('; '),
    output: deferred.filter(Boolean).length ? `${deferred.filter(Boolean).length} f(x)` : '',
    params: { f: deferred.filter(Boolean).join('|') },
  })

  const draw = useCallback(() => {
    const c = canvas.current
    if (!c) return
    const dpr = window.devicePixelRatio || 1
    const w = c.clientWidth
    const h = c.clientHeight
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr)
      c.height = Math.round(h * dpr)
    }
    if (view.current.scale === 0) view.current = { cx: 0, cy: 0, scale: w / 20 }
    const v = view.current
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    const x0 = v.cx - w / 2 / v.scale
    const x1 = v.cx + w / 2 / v.scale
    const y0 = v.cy - h / 2 / v.scale
    const y1 = v.cy + h / 2 / v.scale
    const step = niceStep(Math.max(x1 - x0, y1 - y0), 8)
    const toPx = (x: number) => w / 2 + (x - v.cx) * v.scale
    const toPy = (y: number) => h / 2 - (y - v.cy) * v.scale

    // Gitter
    ctx.lineWidth = 1
    ctx.strokeStyle = css('--border')
    ctx.beginPath()
    for (const x of ticks(x0, x1, step)) {
      ctx.moveTo(Math.round(toPx(x)) + 0.5, 0)
      ctx.lineTo(Math.round(toPx(x)) + 0.5, h)
    }
    for (const y of ticks(y0, y1, step)) {
      ctx.moveTo(0, Math.round(toPy(y)) + 0.5)
      ctx.lineTo(w, Math.round(toPy(y)) + 0.5)
    }
    ctx.stroke()

    // Achsen (am Rand festhalten, wenn ausserhalb)
    const ax = Math.min(w - 1, Math.max(0, toPx(0)))
    const ay = Math.min(h - 1, Math.max(0, toPy(0)))
    ctx.strokeStyle = css('--text-muted')
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(0, ay)
    ctx.lineTo(w, ay)
    ctx.moveTo(ax, 0)
    ctx.lineTo(ax, h)
    ctx.stroke()

    // Beschriftung
    ctx.fillStyle = css('--text-muted')
    ctx.font = '12px Inter, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    for (const x of ticks(x0, x1, step)) {
      if (x === 0) continue
      const px = toPx(x)
      ctx.fillText(tickLabel(x, step), px, Math.min(h - 16, ay + 4))
    }
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    for (const y of ticks(y0, y1, step)) {
      if (y === 0) continue
      ctx.fillText(tickLabel(y, step), Math.max(30, ax - 4), toPy(y))
    }

    // Funktionen
    ctx.lineWidth = 2.2
    ctx.lineJoin = 'round'
    compiled.forEach((f, i) => {
      if (!f) return
      ctx.strokeStyle = css(COLORS[i % COLORS.length])
      ctx.beginPath()
      for (const path of samplePaths(f, v, w, h, 1)) {
        ctx.moveTo(path[0][0], path[0][1])
        for (let k = 1; k < path.length; k++) ctx.lineTo(path[k][0], path[k][1])
      }
      ctx.stroke()
    })

    // Besondere Punkte: Nullstellen ○, Hoch-/Tiefpunkte ▲▼, Schnittpunkte ◇
    if (showPoints) {
      for (const p of features) {
        const px = toPx(p.x)
        const py = toPy(p.y)
        if (py < -10 || py > h + 10) continue
        const color = p.kind === 'cross' ? css('--text') : css(COLORS[p.fn % COLORS.length])
        ctx.lineWidth = 2
        ctx.strokeStyle = color
        ctx.fillStyle = css('--surface')
        ctx.beginPath()
        if (p.kind === 'root') ctx.arc(px, py, 5, 0, Math.PI * 2)
        else if (p.kind === 'max') {
          ctx.moveTo(px, py - 6)
          ctx.lineTo(px + 6, py + 4)
          ctx.lineTo(px - 6, py + 4)
          ctx.closePath()
        } else if (p.kind === 'min') {
          ctx.moveTo(px, py + 6)
          ctx.lineTo(px + 6, py - 4)
          ctx.lineTo(px - 6, py - 4)
          ctx.closePath()
        } else {
          ctx.moveTo(px, py - 6)
          ctx.lineTo(px + 6, py)
          ctx.lineTo(px, py + 6)
          ctx.lineTo(px - 6, py)
          ctx.closePath()
        }
        ctx.fill()
        ctx.stroke()
      }
    }

    // Angetippter Punkt
    if (point) {
      ctx.fillStyle = css('--text')
      ctx.beginPath()
      ctx.arc(toPx(point.x), toPy(point.y), 4, 0, Math.PI * 2)
      ctx.fill()
    }
  }, [compiled, point, showPoints, features])

  const raf = useRef(0)
  const schedule = useCallback(() => {
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(draw)
  }, [draw])

  useEffect(() => {
    schedule()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null
    if (canvas.current) ro?.observe(canvas.current)
    window.addEventListener('resize', schedule)
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
    mq?.addEventListener('change', schedule)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', schedule)
      mq?.removeEventListener('change', schedule)
      cancelAnimationFrame(raf.current)
    }
  }, [schedule])

  // Gesten: ein Finger verschieben, zwei Finger zoomen, kurzes Antippen zeigt den Punkt
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<{ moved: boolean; startX: number; startY: number }>({ moved: false, startX: 0, startY: 0 })

  const local = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = local(e)
    pointers.current.set(e.pointerId, p)
    if (pointers.current.size === 1) gesture.current = { moved: false, startX: p.x, startY: p.y }
  }

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const prev = pointers.current.get(e.pointerId)
    if (!prev) return
    const p = local(e)
    const c = e.currentTarget
    const w = c.clientWidth
    const h = c.clientHeight
    if (pointers.current.size === 1) {
      const v = view.current
      view.current = { ...v, cx: v.cx - (p.x - prev.x) / v.scale, cy: v.cy + (p.y - prev.y) / v.scale }
      if (Math.hypot(p.x - gesture.current.startX, p.y - gesture.current.startY) > 6) gesture.current.moved = true
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.entries()].map(([id, pt]) => (id === e.pointerId ? p : pt))
      const [pa, pb] = [...pointers.current.values()]
      const before = Math.hypot(pa.x - pb.x, pa.y - pb.y)
      const after = Math.hypot(a.x - b.x, a.y - b.y)
      if (before > 0) {
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
        const prevMid = { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 }
        let v = zoomAt(view.current, after / before, mid.x, mid.y, w, h)
        v = { ...v, cx: v.cx - (mid.x - prevMid.x) / v.scale, cy: v.cy + (mid.y - prevMid.y) / v.scale }
        view.current = v
      }
      gesture.current.moved = true
    }
    pointers.current.set(e.pointerId, p)
    schedule()
  }

  const syncRange = () => {
    const c = canvas.current
    const v = view.current
    if (!c || !v.scale) return
    const half = c.clientWidth / 2 / v.scale
    setRange([v.cx - half, v.cx + half])
  }

  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = local(e)
    pointers.current.delete(e.pointerId)
    if (pointers.current.size === 0 && gesture.current.moved) syncRange()
    if (pointers.current.size === 0 && !gesture.current.moved) {
      // Antippen: nächste Kurve an dieser x-Position
      const c = e.currentTarget
      const v = view.current
      const x = v.cx + (p.x - c.clientWidth / 2) / v.scale
      const yTap = v.cy - (p.y - c.clientHeight / 2) / v.scale
      let best: { x: number; y: number } | null = null
      for (const f of compiled) {
        const y = f?.(x)
        if (y === undefined || !Number.isFinite(y)) continue
        if (!best || Math.abs(y - yTap) < Math.abs(best.y - yTap)) best = { x, y }
      }
      setPoint(best)
    }
  }

  const zoom = (factor: number) => {
    const c = canvas.current
    if (!c) return
    view.current = zoomAt(view.current, factor, c.clientWidth / 2, c.clientHeight / 2, c.clientWidth, c.clientHeight)
    schedule()
    syncRange()
  }

  const fmt = (n: number) => String(Number(n.toPrecision(6))).replace('-', '−')

  return (
    <div className="page calc">
      <CalcModeSelect value="graph" />
      <div className="graph-wrap">
        <canvas
          ref={canvas}
          className="graph-canvas"
          role="img"
          aria-label={`${t('graph.canvas')}: ${fns.filter(Boolean).join(', ')}`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onWheel={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            view.current = zoomAt(view.current, Math.exp(-e.deltaY / 400), e.clientX - r.left, e.clientY - r.top, r.width, r.height)
            schedule()
            syncRange()
          }}
        />
        <div className="graph-tools">
          <button type="button" className="icon-btn icon-btn--round" aria-label={t('graph.zoomIn')} onClick={() => zoom(1.5)}>
            <Plus size={18} aria-hidden="true" />
          </button>
          <button type="button" className="icon-btn icon-btn--round" aria-label={t('graph.zoomOut')} onClick={() => zoom(1 / 1.5)}>
            <Minus size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--round"
            aria-label={t('graph.reset')}
            onClick={() => {
              view.current = START
              setPoint(null)
              setRange([-10, 10])
              schedule()
            }}
          >
            <Home size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      <p className="hint" aria-live="polite">
        {point ? t('graph.point', { x: fmt(point.x), y: fmt(point.y) }) : t('graph.hint')}
      </p>

      <section className="stack" aria-labelledby="graph-fns">
        <h2 id="graph-fns" className="label">
          {t('graph.functions')}
        </h2>
        {fns.map((f, i) => (
          <div key={i} className="graph-fn">
            <span className="graph-fn__dot" style={{ background: `var(${COLORS[i % COLORS.length]})` }} aria-hidden="true" />
            <label htmlFor={`fn-${i}`} className="graph-fn__label mono">
              f{i + 1}(x) =
            </label>
            <input
              id={`fn-${i}`}
              className="text-input mono"
              value={f}
              aria-label={t('graph.fn', { n: i + 1 })}
              aria-invalid={!!f.trim() && !compiled[i]}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => setFns((xs) => xs.map((x, j) => (j === i ? e.target.value : x)))}
            />
            <button
              type="button"
              className="icon-btn"
              aria-label={`${t('graph.remove')} ${i + 1}`}
              onClick={() => setFns((xs) => xs.filter((_, j) => j !== i))}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        ))}
        {fns.some((f, i) => f.trim() && deferred[i] === f && !compiled[i]) && <p className="hint hint--error">{t('graph.invalid')}</p>}
        {fns.length < 6 && (
          <button type="button" className="btn btn--secondary" onClick={() => setFns((xs) => [...xs, ''])}>
            {t('graph.add')}
          </button>
        )}
      </section>

      <section className="stack" aria-labelledby="graph-points">
        <div className="section-head">
          <h2 id="graph-points" className="label">
            {t('graph.points')}
          </h2>
        </div>
        <label className="check-row">
          <input type="checkbox" checked={showPoints} onChange={(e) => setShowPoints(e.target.checked)} />
          {t('graph.showPoints')}
        </label>
        {features.length === 0 ? (
          <p className="empty">{t('graph.noPoints')}</p>
        ) : (
          <ul className="graph-points">
            {features.slice(0, 14).map((p: Feature, i) => (
              <li key={i}>
                <button type="button" className="graph-point" onClick={() => setPoint({ x: p.x, y: p.y })}>
                  <span className={`graph-point__mark graph-point__mark--${p.kind}`} style={{ color: p.kind === 'cross' ? undefined : `var(${COLORS[p.fn % COLORS.length]})` }} aria-hidden="true" />
                  <span className="graph-point__kind">
                    {t(`graph.${p.kind}`)} {p.kind === 'cross' ? `f${p.fn + 1} ∩ f${(p.other ?? 0) + 1}` : `f${p.fn + 1}`}
                  </span>{' '}
                  <span className="graph-point__xy mono">
                    ({fmt(p.x)} | {fmt(p.y)})
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {features.length > 14 && <p className="hint">{t('graph.morePoints', { n: features.length - 14 })}</p>}
        <p className="hint">{t('graph.pointsHint')}</p>
      </section>

      <section className="stack" aria-labelledby="graph-table">
        <h2 id="graph-table" className="label">
          {t('graph.table')}
        </h2>
        <div className="graph-table__opts">
          <label className="field">
            <span className="label">{t('graph.tableStart')}</span>
            <input className="text-input mono" inputMode="decimal" value={tableStart} onChange={(e) => setTableStart(e.target.value)} />
          </label>
          <label className="field">
            <span className="label">{t('graph.tableStep')}</span>
            <input className="text-input mono" inputMode="decimal" value={tableStep} onChange={(e) => setTableStep(e.target.value)} />
          </label>
        </div>
        <ValueTable fns={compiled} start={tableStart} step={tableStep} fmt={fmt} />
      </section>
    </div>
  )
}
