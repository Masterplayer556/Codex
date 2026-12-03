import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { anagrams, buildIndex, letterPattern, norm, patternMatches, wildcard, type WordIndex } from '../../converters/wordtools'
import { Segmented } from '../../components/Segmented'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import { useT } from '../../i18n/useT'
import { useSettings } from '../../settings/useSettings'

type Mode = 'pattern' | 'anagram' | 'wildcard'
type Lang = 'de' | 'en'

// Wörterbuch erst bei Bedarf laden (dasselbe wie bei T9, ~80 KB)
const indexes: Partial<Record<Lang, Promise<WordIndex>>> = {}
const loadIndex = (lang: Lang) =>
  (indexes[lang] ??= import('../../converters/t9words')
    .then((m) => buildIndex(lang === 'de' ? m.WORDS_DE : m.WORDS_EN))
    .catch((e) => {
      delete indexes[lang]
      throw e
    }))

function WordList({ title, words, empty }: { title: string; words: string[]; empty: string }) {
  return (
    <section className="display word-list" aria-label={title}>
      <p className="dtag">
        {title} · {words.length}
      </p>
      {words.length ? (
        <p className="mono word-list__words">{words.join('  ')}</p>
      ) : (
        <p className="output-card__empty">{empty}</p>
      )}
    </section>
  )
}

export default function WordPatternPage() {
  const t = useT()
  const q = useToolQuery()
  const { settings } = useSettings()
  const [mode, setMode] = useState<Mode>((['pattern', 'anagram', 'wildcard'] as const).find((m) => m === q.get('mode')) ?? 'pattern')
  const [lang, setLang] = useState<Lang>(q.get('lang') === 'en' || q.get('lang') === 'de' ? (q.get('lang') as Lang) : settings.lang === 'en' ? 'en' : 'de')
  const [input, setInput] = useState(q.get('input') ?? '')
  const [idx, setIdx] = useState<{ lang: Lang; index: WordIndex } | null>(null)
  const [loadError, setLoadError] = useState(false)
  const text = useDeferredValue(input)

  useEffect(() => {
    let alive = true
    loadIndex(lang).then(
      (index) => alive && setIdx({ lang, index }),
      () => alive && setLoadError(true),
    )
    return () => {
      alive = false
    }
  }, [lang])
  const index = idx?.lang === lang ? idx.index : null

  const results = useMemo(() => {
    if (!index || !text.trim()) return null
    if (mode === 'pattern')
      return text
        .split(/\s+/)
        .filter((w) => norm(w))
        .slice(0, 12)
        .map((w) => ({ title: `${norm(w)} · ${letterPattern(w)}`, words: patternMatches(w, index) }))
    if (mode === 'anagram') {
      const r = anagrams(text, index)
      return [
        { title: t('words.exact'), words: r.exact },
        { title: t('words.partial'), words: r.partial },
      ]
    }
    return [{ title: t('words.matches'), words: wildcard(text, index) }]
  }, [index, text, mode, t])

  useHistoryRecorder({
    tool: 'wordpattern',
    mode,
    input: text,
    output: results?.map((r) => r.words.slice(0, 5).join(' ')).join(' | ') ?? '',
    params: { input: text, mode, lang },
  })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.decoder')} title={t('tool.wordpattern')} />
      <Segmented
        label={t('words.mode')}
        value={mode}
        onChange={setMode}
        options={[
          { value: 'pattern', label: t('words.pattern') },
          { value: 'anagram', label: t('words.anagram') },
          { value: 'wildcard', label: t('words.wildcard') },
        ]}
      />
      <TextInputCard label={t('io.input')} value={input} onChange={setInput} example={mode === 'pattern' ? 'XQZZY' : mode === 'anagram' ? 'LAGER' : 'H?LL*'} />
      <p className="hint">{t(mode === 'pattern' ? 'words.pattern.hint' : mode === 'anagram' ? 'words.anagram.hint' : 'words.wildcard.hint')}</p>
      <Segmented
        label={t('opt.language')}
        value={lang}
        onChange={setLang}
        options={[
          { value: 'de', label: t('crack.lang.de') },
          { value: 'en', label: t('crack.lang.en') },
        ]}
      />
      {loadError && (
        <p className="hint hint--error" role="alert">
          {t('words.loadError')}
        </p>
      )}
      {results?.map((r, i) => <WordList key={i} title={r.title} words={r.words} empty={t('words.none')} />)}
      <p className="hint">{t('words.dictHint')}</p>
    </div>
  )
}
