import { Camera, ImagePlus, Square as StopIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { QrCodeGenerateResult } from 'uqr'
import { Segmented } from '../../components/Segmented'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { useHistoryRecorder } from '../../history/useHistory'
import { loadPixels } from '../../lib/imageData'
import { saveBlob } from '../../lib/saveBlob'
import { useT } from '../../i18n/useT'

type Ecc = 'L' | 'M' | 'Q' | 'H'
type Decoder = (data: Uint8ClampedArray, w: number, h: number) => string | null

let qrLib: Promise<typeof import('uqr')> | null = null
let readerLib: Promise<Decoder> | null = null
// Schlägt ein Laden fehl (offline vor dem ersten Cache), nicht für immer merken
const loadQr = () =>
  (qrLib ??= import('uqr').catch((e) => {
    qrLib = null
    throw e
  }))
const loadReader = () =>
  (readerLib ??= import('jsqr')
    .then((m) => (data: Uint8ClampedArray, w: number, h: number) => m.default(data, w, h, { inversionAttempts: 'attemptBoth' })?.data ?? null)
    .catch((e) => {
      readerLib = null
      throw e
    }))

function qrToPng(qr: QrCodeGenerateResult, scale = 12): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = qr.size * scale
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#000'
  qr.data.forEach((row, y) => row.forEach((on, x) => on && ctx.fillRect(x * scale, y * scale, scale, scale)))
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png'))
}

export default function QrPage() {
  const t = useT()
  const q = useToolQuery()
  const [mode, setMode] = useState<'create' | 'read'>(q.get('mode') === 'read' ? 'read' : 'create')
  const [input, setInput] = useState(q.get('input') ?? '')
  const [ecc, setEcc] = useState<Ecc>('M')
  const [qr, setQr] = useState<QrCodeGenerateResult | null>(null)
  const [tooLong, setTooLong] = useState(false)
  const [read, setRead] = useState<{ status: 'idle' | 'working' | 'none' | 'error'; text?: string }>({ status: 'idle' })
  const [scanning, setScanning] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (mode !== 'create' || !input) return
    let off = false
    void loadQr().then((m) => {
      if (off) return
      try {
        setQr(m.encode(input, { ecc, border: 2 }))
        setTooLong(false)
      } catch {
        setQr(null)
        setTooLong(true)
      }
    })
    return () => {
      off = true
    }
  }, [mode, input, ecc])

  // Kamera: alle 250 ms ein Bild prüfen, bis ein Code gefunden ist
  useEffect(() => {
    if (!scanning) return
    let stream: MediaStream | null = null
    let timer = 0
    let stopped = false
    const canvas = document.createElement('canvas')
    void (async () => {
      try {
        const decode = await loadReader()
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
        // Während der Berechtigungsfrage gestoppt oder Seite verlassen: Kamera sofort wieder aus
        if (stopped) {
          stream.getTracks().forEach((tr) => tr.stop())
          return
        }
        const v = videoRef.current!
        v.srcObject = stream
        await v.play()
        const tick = () => {
          if (stopped) return
          if (v.videoWidth) {
            const s = Math.min(1, 800 / Math.max(v.videoWidth, v.videoHeight))
            canvas.width = Math.round(v.videoWidth * s)
            canvas.height = Math.round(v.videoHeight * s)
            const ctx = canvas.getContext('2d', { willReadFrequently: true })!
            ctx.drawImage(v, 0, 0, canvas.width, canvas.height)
            const text = decode(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)
            if (text !== null) {
              setRead({ status: 'idle', text })
              setScanning(false)
              return
            }
          }
          timer = window.setTimeout(tick, 250)
        }
        tick()
      } catch {
        setRead({ status: 'error' })
        setScanning(false)
      }
    })()
    return () => {
      stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach((tr) => tr.stop())
    }
  }, [scanning])

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setRead({ status: 'working' })
    try {
      const [decode, p] = await Promise.all([loadReader(), loadPixels(file, { maxDim: 1600 })])
      const text = decode(p.data, p.width, p.height)
      setRead(text === null ? { status: 'none' } : { status: 'idle', text })
    } catch {
      setRead({ status: 'error' })
    }
  }

  // Ohne Eingabe keinen alten Code mehr zeigen
  const shown = mode === 'create' && input ? qr : null
  const path = useMemo(() => {
    if (!shown) return ''
    let d = ''
    shown.data.forEach((row, y) => row.forEach((on, x) => on && (d += `M${x} ${y}h1v1h-1z`)))
    return d
  }, [shown])

  const output = mode === 'read' ? (read.text ?? '') : input
  useHistoryRecorder({ tool: 'qr', mode, input: mode === 'read' ? '' : input, output, params: { input: mode === 'read' ? (read.text ?? '') : input, mode } })

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.convert')} title={t('tool.qr')} />
      <Segmented
        label={t('mode.label')}
        hideLabel
        value={mode}
        onChange={(m) => {
          setScanning(false)
          setMode(m)
        }}
        options={[
          { value: 'create', label: t('qr.create') },
          { value: 'read', label: t('qr.read') },
        ]}
      />
      {mode === 'create' && (
        <>
          <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder="https://…" />
          <Segmented
            label={t('qr.ecc')}
            value={ecc}
            onChange={setEcc}
            options={[
              { value: 'L', label: 'L 7 %' },
              { value: 'M', label: 'M 15 %' },
              { value: 'Q', label: 'Q 25 %' },
              { value: 'H', label: 'H 30 %' },
            ]}
          />
          {tooLong && input && <p className="notice">{t('qr.tooLong')}</p>}
          {shown && (
            <figure className="display qr-view" aria-label={t('qr.code', { v: shown.version })}>
              <figcaption className="dtag">{t('qr.code', { v: shown.version })}</figcaption>
              <svg viewBox={`0 0 ${shown.size} ${shown.size}`} className="qr-view__svg" role="img" aria-label={t('qr.alt')} shapeRendering="crispEdges">
                <rect width={shown.size} height={shown.size} fill="#fff" />
                <path d={path} fill="#000" />
              </svg>
              <button type="button" className="btn btn--secondary" onClick={() => void qrToPng(shown).then((b) => saveBlob(b, 'codex-qr.png')).catch(() => undefined)}>
                {t('qr.save')}
              </button>
            </figure>
          )}
          {!input && <p className="empty">{t('qr.empty')}</p>}
        </>
      )}
      {mode === 'read' && (
        <>
          <div className="btn-row">
            <button type="button" className="btn btn--primary" onClick={() => setScanning((s) => !s)}>
              {scanning ? <StopIcon size={18} aria-hidden="true" /> : <Camera size={18} aria-hidden="true" />}
              {scanning ? t('qr.stop') : t('qr.camera')}
            </button>
            <button type="button" className="btn btn--secondary" onClick={() => fileRef.current?.click()}>
              <ImagePlus size={18} aria-hidden="true" />
              {t('qr.image')}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                void onFile(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </div>
          {scanning && (
            <figure className="display qr-camera">
              <figcaption className="dtag">{t('qr.scanning')}</figcaption>
              <video ref={videoRef} playsInline muted />
            </figure>
          )}
          {read.status === 'working' && <p className="hint scanning">{t('qr.working')}</p>}
          {read.status === 'none' && <p className="notice">{t('qr.none')}</p>}
          {read.status === 'error' && <p className="notice">{t('qr.error')}</p>}
          <OutputCard text={read.text ?? ''} />
          {read.text && /^https?:\/\//i.test(read.text) && <p className="hint">{t('qr.linkHint')}</p>}
        </>
      )}
    </div>
  )
}
