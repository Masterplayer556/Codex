import { useDeferredValue, useMemo, useState } from 'react'
import { railFenceDecrypt, railFenceEncrypt, railGrid } from '../../ciphers/railfence'
import { useCompute } from '../../workers/useCompute'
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
  const [offset, setOffset] = useState(Math.max(0, Number(q.get('offset')) || 0))
  const [tryOffsets, setTryOffsets] = useState(false)
  const text = useDeferredValue(input)
  const removeSpaces = spaces === 'remove'
  const maxOffset = 2 * (rails - 1) - 1
  const off = Math.min(offset, maxOffset)
  const o = useMemo(() => ({ rails, removeSpaces, offset: off }), [rails, removeSpaces, off])

  const output = useMemo(() => (mode === 'encrypt' ? railFenceEncrypt(text, o) : mode === 'decrypt' ? railFenceDecrypt(text, o) : ''), [mode, text, o])
  const { result: crack } = useCompute('railFenceCrack', mode === 'crack' && text.trim().length > 2 ? [text, removeSpaces, tryOffsets] : null, 200)
  // Raster zeigt immer den Klartext im Zickzack
  const plain = mode === 'encrypt' ? text : mode === 'decrypt' ? output : ''
  const grid = useMemo(() => railGrid(plain, o, GRID_MAX), [plain, o])
  const len = [...(removeSpaces ? plain.replace(/\s/g, '') : plain)].length

  useHistoryRecorder({
    tool: 'railfence',
    mode,
    input: text,
    output: mode === 'crack' ? (crack?.[0]?.text ?? '') : output,
    params: { input: text, mode, rails: String(rails), spaces, ...(off ? { offset: String(off) } : {}) },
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
      {mode !== 'crack' && <Stepper label={t('opt.offset')} value={off} min={0} max={maxOffset} onChange={setOffset} />}
      {mode === 'crack' && (
        <label className="check-row">
          <input type="checkbox" checked={tryOffsets} onChange={(e) => setTryOffsets(e.target.checked)} />
          <span>{t('rf.tryOffsets')}</span>
        </label>
      )}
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
            {off ? ` · ${t('opt.offset')} ${off}` : ''}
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
          workbench={{ input: text, op: mode === 'decrypt' ? 'railfence-decrypt' : 'railfence-encrypt', params: { rails: String(rails), spaces, offset: String(off) } }}
        />
      )}
      {mode === 'crack' &&
        (crack?.length ? (
          <CandidateList
            candidates={crack.map((c) => ({
              id: `${c.rails}:${c.offset}`,
              title: `${t('crack.rails', { n: c.rails })}${c.offset ? ` · ${t('opt.offset')} ${c.offset}` : ''} · ${t(c.lang === 'de' ? 'crack.lang.de' : 'crack.lang.en')}`,
              text: c.text,
              probability: c.probability,
            }))}
            onApply={(id) => {
              const [r, of] = id.split(':').map(Number)
              setRails(r)
              setOffset(of)
              setMode('decrypt')
            }}
            workbench={{ input: text, op: 'railfence-decrypt', params: { rails: String(crack[0].rails), spaces, offset: String(crack[0].offset) } }}
          />
        ) : (
          <p className="empty">{t('crack.empty')}</p>
        ))}
    </div>
  )
}
