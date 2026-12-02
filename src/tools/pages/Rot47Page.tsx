import { rot, type RotVariant } from '../../ciphers/rot47'
import { ConverterPage, type ConverterConfig } from './ConverterPage'

const config: ConverterConfig = {
  tool: 'rot47',
  title: 'tool.rot47',
  eyebrow: 'nav.decoder',
  info: 'rot47',
  modes: [{ value: 'apply', label: 'mode.apply' }],
  options: [{ key: 'variant', label: 'opt.variant', options: [{ value: 'rot47', label: 'rot.47' }, { value: 'rot18', label: 'rot.18' }, { value: 'rot5', label: 'rot.5' }] }],
  run: (s, _m, o) => rot(s, o.variant as RotVariant),
  error: 'err.generic',
  op: () => 'rot47',
}

export default function Rot47Page() {
  return <ConverterPage c={config} />
}
