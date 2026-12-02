import { ExternalLink } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { COORD_FORMATS, distanceBearing, formatCoord, parseCoord, project, type CoordFormat } from '../../converters/coords'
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

  useHistoryRecorder({ tool: 'coords', mode: format, input: text, output, params: { input: text, format } })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.convert')} title={t('tool.coords')} />
      <TextInputCard label={t('io.input')} value={input} onChange={setInput} example="N 47° 22.691 E 008° 32.412" single />
      <p className="hint">{t('coord.hint')}</p>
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
