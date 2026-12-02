import { SquareCrack } from './SquareCrack'
import { foursquareDecrypt, foursquareEncrypt } from '../../ciphers/foursquare'
import { useT } from '../../i18n/useT'
import { ConverterPage, type ConverterConfig } from './ConverterPage'
import { FourSquares } from './squareCiphers'

function View({ k1, k2, merge }: { k1: string; k2: string; merge: 'ij' | 'q' }) {
  const t = useT()
  return <FourSquares labels={[t('fs.plain'), t('fs.key')]} key1={k1} key2={k2} merge={merge} />
}

const config: ConverterConfig = {
  tool: 'foursquare',
  title: 'tool.foursquare',
  eyebrow: 'nav.decoder',
  info: 'foursquare',
  modes: [
    { value: 'encrypt', label: 'mode.encrypt' },
    { value: 'decrypt', label: 'mode.decrypt' },
  ],
  options: [{ key: 'merge', label: 'pf.merge', options: [{ value: 'ij', label: 'pf.ij' }, { value: 'q', label: 'pf.q' }] }],
  textOptions: [
    { key: 'key1', label: 'opt.key1', example: 'NORDEN' },
    { key: 'key2', label: 'opt.key2', example: 'SUEDEN' },
  ],
  run: (s, mode, o) => (mode === 'decrypt' ? foursquareDecrypt : foursquareEncrypt)(s, { key1: o.key1 ?? '', key2: o.key2 ?? '', merge: o.merge === 'q' ? 'q' : 'ij' }),
  error: 'err.generic',
  op: (mode) => (mode === 'decrypt' ? 'foursquare-decrypt' : 'foursquare-encrypt'),
  extra: (o) => <View k1={o.key1 ?? ''} k2={o.key2 ?? ''} merge={o.merge === 'q' ? 'q' : 'ij'} />,
  crack: ({ input, apply }) => <SquareCrack kind="foursquare" input={input} onApply={([k1, k2]) => apply({ key1: k1, key2: k2, merge: 'ij' })} />,
}

export default function FoursquarePage() {
  return <ConverterPage c={config} />
}
