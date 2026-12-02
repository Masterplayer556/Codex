import { trifidDecrypt, trifidEncrypt } from '../../ciphers/trifid'
import { useT } from '../../i18n/useT'
import { ConverterPage, type ConverterConfig } from './ConverterPage'
import { Cube3 } from './squareCiphers'

function CubeView({ k }: { k: string }) {
  const t = useT()
  return <Cube3 title={t('trifid.layer')} keyText={k} />
}

const config: ConverterConfig = {
  tool: 'trifid',
  title: 'tool.trifid',
  eyebrow: 'nav.decoder',
  info: 'trifid',
  modes: [
    { value: 'encrypt', label: 'mode.encrypt' },
    { value: 'decrypt', label: 'mode.decrypt' },
  ],
  options: [],
  textOptions: [{ key: 'key', label: 'opt.key', placeholder: 'GEHEIM' }],
  numberOptions: [{ key: 'period', label: 'opt.period', min: 0, max: 30, default: 5 }],
  run: (s, mode, o) => (mode === 'decrypt' ? trifidDecrypt : trifidEncrypt)(s, { key: o.key ?? '', period: Number(o.period) || 0 }),
  error: 'err.generic',
  op: (mode) => (mode === 'decrypt' ? 'trifid-decrypt' : 'trifid-encrypt'),
  extra: (o) => <CubeView k={o.key ?? ''} />,
}

export default function TrifidPage() {
  return <ConverterPage c={config} />
}
