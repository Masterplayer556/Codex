import { adfgvxDecrypt, adfgvxEncrypt, columnOrder, type AdfgvxVariant } from '../../ciphers/adfgvx'
import { useT } from '../../i18n/useT'
import { ConverterPage, type ConverterConfig } from './ConverterPage'
import { AdfgvxSquare } from './squareCiphers'

function View({ variant, squareKey, k }: { variant: AdfgvxVariant; squareKey: string; k: string }) {
  const t = useT()
  const order = columnOrder(k)
  return (
    <>
      <AdfgvxSquare title={t('pf.square')} keyText={squareKey} variant={variant} />
      {order.length > 0 && <p className="hint mono">{t('adfgvx.order', { x: order.map((i) => i + 1).join(' ') })}</p>}
    </>
  )
}

const config: ConverterConfig = {
  tool: 'adfgvx',
  title: 'tool.adfgvx',
  eyebrow: 'nav.decoder',
  info: 'adfgvx',
  modes: [
    { value: 'encrypt', label: 'mode.encrypt' },
    { value: 'decrypt', label: 'mode.decrypt' },
  ],
  options: [{ key: 'variant', label: 'opt.variant', options: [{ value: 'adfgvx', label: 'adfgvx.6' }, { value: 'adfgx', label: 'adfgvx.5' }] }],
  textOptions: [
    { key: 'squareKey', label: 'opt.squareKey', placeholder: 'FUNKSPRUCH' },
    { key: 'key', label: 'opt.transKey', placeholder: 'ANGRIFF' },
  ],
  run: (s, mode, o) => {
    const opt = { variant: (o.variant === 'adfgx' ? 'adfgx' : 'adfgvx') as AdfgvxVariant, squareKey: o.squareKey ?? '', key: o.key ?? '' }
    if (mode === 'encrypt') return adfgvxEncrypt(s, opt)
    const r = adfgvxDecrypt(s, opt)
    if (r === null) throw new Error('adfgvx')
    return r
  },
  error: 'err.adfgvx',
  op: (mode) => (mode === 'decrypt' ? 'adfgvx-decrypt' : 'adfgvx-encrypt'),
  extra: (o) => <View variant={o.variant === 'adfgx' ? 'adfgx' : 'adfgvx'} squareKey={o.squareKey ?? ''} k={o.key ?? ''} />,
}

export default function AdfgvxPage() {
  return <ConverterPage c={config} />
}
