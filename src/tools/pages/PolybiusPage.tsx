import { polybiusDecode, polybiusEncode, type PolybiusVariant } from '../../ciphers/polybius'
import { ConverterPage, type ConverterConfig } from './ConverterPage'

const config: ConverterConfig = {
  tool: 'polybius',
  title: 'tool.polybius',
  eyebrow: 'nav.decoder',
  info: 'polybius',
  modes: [
    { value: 'encode', label: 'mode.encrypt' },
    { value: 'decode', label: 'mode.decrypt' },
  ],
  textOption: { key: 'key', label: 'opt.square', placeholder: 'z. B. CODEX' },
  options: [{ key: 'variant', label: 'opt.variant', options: [{ value: 'numbers', label: 'poly.numbers' }, { value: 'tap', label: 'poly.tap' }] }],
  run: (s, mode, o) => {
    if (mode === 'encode') return polybiusEncode(s, o.variant as PolybiusVariant, o.key)
    const r = polybiusDecode(s, o.variant as PolybiusVariant, o.key)
    if (r === null) throw new Error('polybius')
    return r
  },
  error: 'err.polybius',
  op: (mode) => (mode === 'decode' ? 'polybius-decode' : 'polybius-encode'),
}

export default function PolybiusPage() {
  return <ConverterPage c={config} />
}
