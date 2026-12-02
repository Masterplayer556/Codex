import { a1z26Decode, a1z26Encode, type A1Z26Variant } from '../../ciphers/a1z26'
import type { UmlautMode } from '../../ciphers/alphabet'
import { ConverterPage, type ConverterConfig } from './ConverterPage'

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
}

export default function A1Z26Page() {
  return <ConverterPage c={config} />
}
