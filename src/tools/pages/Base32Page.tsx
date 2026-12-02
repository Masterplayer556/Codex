import { base32Decode, base32Encode } from '../../converters/base32'
import { ConverterPage, type ConverterConfig } from './ConverterPage'

const config: ConverterConfig = {
  tool: 'base32',
  title: 'tool.base32',
  modes: [
    { value: 'encode', label: 'mode.encode' },
    { value: 'decode', label: 'mode.decode' },
  ],
  options: [],
  run: (s, mode) => (mode === 'decode' ? base32Decode(s) : base32Encode(s)),
  error: 'err.base32',
  op: (mode) => (mode === 'decode' ? 'base32-decode' : 'base32-encode'),
}

export default function Base32Page() {
  return <ConverterPage c={config} />
}
