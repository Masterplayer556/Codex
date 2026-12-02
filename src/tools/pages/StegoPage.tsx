import { ImagePlus } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { capacity, type PlaneChannel } from '../../converters/stego'
import { computeWith } from '../../workers/client'
import { Segmented } from '../../components/Segmented'
import { OutputCard } from '../../components/tool/OutputCard'
import { Stepper } from '../../components/tool/Stepper'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { ImageTooLarge, loadPixels, pixelsToPng, pixelsToUrl, type Pixels } from '../../lib/imageData'
import { saveBlob } from '../../lib/saveBlob'
import { useT } from '../../i18n/useT'
import { useSettings } from '../../settings/useSettings'

type Mode = 'hide' | 'read' | 'planes'
const MAX_PIXELS = 16_000_000

export default function StegoPage() {
  const t = useT()
  const { settings } = useSettings()
  const fmtN = (n: number) => n.toLocaleString(settings.lang === 'en' ? 'en-US' : 'de-CH')
  const [mode, setMode] = useState<Mode>('hide')
  const [img, setImg] = useState<(Pixels & { name: string; url: string }) | null>(null)
  const [error, setError] = useState<'large' | 'load' | null>(null)
  const [text, setText] = useState('')
  const [saved, setSaved] = useState<'idle' | 'working' | 'done' | 'long' | 'error'>('idle')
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
  // Auslesen und Bitebenen im Worker: ein 12-MP-Bild braucht sonst Sekunden ohne Anzeige
  const [readResult, setReadResult] = useState<{ img: Pixels; found: string | null; raw: string } | null>(null)
  const [plane, setPlane] = useState<{ key: string; url: string } | null>(null)
  const planeKey = img ? `${img.url.length}|${channel}|${bit}` : ''
  useEffect(() => {
    if (!img || mode !== 'read' || readResult?.img === img) return
    const ctrl = new AbortController()
    void computeWith({ signal: ctrl.signal }, 'stegoOp', 'read', img.data).then(
      (r) => 'found' in r && setReadResult({ img, found: r.found ?? null, raw: r.raw ?? '' }),
      () => undefined,
    )
    return () => ctrl.abort()
  }, [img, mode, readResult])
  useEffect(() => {
    if (!img || mode !== 'planes' || plane?.key === planeKey) return
    const ctrl = new AbortController()
    // Vorschau verkleinert rechnen? Nein: Bitmuster gehen beim Skalieren verloren – volle Grösse, aber im Worker
    void computeWith({ signal: ctrl.signal }, 'stegoOp', 'plane', img.data, { channel, bit }).then(
      (r) => 'plane' in r && r.plane && setPlane({ key: planeKey, url: pixelsToUrl({ width: img.width, height: img.height, data: r.plane }) }),
      () => undefined,
    )
    return () => ctrl.abort()
  }, [img, mode, channel, bit, planeKey, plane])
  const reading = mode === 'read' && !!img && readResult?.img !== img
  const found = readResult?.img === img ? readResult.found : null
  const raw = readResult?.img === img ? readResult.raw : ''
  const planeUrl = plane?.key === planeKey ? plane.url : ''

  const hide = async () => {
    if (!img) return
    setSaved('working')
    try {
      const r = await computeWith({}, 'stegoOp', 'hide', img.data, { text })
      if ('error' in r && r.error) return setSaved(r.error === 'tooLong' ? 'long' : 'error')
      if (!('hidden' in r) || !r.hidden) return setSaved('error')
      await saveBlob(await pixelsToPng({ width: img.width, height: img.height, data: r.hidden }), `${img.name || t('stego.fileName')}-codex.png`)
      setSaved('done')
    } catch {
      setSaved('error')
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
            {img.width} × {img.height} px · {t('stego.capacity', { n: fmtN(cap) })}
          </figcaption>
          <img src={mode === 'planes' && planeUrl ? planeUrl : img.url} alt={mode === 'planes' ? t('stego.planeAlt', { c: channel.toUpperCase(), b: bit }) : t('stego.preview')} />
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
          <p className={bytes > cap ? 'hint hint--error' : 'hint'}>{t('stego.bytes', { n: fmtN(bytes), max: fmtN(cap) })}</p>
          <button type="button" className="btn btn--primary" disabled={!text || bytes > cap || saved === 'working'} onClick={() => void hide()}>
            {saved === 'working' ? t('crack.working') : t('stego.save')}
          </button>
          {saved === 'done' && <p className="hint">{t('stego.saved')}</p>}
          {saved === 'long' && <p className="notice">{t('stego.tooLong')}</p>}
          {saved === 'error' && <p className="notice">{t('stego.saveError')}</p>}
          <p className="hint">{t('stego.pngHint')}</p>
        </>
      )}
      {img && mode === 'read' && reading && <p className="hint scanning">{t('crack.working')}</p>}
      {img && mode === 'read' && !reading && (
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
          {!planeUrl && <p className="hint scanning">{t('crack.working')}</p>}
          <p className="hint">{t('stego.planesHint')}</p>
        </>
      )}
    </div>
  )
}
