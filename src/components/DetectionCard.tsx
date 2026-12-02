import { useState } from 'react'
import type { DetectResult } from '../detect/detect'
import type { MessageKey } from '../i18n/de'
import { candidateTitle } from '../detect/describe'
import { useT } from '../i18n/useT'
import { formatPercent } from '../lib/format'
import { useCopy } from '../lib/useCopy'
import { href } from '../lib/router'
import { TOOLS } from '../tools/registry'
import { SegmentMeter } from './SegmentMeter'
import { calibrationWeight } from '../detect/calibration'
import { candidateToWorkbench } from '../detect/toWorkbench'
import { openInWorkbench } from '../workbench/useWorkbenchLink'
import { fingerprint } from '../detect/fingerprint'

const levelKey = (p: number): MessageKey => (p >= 0.9 ? 'detect.level.high' : p >= 0.6 ? 'detect.level.mid' : 'detect.level.low')

/** Ergebnis-Karte der Erkennung: bester Treffer, Knopf zum Tool, andere Möglichkeiten. */
export function DetectionCard({ result }: { result: DetectResult }) {
  const t = useT()
  const [index, setIndex] = useState(0)
  const [copyState, copy] = useCopy()
  const c = result.candidates[Math.min(index, result.candidates.length - 1)]
  const toolId = c.target?.path.split('/').pop() ?? ''
  const tool = TOOLS.find((x) => x.id === toolId)
  const wb = candidateToWorkbench(c)
  const fp = fingerprint(result.input)
  const others = result.candidates.filter((x) => x !== c && x.probability >= 0.001).slice(0, 4)

  return (
    <article className="card plate detect-card" aria-label={t('detect.title')}>
      <div className="display detect-card__display" data-area={tool?.area}>
        <div className="detect-card__top">
          <span className="dtag">
            {t('detect.hit')} {String(index + 1).padStart(2, '0')} · {t(levelKey(c.probability))}
          </span>
          <span className="detect-card__pct">{formatPercent(c.probability)}</span>
        </div>
        <p className="detect-card__method dtag">
          {candidateTitle(c, t)}
          {c.lang && c.method !== 'number' && <span> · {t(c.lang === 'de' ? 'crack.lang.de' : 'crack.lang.en')}</span>}
        </p>
        <p className="detect-card__output mono glow">{c.output}</p>
        <SegmentMeter value={c.probability} />
      </div>
      {tool && c.target ? (
        <a className="btn btn--primary detect-card__go" href={href(c.target.path, c.target.params)}>
          {t(tool.area === 'decoder' ? 'detect.openDecoder' : 'detect.openConverter', { tool: t(tool.name) })}
        </a>
      ) : (
        <>
          <button type="button" className="btn btn--secondary detect-card__go" onClick={() => copy(c.output)}>
            {copyState === 'copied' ? t('io.copied') : t('io.copy')}
          </button>
        </>
      )}
      {wb && (
        <button type="button" className="btn btn--secondary detect-card__go" onClick={() => openInWorkbench(result.input, wb.op, wb.params)}>
          {t('detect.toWorkbench')}
        </button>
      )}
      {others.length > 0 && (
        <p className="detect-card__others">
          {t('detect.others')}:{' '}
          {others.map((o, i) => (
            <span key={o.id}>
              {i > 0 && ', '}
              <button
                type="button"
                className="inline-link"
                aria-label={t('detect.show', { m: candidateTitle(o, t) })}
                onClick={() => setIndex(result.candidates.indexOf(o))}
              >
                {candidateTitle(o, t)} ({formatPercent(o.probability)})
              </button>
            </span>
          ))}
        </p>
      )}
      <details className="details fp">
        <summary>{t('fp.title')}</summary>
        <dl className="fp__stats">
          <div><dt>{t('fp.chars')}</dt><dd>{fp.chars}</dd></div>
          <div><dt>{t('fp.letters')}</dt><dd>{fp.letters}</dd></div>
          <div><dt>{t('fp.digits')}</dt><dd>{fp.digits}</dd></div>
          <div><dt>{t('fp.distinct')}</dt><dd>{fp.distinct}</dd></div>
          <div><dt>{t('fp.ioc')}</dt><dd>{fp.ioc === null ? '–' : fp.ioc.toFixed(3)}</dd></div>
        </dl>
        {fp.hints.length > 0 ? (
          <ul className="fp__hints">
            {fp.hints.map((h) => (
              <li key={h}>{t(h)}</li>
            ))}
          </ul>
        ) : (
          <p className="hint">{t('fp.none')}</p>
        )}
        <p className="hint">{t('fp.iocHint')}</p>
      </details>
      {calibrationWeight(result.input.trim()) < 1 && <p className="hint">{t('detect.short')}</p>}
      <p className="hint">
        {t(result.stages?.includes('mini-llm') ? 'detect.llm' : 'detect.stats')}. {t('detect.explain')}
      </p>
    </article>
  )
}
