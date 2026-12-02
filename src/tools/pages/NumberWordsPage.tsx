import { digitsToWords, wordsToDigits, type NumLang } from '../../converters/numberwords'
import { ConverterPage, type ConverterConfig } from './ConverterPage'

const config: ConverterConfig = {
  tool: 'numberwords',
  title: 'tool.numberwords',
  modes: [
    { value: 'toWords', label: 'nw.toWords' },
    { value: 'toDigits', label: 'nw.toDigits' },
  ],
  options: [{ key: 'lang', label: 'opt.language', options: [{ value: 'de', label: 'crack.lang.de' }, { value: 'en', label: 'crack.lang.en' }], followLang: true }],
  example: (mode, o) => (mode === 'toWords' ? '1234' : o.lang === 'en' ? 'two hundred forty' : 'zweihundertvierzig'),
  run: (s, mode, o) => (mode === 'toWords' ? digitsToWords(s, o.lang as NumLang) : wordsToDigits(s, o.lang as NumLang)),
  error: 'err.generic',
  op: (mode) => (mode === 'toWords' ? 'numberwords-encode' : 'numberwords-decode'),
  hintKey: 'nw.hint',
}

export default function NumberWordsPage() {
  return <ConverterPage c={config} />
}
