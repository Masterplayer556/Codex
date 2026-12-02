import { ImagePlus } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { bitPlane, capacity, extractText, hideText, rawLsb, StegoTooLong, type PlaneChannel } from '../../converters/stego'
import { Segmented } from '../../components/Segmented'
import { OutputCard } from '../../components/tool/OutputCard'
import { Stepper } from '../../components/tool/Stepper'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { ImageTooLarge, loadPixels, pixelsToPng, pixelsToUrl, type Pixels } from '../../lib/imageData'
import { saveBlob } from '../../lib/saveBlob'
import { useT } from '../../i18n/useT'

type Mode = 'hide' | 'read' | 'planes'
const MAX_PIXELS = 16_000_000

export default function StegoPage() {
  const t = useT()
  const [mode, setMode] = useState<Mode>('hide')
  const [img, setImg] = useState<(Pixels & { name: string; url: string }) | null>(null)
  const [error, setError] = useState<'large' | 'load' | null>(null)
  const [text, setText] = useState('')
  const [saved, setSaved] = useState<'idle' | 'working' | 'done' | 'long'>('idle')
  const [channel, setChannel] = useState<PlaneChannel>('rgb')
  const [bit, setBit] = useState(0)
  const fileRef = useRef<HTMLInputElement>(null)

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setError(null)
    setSaved('idle')
    try {
      const p = await loadPixels(file, { maxPixels: MAX_PIXELS })
      setImg({ ...p, name: file.name.replace(/\.[^.]+$/, ''), url: pixelsToUrl(p) })
    } catch (e) {
      setImg(null)
      setError(e instanceof ImageTooLarge ? 'large' : 'load')
    }
  }

  const cap = useMemo(() => (img ? capacity(img.data) : 0), [img])
  const bytes = useMemo(() => new TextEncoder().encode(text).length, [text])
  const found = useMemo(() => (img && mode === 'read' ? extractText(img.data) : null), [img, mode])
  const raw = useMemo(() => (img && mode === 'read' && found === null ? rawLsb(img.data, 200) : ''), [img, mode, found])
  const plane = useMemo(() => (img && mode === 'planes' ? pixelsToUrl({ width: img.width, height: img.height, data: bitPlane(img.data, channel, bit) }) : ''), [img, mode, channel, bit])

  const hide = async () => {
    if (!img) return
    setSaved('working')
    try {
      const data = hideText(img.data, text)
      await saveBlob(await pixelsToPng({ width: img.width, height: img.height, data }), `${img.name || 'bild'}-codex.png`)
      setSaved('done')
    } catch (e) {
      setSaved(e instanceof StegoTooLong ? 'long' : 'idle')
    }
  }

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.convert')} title={t('tool.stego')} info="stego" />
      <Segmented
        label={t('mode.label')}
        hideLabel
        value={mode}
        onChange={setMode}
        options={[
          { value: 'hide', label: t('stego.hide') },
          { value: 'read', label: t('stego.read') },
          { value: 'planes', label: t('stego.planes') },
        ]}
      />
      <div className="btn-row">
        <button type="button" className="btn btn--secondary" onClick={() => fileRef.current?.click()}>
          <ImagePlus size={18} aria-hidden="true" />
          {img ? t('stego.other') : t('stego.pick')}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            void onFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>
      {error && <p className="notice">{t(error === 'large' ? 'stego.tooLarge' : 'stego.loadError')}</p>}
      {img && (
        <figure className="display stego-preview">
          <figcaption className="dtag">
            {img.width} × {img.height} px · {t('stego.capacity', { n: cap.toLocaleString('de-CH') })}
          </figcaption>
          <img src={mode === 'planes' ? plane : img.url} alt={mode === 'planes' ? t('stego.planeAlt', { c: channel.toUpperCase(), b: bit }) : t('stego.preview')} />
        </figure>
      )}
      {!img && <p className="empty">{t('stego.empty')}</p>}

      {img && mode === 'hide' && (
        <>
          <TextInputCard
            label={t('stego.message')}
            value={text}
            onChange={(v) => {
              setText(v)
              setSaved('idle')
            }}
            placeholder={t('io.placeholder')}
          />
          <p className={bytes > cap ? 'hint hint--error' : 'hint'}>{t('stego.bytes', { n: bytes, max: cap })}</p>
          <button type="button" className="btn btn--primary" disabled={!text || bytes > cap || saved === 'working'} onClick={() => void hide()}>
            {t('stego.save')}
          </button>
          {saved === 'done' && <p className="hint">{t('stego.saved')}</p>}
          {saved === 'long' && <p className="notice">{t('stego.tooLong')}</p>}
          <p className="hint">{t('stego.pngHint')}</p>
        </>
      )}
      {img && mode === 'read' && (
        <>
          {found !== null ? (
            <OutputCard label={t('stego.found')} text={found} />
          ) : (
            <>
              <p className="notice">{t('stego.none')}</p>
              <OutputCard label={t('stego.raw')} text={raw} />
            </>
          )}
        </>
      )}
      {img && mode === 'planes' && (
        <>
          <Segmented
            label={t('stego.channel')}
            value={channel}
            onChange={setChannel}
            options={[
              { value: 'rgb', label: 'RGB' },
              { value: 'r', label: 'R' },
              { value: 'g', label: 'G' },
              { value: 'b', label: 'B' },
              { value: 'a', label: 'A' },
            ]}
          />
          <Stepper label={t('stego.bit')} value={bit} min={0} max={7} onChange={setBit} />
          <p className="hint">{t('stego.planesHint')}</p>
        </>
      )}
    </div>
  )
}
