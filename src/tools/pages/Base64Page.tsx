import { base64Decode, base64Encode, type Base64Variant } from '../../converters/base64'
import { ConverterPage, type ConverterConfig } from './ConverterPage'

const config: ConverterConfig = {
  tool: 'base64',
  title: 'tool.base64',
  modes: [
    { value: 'encode', label: 'mode.encode' },
    { value: 'decode', label: 'mode.decode' },
  ],
  options: [
    {
      key: 'variant',
      label: 'opt.variant',
      options: [
        { value: 'standard', label: 'base64.standard' },
        { value: 'url', label: 'base64.url' },
      ],
    },
  ],
  run: (s, mode, o) => (mode === 'decode' ? base64Decode(s) : base64Encode(s, o.variant as Base64Variant)),
  error: 'err.base64',
  op: (mode) => (mode === 'decode' ? 'base64-decode' : 'base64-encode'),
}

export default function Base64Page() {
  return <ConverterPage c={config} />
}
