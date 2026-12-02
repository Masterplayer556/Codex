import { ExternalLink } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { fillFormula, parseVars } from '../../converters/coordFormula'
import { COORD_FORMATS, distanceBearing, formatCoord, intersection, parseCoord, project, type CoordFormat } from '../../converters/coords'
import { CopyValue } from '../../components/CopyValue'
import { Segmented } from '../../components/Segmented'
import { CopyRows } from '../../components/tool/CopyRows'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import type { MessageKey } from '../../i18n/de'
import { useT } from '../../i18n/useT'
import { useSettings } from '../../settings/useSettings'

const LABEL: Record<CoordFormat, MessageKey> = {
  dd: 'coord.dd',
  dmm: 'coord.dmm',
  dms: 'coord.dms',
  lv95: 'coord.lv95',
  lv03: 'coord.lv03',
  utm: 'coord.utm',
}

export default function CoordsPage() {
  const t = useT()
  const q = useToolQuery()
  const { settings } = useSettings()
  const lang = settings.lang === 'en' ? 'en' : 'de'
  const [input, setInput] = useState(q.get('input') ?? '')
  const [format, setFormat] = useState<CoordFormat>((COORD_FORMATS as string[]).includes(q.get('format') ?? '') ? (q.get('format') as CoordFormat) : 'dmm')
  const [target, setTarget] = useState('')
  const [dist, setDist] = useState('')
  const [bearing, setBearing] = useState('')
  const [formula, setFormula] = useState(q.get('formula') ?? '')
  const [vars, setVars] = useState(q.get('vars') ?? '')
  const [cb1, setCb1] = useState('')
  const [cbPoint, setCbPoint] = useState('')
  const [cb2, setCb2] = useState('')
  const text = useDeferredValue(input)
  const parsed = useMemo(() => parseCoord(text), [text])
  const output = parsed ? (formatCoord(parsed.pos, format, lang) ?? '') : ''
  const other = useMemo(() => parseCoord(target), [target])
  const db = parsed && other ? distanceBearing(parsed.pos, other.pos) : null
  const m = Number(dist.replace(',', '.'))
  const b = Number(bearing.replace(',', '.'))
  const projOk = dist.trim() !== '' && bearing.trim() !== '' && Number.isFinite(m) && m >= 0 && Number.isFinite(b)
  const projBad = (dist.trim() !== '' && (!Number.isFinite(m) || m < 0)) || (bearing.trim() !== '' && !Number.isFinite(b))
  const projected = parsed && projOk ? project(parsed.pos, m, b) : null
  const projText = projected ? (formatCoord(projected, format, lang) ?? formatCoord(projected, 'dd') ?? '') : ''
  const distText = db ? `${db.km < 1 ? `${Math.round(db.km * 1000)} m` : `${db.km.toFixed(db.km < 10 ? 2 : 1)} km`} · ${Math.round(db.bearing)}°` : ''

  const filled = useMemo(() => (formula.trim() ? fillFormula(formula, parseVars(vars)) : null), [formula, vars])
  const filledOk = filled && !filled.missing.length && !filled.error ? parseCoord(filled.text) : null
  const cbOther = useMemo(() => parseCoord(cbPoint), [cbPoint])
  const n1 = Number(cb1.replace(',', '.'))
  const n2 = Number(cb2.replace(',', '.'))
  const cbReady = parsed && cbOther && cb1.trim() !== '' && cb2.trim() !== '' && Number.isFinite(n1) && Number.isFinite(n2)
  const cross = cbReady ? intersection(parsed.pos, n1, cbOther.pos, n2) : null
  const crossText = cross ? (formatCoord(cross, format, lang) ?? formatCoord(cross, 'dd') ?? '') : ''

  useHistoryRecorder({ tool: 'coords', mode: format, input: text, output, params: { input: text, format } })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.convert')} title={t('tool.coords')} />
      <TextInputCard label={t('io.input')} value={input} onChange={setInput} example="N 47° 22.691 E 008° 32.412" single />
      <p className="hint">{t('coord.hint')}</p>
      <details className="card details" open={!!formula}>
        <summary>{t('coord.formula')}</summary>
        <div className="stack">
          <TextInputCard label={t('coord.formula.template')} value={formula} onChange={setFormula} example="N 47° 2A.(B*2)C E 008° 3(A+1).DEF" single />
          <TextInputCard label={t('coord.formula.vars')} value={vars} onChange={setVars} example="A=3 B=4 C=1" single />
          <p className="hint">{t('coord.formula.hint')}</p>
          {filled && filled.missing.length > 0 && <p className="hint">{t('coord.formula.missing', { x: filled.missing.join(', ') })}</p>}
          {filled?.error && (
            <p className="hint hint--error" role="alert">
              {t('coord.formula.error')}
            </p>
          )}
          {filled && (
            <div className="display coord-out">
              <CopyValue label={t('coord.formula.result')} value={filled.text} note={filledOk || filled.missing.length || filled.error ? undefined : t('coord.formula.invalid')} />
            </div>
          )}
          {filledOk && (
            <button type="button" className="btn btn--secondary" onClick={() => setInput(filled!.text)}>
              {t('coord.formula.use')}
            </button>
          )}
        </div>
      </details>
      {text.trim() && !parsed && (
        <p className="hint hint--error" role="alert">
          {t('err.coord')}
        </p>
      )}
      {parsed && <p className="hint">{t('coord.detected', { f: t(LABEL[parsed.from]) })}</p>}
      <Segmented label={t('coord.format')} value={format} onChange={setFormat} options={COORD_FORMATS.map((f) => ({ value: f, label: t(`${LABEL[f]}.short` as MessageKey) }))} />
      <OutputCard text={output} workbench={{ input: text, op: 'coords-convert', params: { format } }} />
      {parsed && !output && <p className="notice">{t('coord.outside')}</p>}
      {parsed && (
        <>
          <CopyRows
            title={t('coord.all')}
            rows={COORD_FORMATS.flatMap((f) => {
              const v = formatCoord(parsed.pos, f, lang)
              return v ? [{ label: t(`${LABEL[f]}.short` as MessageKey), value: v }] : []
            })}
          />
          <a
            className="btn btn--secondary"
            href={`https://www.openstreetmap.org/?mlat=${parsed.pos.lat.toFixed(6)}&mlon=${parsed.pos.lon.toFixed(6)}#map=16/${parsed.pos.lat.toFixed(6)}/${parsed.pos.lon.toFixed(6)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={18} aria-hidden="true" />
            {t('coord.map')}
          </a>
          <section className="card stack" aria-labelledby="coord-project">
            <h2 id="coord-project" className="label">
              {t('coord.project')}
            </h2>
            <div className="morse-sym__grid">
              <label className="field">
                <span className="label">{t('coord.meters')}</span>
                <input className="text-input mono" inputMode="decimal" value={dist} onChange={(e) => setDist(e.target.value)} placeholder={t('common.eg', { x: '250' })} />
              </label>
              <label className="field">
                <span className="label">{t('coord.bearing')}</span>
                <input className="text-input mono" inputMode="decimal" value={bearing} onChange={(e) => setBearing(e.target.value)} placeholder={t('common.eg', { x: '90' })} />
              </label>
            </div>
            {projBad && (
              <p className="hint hint--error" role="alert">
                {t('coord.projErr')}
              </p>
            )}
            {projText && (
              <div className="display coord-out">
                <CopyValue label={t('coord.projected')} value={projText} />
              </div>
            )}
          </section>
          <section className="card stack" aria-labelledby="coord-cross">
            <h2 id="coord-cross" className="label">
              {t('coord.cross')}
            </h2>
            <p className="hint">{t('coord.cross.hint')}</p>
            <label className="field">
              <span className="label">{t('coord.cross.b1')}</span>
              <input className="text-input mono" inputMode="decimal" value={cb1} onChange={(e) => setCb1(e.target.value)} placeholder={t('common.eg', { x: '45' })} />
            </label>
            <TextInputCard label={t('coord.cross.p2')} value={cbPoint} onChange={setCbPoint} example="47.3800, 8.5500" single />
            <label className="field">
              <span className="label">{t('coord.cross.b2')}</span>
              <input className="text-input mono" inputMode="decimal" value={cb2} onChange={(e) => setCb2(e.target.value)} placeholder={t('common.eg', { x: '300' })} />
            </label>
            {cbPoint.trim() && !cbOther && (
              <p className="hint hint--error" role="alert">
                {t('err.coord')}
              </p>
            )}
            {cbReady && !cross && <p className="notice">{t('coord.cross.none')}</p>}
            {crossText && (
              <div className="display coord-out">
                <CopyValue label={t('coord.cross.result')} value={crossText} />
              </div>
            )}
          </section>
          <section className="card stack" aria-labelledby="coord-dist">
            <h2 id="coord-dist" className="label">
              {t('coord.distance')}
            </h2>
            <TextInputCard label={t('coord.target')} value={target} onChange={setTarget} example="46.948825, 7.439122" single />
            {target.trim() && !other && (
              <p className="hint hint--error" role="alert">
                {t('err.coord')}
              </p>
            )}
            {db && (
              <div className="display coord-out">
                <CopyValue label={t('coord.distBearing')} value={distText} />
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
