import { Camera, ClipboardPaste, Crop, ImageDown } from 'lucide-react'
import { useDeferredValue, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  pigpenDecode,
  pigpenEncode,
  tokensFromString,
  tokensToString,
  type PigpenToken,
  type PigpenVariant,
} from '../../ciphers/pigpen'
import { copyOrSaveImage, grayToUrl, loadGray, tokensToPng } from '../../components/pigpen/image'
import { CornerEditor } from '../../components/pigpen/CornerEditor'
import { PigpenKeyboard } from '../../components/pigpen/PigpenKeyboard'
import { PigpenText } from '../../components/pigpen/PigpenText'
import { Segmented } from '../../components/Segmented'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { UmlautSetting } from '../../components/tool/UmlautSetting'
import { useLetterOptions } from '../../components/tool/useLetterOptions'
import { parseMode, useToolQuery } from '../../components/tool/useToolQuery'
import { useT } from '../../i18n/useT'
import { useHistoryRecorder } from '../../history/useHistory'
import type { GrayImage, RecognizedGlyph } from '../../ciphers/pigpenVision'
import type { Pt } from '../../ciphers/pigpenDeskew'

type PhotoState =
  | { status: 'idle' }
  | { status: 'working' }
  | { status: 'error' }
  | { status: 'done'; url: string; width: number; height: number; glyphs: RecognizedGlyph[]; angle: number; warped: boolean }

export default function PigpenPage() {
  const t = useT()
  const q = useToolQuery()
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>(parseMode(q.get('mode'), ['encrypt', 'decrypt']) as 'encrypt' | 'decrypt')
  const [variant, setVariant] = useState<PigpenVariant>(q.get('variant') === 'alternate' ? 'alternate' : 'classic')
  const [input, setInput] = useState(q.get('input') ?? '')
  const [symbols, setSymbols] = useState<PigpenToken[]>(() => tokensFromString(q.get('symbols') ?? ''))
  const { umlaut, setUmlaut } = useLetterOptions(q)
  const text = useDeferredValue(input)
  const [photo, setPhoto] = useState<PhotoState>({ status: 'idle' })
  const [paste, setPaste] = useState('')
  const [pasteError, setPasteError] = useState(false)
  const [imageState, setImageState] = useState<'idle' | 'copied' | 'saved' | 'failed'>('idle')
  const fileRef = useRef<HTMLInputElement>(null)
  // Originalfoto für «Ecken setzen»
  const [original, setOriginal] = useState<{ gray: GrayImage; url: string } | null>(null)
  const [corners, setCorners] = useState(false)

  const onPhoto = async (file: File | undefined) => {
    if (!file) return
    setPhoto({ status: 'working' })
    setCorners(false)
    try {
      const [{ gray, url }, vision, deskew] = await Promise.all([loadGray(file), import('../../ciphers/pigpenVision'), import('../../ciphers/pigpenDeskew')])
      setOriginal({ gray, url })
      // Schräg fotografiert? Erst geradeziehen, dann erkennen
      const fixed = deskew.autoStraighten(gray)
      const r = vision.recognizePigpen(fixed.img)
      setPhoto({
        status: 'done',
        url: fixed.angle ? grayToUrl(fixed.img) : url,
        width: fixed.img.width,
        height: fixed.img.height,
        glyphs: r.glyphs,
        angle: fixed.angle,
        warped: false,
      })
      if (r.tokens.length) setSymbols(r.tokens)
    } catch {
      setPhoto({ status: 'error' })
    }
  }

  const onCorners = async (quad: Pt[]) => {
    if (!original) return
    setCorners(false)
    setPhoto({ status: 'working' })
    try {
      const [vision, deskew] = await Promise.all([import('../../ciphers/pigpenVision'), import('../../ciphers/pigpenDeskew')])
      const flat = deskew.warpQuad(original.gray, quad)
      const r = vision.recognizePigpen(flat)
      setPhoto({ status: 'done', url: grayToUrl(flat), width: flat.width, height: flat.height, glyphs: r.glyphs, angle: 0, warped: true })
      if (r.tokens.length) setSymbols(r.tokens)
    } catch {
      setPhoto({ status: 'error' })
    }
  }

  const encoded = useMemo(() => pigpenEncode(text, variant, umlaut), [text, variant, umlaut])
  const decoded = useMemo(() => pigpenDecode(symbols, variant), [symbols, variant])
  const other = useMemo(() => pigpenDecode(symbols, variant === 'classic' ? 'alternate' : 'classic'), [symbols, variant])

  const copyImage = async () => {
    try {
      const r = await copyOrSaveImage(await tokensToPng(encoded))
      setImageState(r === 'copied' ? 'copied' : 'saved')
    } catch {
      setImageState('failed')
    }
    setTimeout(() => setImageState('idle'), 2000)
  }


  const symbolText = tokensToString(symbols)
  useHistoryRecorder({
    tool: 'pigpen',
    mode,
    input: mode === 'encrypt' ? text : symbolText,
    output: mode === 'encrypt' ? (text.trim() ? tokensToString(encoded) : '') : decoded,
    params: mode === 'encrypt' ? { input: text, mode, variant, umlaut } : { symbols: symbolText, mode, variant },
  })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.decoder')} title={t('tool.pigpen')} info="pigpen" />
      <Segmented
        label={t('mode.label')}
        hideLabel
        value={mode}
        onChange={setMode}
        options={[
          { value: 'encrypt', label: `${t('mode.encrypt')}` },
          { value: 'decrypt', label: `${t('mode.decrypt')}` },
        ]}
      />

      {mode === 'encrypt' ? (
        <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder={t('io.placeholder')} />
      ) : (
        <div className="card input-card" aria-live="polite">
          <p className="label">{t('pigpen.input')}</p>
          <div className="pp-input">
            {symbols.length ? <PigpenText tokens={symbols} size={26} /> : <span className="hint">{t('pigpen.inputEmpty')}</span>}
          </div>
        </div>
      )}

      {mode === 'decrypt' && (
        <div className="pp-tools">
          <div className="btn-row">
            <button type="button" className="btn btn--secondary" onClick={() => fileRef.current?.click()} disabled={photo.status === 'working'}>
              <Camera size={18} aria-hidden="true" />
              {t('pigpen.photo')}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                void onPhoto(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </div>
          {photo.status === 'working' && <p className="hint scanning">{t('pigpen.photoWorking')}</p>}
          {photo.status === 'error' && <p className="notice">{t('pigpen.photoError')}</p>}
          {corners && original && (
            <CornerEditor url={original.url} width={original.gray.width} height={original.gray.height} onApply={(q) => void onCorners(q)} onCancel={() => setCorners(false)} />
          )}
          {photo.status === 'done' && !corners && (
            <>
              <p className={photo.glyphs.length ? 'hint' : 'notice'} role="status">
                {photo.glyphs.length ? t('pigpen.photoResult', { n: photo.glyphs.length }) : t('pigpen.photoNone')}
                {photo.angle ? ` ${t('pigpen.straightened', { n: Math.abs(photo.angle).toFixed(1) })}` : ''}
                {photo.warped ? ` ${t('pigpen.warped')}` : ''}
              </p>
              {original && (
                <button type="button" className="btn btn--secondary" onClick={() => setCorners(true)}>
                  <Crop size={18} aria-hidden="true" />
                  {t('pigpen.corners')}
                </button>
              )}
              {photo.glyphs.length > 0 && (
                <figure className="pp-photo" style={{ aspectRatio: `${photo.width} / ${photo.height}` } as CSSProperties}>
                  <img src={photo.url} alt={t('pigpen.photoPreview')} />
                  {photo.glyphs.map((g, i) => (
                    <span
                      key={i}
                      className={`pp-photo__box${g.confidence < 0.5 ? ' is-unsure' : ''}`}
                      style={{
                        left: `${(g.x / photo.width) * 100}%`,
                        top: `${(g.y / photo.height) * 100}%`,
                        width: `${(g.w / photo.width) * 100}%`,
                        height: `${(g.h / photo.height) * 100}%`,
                      }}
                      aria-hidden="true"
                    />
                  ))}
                </figure>
              )}
            </>
          )}
          <details className="pp-paste">
            <summary>
              <ClipboardPaste size={16} aria-hidden="true" />
              {t('pigpen.paste')}
            </summary>
            <form
              className="pp-paste__form"
              onSubmit={(e) => {
                e.preventDefault()
                const tokens = tokensFromString(paste)
                if (!tokens.some((x) => x.kind === 'symbol')) {
                  setPasteError(true)
                  return
                }
                setPasteError(false)
                setSymbols(tokens)
              }}
            >
              <label htmlFor="pp-code" className="label">
                {t('pigpen.pasteLabel')}
              </label>
              <textarea
                id="pp-code"
                className="text-input pp-paste__field mono"
                rows={2}
                value={paste}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder="g01 g00. / xn"
                onChange={(e) => setPaste(e.target.value)}
              />
              <p className={pasteError ? 'hint hint--error' : 'hint'}>{pasteError ? t('pigpen.pasteInvalid') : t('pigpen.pasteHint')}</p>
              <button type="submit" className="btn btn--secondary">
                {t('pigpen.pasteApply')}
              </button>
            </form>
          </details>
        </div>
      )}

      {mode === 'decrypt' && (
        <>
          <OutputCard text={decoded} workbench={{ input: tokensToString(symbols), op: 'pigpen-decode', params: { variant } }} />
          {symbols.length > 0 && (
            <p className="hint">
              {t('pigpen.otherVariant')}: <span className="mono">{other}</span>
            </p>
          )}
        </>
      )}
      {mode === 'decrypt' && (
        <PigpenKeyboard
          onSymbol={(code) => setSymbols((s) => [...s, { kind: 'symbol', code }])}
          onSpace={() => setSymbols((s) => [...s, { kind: 'char', ch: ' ' }])}
          onBackspace={() => setSymbols((s) => s.slice(0, -1))}
          onClear={() => setSymbols([])}
        />
      )}

      <div className="field">
        <Segmented
          label={t('opt.variant')}
          value={variant}
          onChange={setVariant}
          options={[
            { value: 'classic', label: t('pigpen.classic') },
            { value: 'alternate', label: t('pigpen.alternate') },
          ]}
        />
        <p className="hint">{t(variant === 'classic' ? 'pigpen.hint.classic' : 'pigpen.hint.alternate')}</p>
      </div>

      {mode === 'encrypt' && (
        <>
          <UmlautSetting value={umlaut} onChange={setUmlaut} />
          {umlaut === 'with' && /[äöüßÄÖÜẞ]/.test(input) && <p className="hint">{t('pigpen.umlautWith')}</p>}
          <OutputCard
            label={t('pigpen.output')}
            text={encoded.length && text.trim() ? tokensToString(encoded) : ''}
            workbench={{ input: text, op: 'pigpen-encode', params: { variant, umlaut } }}
            actions={
              <button type="button" className="output-btn" disabled={!text.trim()} onClick={() => void copyImage()}>
                <ImageDown size={16} aria-hidden="true" />{' '}
                {imageState === 'copied'
                  ? t('io.imageCopied')
                  : imageState === 'saved'
                    ? t('io.imageSaved')
                    : imageState === 'failed'
                      ? t('io.imageFailed')
                      : t('io.copyImage')}
              </button>
            }
          >
            {text.trim() ? <PigpenText tokens={encoded} size={30} /> : undefined}
          </OutputCard>
        </>
      )}

    </div>
  )
}
