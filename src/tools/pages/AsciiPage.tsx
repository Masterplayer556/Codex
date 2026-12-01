import { codesToText, textToCodes, type CodeFormat, type CodeUnit } from '../../converters/charcodes'
import { ConverterPage, type ConverterConfig } from './ConverterPage'

const config: ConverterConfig = {
  tool: 'ascii',
  title: 'tool.ascii',
  modes: [
    { value: 'encode', label: 'mode.toCodes' },
    { value: 'decode', label: 'mode.toText' },
  ],
  options: [
    {
      key: 'format',
      label: 'codes.format',
      options: [
        { value: 'dec', label: 'codes.dec' },
        { value: 'hex', label: 'codes.hex' },
        { value: 'bin', label: 'codes.bin' },
      ],
    },
    {
      key: 'unit',
      label: 'codes.unit',
      options: [
        { value: 'codepoint', label: 'codes.codepoint' },
        { value: 'utf8', label: 'codes.utf8' },
      ],
    },
  ],
  run: (s, mode, o) =>
    mode === 'decode' ? codesToText(s, o.format as CodeFormat, o.unit as CodeUnit) : textToCodes(s, o.format as CodeFormat, o.unit as CodeUnit),
  error: 'err.codes',
  op: (mode) => (mode === 'decode' ? 'codes-decode' : 'codes-encode'),
}

export default function AsciiPage() {
  return <ConverterPage c={config} />
}
