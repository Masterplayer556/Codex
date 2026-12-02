import { nihilistDecrypt, nihilistEncrypt } from '../../ciphers/nihilist'
import { ABC25, keySquare, onlyAlphabet } from '../../ciphers/squares'
import { useT } from '../../i18n/useT'
import { ConverterPage, type ConverterConfig } from './ConverterPage'
import { Square5 } from './squareCiphers'

function View({ squareKey, k }: { squareKey: string; k: string }) {
  const t = useT()
  const sq = keySquare(squareKey, ABC25)
  const nums = [...onlyAlphabet(k, ABC25)].map((c) => {
    const i = sq.indexOf(c)
    return `${c} = ${(Math.floor(i / 5) + 1) * 10 + (i % 5) + 1}`
  })
  return (
    <>
      <Square5 title={t('pf.square')} keyText={squareKey} />
      <p className="hint mono">{nums.length ? t('nihilist.keyNums', { x: nums.join(' · ') }) : t('opt.key.empty')}</p>
    </>
  )
}

const config: ConverterConfig = {
  tool: 'nihilist',
  title: 'tool.nihilist',
  eyebrow: 'nav.decoder',
  info: 'nihilist',
  modes: [
    { value: 'encrypt', label: 'mode.encrypt' },
    { value: 'decrypt', label: 'mode.decrypt' },
  ],
  options: [],
  textOptions: [
    { key: 'squareKey', label: 'opt.squareKey', placeholder: 'ZEBRAS' },
    { key: 'key', label: 'opt.key', placeholder: 'RUSSIAN' },
  ],
  placeholder: (mode) => (mode === 'decrypt' ? '37 106 62 36' : undefined),
  run: (s, mode, o) => {
    const opt = { squareKey: o.squareKey ?? '', key: o.key ?? '' }
    if (mode === 'encrypt') return nihilistEncrypt(s, opt)
    const r = nihilistDecrypt(s, opt)
    if (r === null) throw new Error('nihilist')
    return r
  },
  error: 'err.nihilist',
  op: (mode) => (mode === 'decrypt' ? 'nihilist-decrypt' : 'nihilist-encrypt'),
  extra: (o) => <View squareKey={o.squareKey ?? ''} k={o.key ?? ''} />,
}

export default function NihilistPage() {
  return <ConverterPage c={config} />
}
