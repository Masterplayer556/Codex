import { baconDecode, baconEncode, type BaconVariant } from '../../ciphers/bacon'
import { ConverterPage, type ConverterConfig } from './ConverterPage'

const config: ConverterConfig = {
  tool: 'bacon',
  title: 'tool.bacon',
  eyebrow: 'nav.decoder',
  info: 'bacon',
  modes: [
    { value: 'encode', label: 'mode.encrypt' },
    { value: 'decode', label: 'mode.decrypt' },
  ],
  options: [{ key: 'variant', label: 'opt.variant', options: [{ value: '26', label: 'bacon.26' }, { value: '24', label: 'bacon.24' }] }],
  run: (s, mode, o) => {
    if (mode === 'encode') return baconEncode(s, o.variant as BaconVariant)
    const r = baconDecode(s, o.variant as BaconVariant)
    if (r === null) throw new Error('bacon')
    return r
  },
  error: 'err.bacon',
  op: (mode) => (mode === 'decode' ? 'bacon-decode' : 'bacon-encode'),
}

export default function BaconPage() {
  return <ConverterPage c={config} />
}
