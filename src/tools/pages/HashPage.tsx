import { useDeferredValue, useMemo, useState } from 'react'
import { CopyValue } from '../../components/CopyValue'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { HASHES, type HashAlgo } from '../../converters/hash'
import { useHistoryRecorder } from '../../history/useHistory'
import { useT } from '../../i18n/useT'

const NAMES: Record<HashAlgo, string> = { sha256: 'SHA-256', sha1: 'SHA-1', md5: 'MD5', crc32: 'CRC32' }
const ORDER: HashAlgo[] = ['sha256', 'sha1', 'md5', 'crc32']

export default function HashPage() {
  const t = useT()
  const q = useToolQuery()
  const [input, setInput] = useState(q.get('input') ?? '')
  const [compare, setCompare] = useState('')
  const text = useDeferredValue(input)
  const values = useMemo(() => ORDER.map((a) => ({ algo: a, value: HASHES[a](text) })), [text])
  const cmp = compare.trim().toLowerCase().replace(/\s/g, '')
  const match = cmp ? values.find((v) => v.value === cmp) : undefined

  useHistoryRecorder({ tool: 'hash', mode: 'hash', input: text, output: text ? values[0].value : '', params: { input: text } })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.convert')} title={t('tool.hash')} />
      <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={t('io.placeholder')} />
      <section className="display copy-list" aria-label={t('io.output')}>
        {values.map((v) => (
          <CopyValue key={v.algo} label={NAMES[v.algo]} value={v.value} />
        ))}
      </section>
      <TextInputCard label={t('hash.compare')} value={compare} onChange={setCompare} placeholder={t('hash.comparePh')} single />
      {cmp && (
        <p className={match ? 'notice' : 'hint hint--error'} role="status">
          {match ? `✓ ${t('hash.match', { algo: NAMES[match.algo] })}` : `✗ ${t('hash.noMatch')}`}
        </p>
      )}
      <p className="hint">{t('hash.note')}</p>
    </div>
  )
}
