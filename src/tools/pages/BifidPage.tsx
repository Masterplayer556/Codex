import { KeywordGuess } from '../../components/tool/KeywordGuess'
import { SquareCrack } from './SquareCrack'
import { bifidDecrypt, bifidEncrypt } from '../../ciphers/bifid'
import { useT } from '../../i18n/useT'
import { ConverterPage, type ConverterConfig } from './ConverterPage'
import { Square5 } from './squareCiphers'

function SquareView({ k }: { k: string }) {
  const t = useT()
  return <Square5 title={t('pf.square')} keyText={k} />
}

const config: ConverterConfig = {
  tool: 'bifid',
  title: 'tool.bifid',
  eyebrow: 'nav.decoder',
  info: 'bifid',
  modes: [
    { value: 'encrypt', label: 'mode.encrypt' },
    { value: 'decrypt', label: 'mode.decrypt' },
  ],
  options: [],
  textOptions: [{ key: 'key', label: 'opt.key', example: 'GEHEIM' }],
  numberOptions: [{ key: 'period', label: 'opt.period', min: 0, max: 30, default: 0 }],
  run: (s, mode, o) => (mode === 'decrypt' ? bifidDecrypt : bifidEncrypt)(s, { key: o.key ?? '', period: Number(o.period) || 0 }),
  error: 'err.generic',
  op: (mode) => (mode === 'decrypt' ? 'bifid-decrypt' : 'bifid-encrypt'),
  extra: (o, mode, io, apply) => (
    <>
      <SquareView k={o.key ?? ''} />
      {mode === 'decrypt' && <KeywordGuess cipher="bifid" input={io.input} params={{ period: Number(o.period) || 0 }} onApply={(key) => apply({ key })} />}
    </>
  ),
  crack: ({ input, opts, apply }) => <SquareCrack kind="bifid" input={input} period={Number(opts.period) || 0} onApply={([k]) => apply({ key: k })} />,
}

export default function BifidPage() {
  return <ConverterPage c={config} />
}
