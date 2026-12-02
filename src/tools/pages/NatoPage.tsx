import { spell, unspell, type SpellingVariant } from '../../converters/nato'
import { ConverterPage, type ConverterConfig } from './ConverterPage'

const config: ConverterConfig = {
  tool: 'nato',
  title: 'tool.nato',
  modes: [
    { value: 'encode', label: 'mode.spell' },
    { value: 'decode', label: 'mode.unspell' },
  ],
  options: [{ key: 'variant', label: 'opt.variant', options: [{ value: 'nato', label: 'nato.nato' }, { value: 'din', label: 'nato.din' }] }],
  run: (s, mode, o) => {
    if (mode === 'encode') return spell(s, o.variant as SpellingVariant)
    const r = unspell(s)
    if (r === null) throw new Error('nato')
    return r
  },
  error: 'err.nato',
  op: (mode) => (mode === 'decode' ? 'nato-decode' : 'nato-encode'),
}

export default function NatoPage() {
  return <ConverterPage c={config} />
}
