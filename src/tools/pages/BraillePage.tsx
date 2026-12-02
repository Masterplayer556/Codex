import { brailleToText, textToBraille } from '../../converters/braille'
import { ConverterPage, type ConverterConfig } from './ConverterPage'

const config: ConverterConfig = {
  tool: 'braille',
  title: 'tool.braille',
  modes: [
    { value: 'encode', label: 'mode.toBraille' },
    { value: 'decode', label: 'mode.fromBraille' },
  ],
  options: [],
  run: (s, mode) => (mode === 'decode' ? brailleToText(s) : textToBraille(s)),
  error: 'err.base32',
  op: (mode) => (mode === 'decode' ? 'braille-decode' : 'braille-encode'),
}

export default function BraillePage() {
  return <ConverterPage c={config} />
}
