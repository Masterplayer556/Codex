import { useDeferredValue, useMemo, useState } from 'react'
import { railFenceCrack, railFenceDecrypt, railFenceEncrypt, railGrid } from '../../ciphers/railfence'
import { Segmented } from '../../components/Segmented'
import { CandidateList } from '../../components/tool/CandidateList'
import { OutputCard } from '../../components/tool/OutputCard'
import { Stepper } from '../../components/tool/Stepper'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { parseMode, useToolQuery, type CipherMode } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import { useT } from '../../i18n/useT'

const GRID_MAX = 48

export default function RailFencePage() {
  const t = useT()
  const q = useToolQuery()
  const [mode, setMode] = useState<CipherMode>(parseMode(q.get('mode')))
  const [input, setInput] = useState(q.get('input') ?? '')
  const [rails, setRails] = useState(Math.min(12, Math.max(2, Number(q.get('rails')) || 3)))
  const [spaces, setSpaces] = useState<'keep' | 'remove'>(q.get('spaces') === 'remove' ? 'remove' : 'keep')
  const text = useDeferredValue(input)
  const removeSpaces = spaces === 'remove'
  const o = useMemo(() => ({ rails, removeSpaces }), [rails, removeSpaces])

  const output = useMemo(() => (mode === 'encrypt' ? railFenceEncrypt(text, o) : mode === 'decrypt' ? railFenceDecrypt(text, o) : ''), [mode, text, o])
  const crack = useMemo(() => (mode === 'crack' && text.trim().length > 2 ? railFenceCrack(text, removeSpaces) : null), [mode, text, removeSpaces])
  // Raster zeigt immer den Klartext im Zickzack
  const plain = mode === 'encrypt' ? text : mode === 'decrypt' ? output : ''
  const grid = useMemo(() => railGrid(plain, o, GRID_MAX), [plain, o])
  const len = [...(removeSpaces ? plain.replace(/\s/g, '') : plain)].length

  useHistoryRecorder({
    tool: 'railfence',
    mode,
    input: text,
    output: mode === 'crack' ? (crack?.[0]?.text ?? '') : output,
    params: { input: text, mode, rails: String(rails), spaces },
  })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.decoder')} title={t('tool.railfence')} info="railfence" />
      <Segmented
        label={t('mode.label')}
        hideLabel
        value={mode}
        onChange={setMode}
        options={[
          { value: 'encrypt', label: t('mode.encrypt') },
          { value: 'decrypt', label: t('mode.decrypt') },
          { value: 'crack', label: t('mode.crack') },
        ]}
      />
      <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={t('io.placeholder')} />
      {mode !== 'crack' && <Stepper label={t('opt.rails')} value={rails} min={2} max={12} onChange={setRails} />}
      <Segmented
        label={t('opt.spaces')}
        value={spaces}
        onChange={setSpaces}
        options={[
          { value: 'keep', label: t('opt.spaces.keep') },
          { value: 'remove', label: t('opt.spaces.remove') },
        ]}
      />
      {mode !== 'crack' && plain.trim() && (
        <figure className="display zigzag" aria-label={t('rf.zigzag')}>
          <figcaption className="dtag">
            {t('rf.zigzag')} · {t('crack.rails', { n: rails })}
          </figcaption>
          <div className="zigzag__scroll" aria-hidden="true">
            <div className="zigzag__grid" style={{ gridTemplateColumns: `repeat(${grid[0].length}, 1.25em)` }}>
              {grid.flatMap((row, r) =>
                row.map((c, i) => (
                  <span key={`${r}-${i}`} className={c ? 'is-on' : undefined}>
                    {c === ' ' ? '␣' : c || '·'}
                  </span>
                )),
              )}
            </div>
          </div>
          {len > GRID_MAX && <p className="dtag">{t('rf.more', { n: len - GRID_MAX })}</p>}
        </figure>
      )}
      {mode !== 'crack' && (
        <OutputCard
          text={output}
          workbench={{ input: text, op: mode === 'decrypt' ? 'railfence-decrypt' : 'railfence-encrypt', params: { rails: String(rails), spaces } }}
        />
      )}
      {mode === 'crack' &&
        (crack?.length ? (
          <CandidateList
            candidates={crack.map((c) => ({
              id: String(c.rails),
              title: `${t('crack.rails', { n: c.rails })} · ${t(c.lang === 'de' ? 'crack.lang.de' : 'crack.lang.en')}`,
              text: c.text,
              probability: c.probability,
            }))}
            onApply={(id) => {
              setRails(Number(id))
              setMode('decrypt')
            }}
            workbench={{ input: text, op: 'railfence-decrypt', params: { rails: String(crack[0].rails), spaces } }}
          />
        ) : (
          <p className="empty">{t('crack.empty')}</p>
        ))}
    </div>
  )
}
