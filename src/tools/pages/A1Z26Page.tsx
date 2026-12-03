import { a1z26Decode, a1z26Encode, digitalRoot, digitSum, wordValues, type A1Z26Variant } from '../../ciphers/a1z26'
import type { UmlautMode } from '../../ciphers/alphabet'
import { CopyValue } from '../../components/CopyValue'
import { useT } from '../../i18n/useT'
import { ConverterPage, type ConverterConfig } from './ConverterPage'

/** Buchstabenwortwert, Summe und Quersumme (aus dem Klartext) */
function WordValue({ text, variant, umlaut }: { text: string; variant: A1Z26Variant; umlaut: UmlautMode }) {
  const t = useT()
  const { words, total } = wordValues(text, variant, umlaut)
  if (!words.length) return null
  return (
    <section className="display copy-list" aria-label={t('a1z26.wordValue')}>
      <p className="dtag">{t('a1z26.wordValue')}</p>
      {words.length > 1 && <p className="mono a1z26-words">{words.map((w) => `${w.word} ${w.value}`).join(' · ')}</p>}
      <CopyValue label={t('a1z26.sum')} value={String(total)} />
      <CopyValue label={t('a1z26.digitSum')} value={String(digitSum(total))} />
      <CopyValue label={t('a1z26.digitalRoot')} value={String(digitalRoot(total))} />
    </section>
  )
}

const config: ConverterConfig = {
  tool: 'a1z26',
  title: 'tool.a1z26',
  eyebrow: 'nav.decoder',
  info: 'a1z26',
  modes: [
    { value: 'encode', label: 'mode.toNumbers' },
    { value: 'decode', label: 'mode.fromNumbers' },
  ],
  options: [
    {
      key: 'variant',
      label: 'opt.variant',
      options: [
        { value: 'a1', label: 'a1z26.a1' },
        { value: 'a0', label: 'a1z26.a0' },
        { value: 'reverse', label: 'a1z26.reverse' },
      ],
    },
    {
      key: 'umlaut',
      label: 'opt.umlaut',
      options: [
        { value: 'without', label: 'opt.umlaut.without' },
        { value: 'with', label: 'opt.umlaut.with' },
      ],
    },
  ],
  run: (s, mode, o) =>
    mode === 'decode' ? a1z26Decode(s, o.variant as A1Z26Variant) : a1z26Encode(s, o.variant as A1Z26Variant, o.umlaut as UmlautMode),
  error: 'err.a1z26',
  op: (mode) => (mode === 'decode' ? 'a1z26-decode' : 'a1z26-encode'),
  extra: (o, mode, io) => <WordValue text={mode === 'decode' ? io.output : io.input} variant={o.variant as A1Z26Variant} umlaut={o.umlaut as UmlautMode} />,
}

export default function A1Z26Page() {
  return <ConverterPage c={config} />
}
