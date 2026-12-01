import { urlDecode, urlEncode, type UrlVariant } from '../../converters/url'
import { ConverterPage, type ConverterConfig } from './ConverterPage'

const config: ConverterConfig = {
  tool: 'url',
  title: 'tool.url',
  modes: [
    { value: 'encode', label: 'mode.encode' },
    { value: 'decode', label: 'mode.decode' },
  ],
  options: [
    {
      key: 'variant',
      label: 'opt.variant',
      options: [
        { value: 'component', label: 'url.component' },
        { value: 'full', label: 'url.full' },
      ],
    },
  ],
  run: (s, mode, o) => (mode === 'decode' ? urlDecode(s, o.variant !== 'full') : urlEncode(s, o.variant as UrlVariant)),
  error: 'err.url',
  op: (mode) => (mode === 'decode' ? 'url-decode' : 'url-encode'),
}

export default function UrlPage() {
  return <ConverterPage c={config} />
}
