import { AudioLines, Download, FileAudio, Mic, Play, Square } from 'lucide-react'
import { useDeferredValue, useEffect, useRef, useState } from 'react'
import { Segmented } from '../../components/Segmented'
import { SpectroCanvas } from '../../components/SpectroCanvas'
import { OutputCard } from '../../components/tool/OutputCard'
import { TextInputCard } from '../../components/tool/TextInputCard'
import { ToolHeader } from '../../components/tool/ToolHeader'
import { useToolQuery } from '../../components/tool/useToolQuery'
import { BANDS, decodeSpectro, encodeWav, mixInto, spectrogram, synthesize, type Band, type DecodeResult, type Spectrogram, type Tempo } from '../../converters/spectrogram'
import { useHistoryRecorder } from '../../history/useHistory'
import { useT } from '../../i18n/useT'
import { useCompute } from '../../workers/useCompute'
import { saveBlob } from '../../lib/saveBlob'

const SR = 44100

/** Audiodatei auf 44.1 kHz mono bringen */
async function decodeFile(file: Blob): Promise<Float32Array> {
  const ctx = new OfflineAudioContext(1, 1, SR)
  const buf = await ctx.decodeAudioData(await file.arrayBuffer())
  const out = new Float32Array(buf.length)
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const ch = buf.getChannelData(c)
    for (let i = 0; i < ch.length; i++) out[i] += ch[i] / buf.numberOfChannels
  }
  return out
}

type Found = { status: 'idle' } | { status: 'working' } | { status: 'error' } | { status: 'done'; spec: Spectrogram; result: DecodeResult | null; seconds: number }

export default function SpectrogramPage() {
  const t = useT()
  const q = useToolQuery()
  const [mode, setMode] = useState<'hide' | 'find'>(q.get('mode') === 'find' ? 'find' : 'hide')
  const [input, setInput] = useState(q.get('input') ?? 'HALLO')
  const [tempo, setTempo] = useState<Tempo>('normal')
  const [band, setBand] = useState<Band>('audible')
  const [found, setFound] = useState<Found>({ status: 'idle' })
  const [recording, setRecording] = useState(false)
  const [mixState, setMixState] = useState<'idle' | 'working' | 'error'>('idle')
  const text = useDeferredValue(input)
  const recorder = useRef<MediaRecorder | null>(null)
  const playing = useRef<AudioContext | null>(null)
  const mixRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  // Ton und Vorschau im Worker berechnen (blockiert die Seite nicht)
  const { result: hidden } = useCompute('spectroHide', mode === 'hide' && text.trim() ? [text, tempo, band] : null, 150)
  const samples = hidden?.samples ?? null
  const preview = hidden?.spec ?? null

  useHistoryRecorder({
    tool: 'spectrogram',
    mode,
    input: mode === 'hide' ? text : '',
    output: mode === 'find' && found.status === 'done' ? (found.result?.text ?? '') : '',
    params: { input: text, mode },
  })

  useEffect(() => () => void playing.current?.close(), [])

  const play = async () => {
    if (!samples) return
    await playing.current?.close()
    const ctx = new AudioContext()
    playing.current = ctx
    const buf = ctx.createBuffer(1, samples.length, SR)
    buf.copyToChannel(samples as Float32Array<ArrayBuffer>, 0)
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.connect(ctx.destination)
    src.start()
  }

  const analyse = async (data: Float32Array) => {
    const spec = spectrogram(data, SR, 1024, 1400)
    const result = decodeSpectro(data, SR)
    setFound({ status: 'done', spec, result, seconds: data.length / SR })
  }

  const openFile = async (file: File | undefined) => {
    if (!file) return
    setFound({ status: 'working' })
    try {
      await analyse(await decodeFile(file))
    } catch {
      setFound({ status: 'error' })
    }
  }

  const toggleRecord = async () => {
    if (recording) {
      recorder.current?.stop()
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
      const rec = new MediaRecorder(stream)
      const chunks: Blob[] = []
      rec.ondataavailable = (e) => chunks.push(e.data)
      rec.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop())
        setRecording(false)
        setFound({ status: 'working' })
        void decodeFile(new Blob(chunks, { type: rec.mimeType }))
          .then(analyse)
          .catch(() => setFound({ status: 'error' }))
      }
      recorder.current = rec
      rec.start()
      setRecording(true)
    } catch {
      setFound({ status: 'error' })
    }
  }

  const mixIntoFile = async (file: File | undefined) => {
    if (!file || !text.trim()) return
    setMixState('working')
    try {
      const base = await decodeFile(file)
      const hidden = synthesize(text, { tempo, band })
      await saveBlob(encodeWav(mixInto(base, hidden, band === 'high' ? 0.35 : 0.2)), 'codex-versteckt.wav')
      setMixState('idle')
    } catch {
      setMixState('error')
    }
  }

  return (
    <div className="page">
      <ToolHeader eyebrow={t('nav.convert')} title={t('tool.spectrogram')} />
      <p className="hint">{t('spec.intro')}</p>
      <Segmented
        label={t('mode.label')}
        hideLabel
        value={mode}
        onChange={setMode}
        options={[
          { value: 'hide', label: t('spec.hide') },
          { value: 'find', label: t('spec.find') },
        ]}
      />

      {mode === 'hide' && (
        <>
          <TextInputCard label={t('io.input')} value={input} onChange={setInput} placeholder="HALLO" single />
          <p className="hint">{t('spec.chars')}</p>
          <Segmented
            label={t('spec.tempo')}
            value={tempo}
            onChange={setTempo}
            options={[
              { value: 'slow', label: t('spec.slow') },
              { value: 'normal', label: t('spec.normal') },
              { value: 'fast', label: t('spec.fast') },
            ]}
          />
          <Segmented
            label={t('spec.band')}
            value={band}
            onChange={setBand}
            options={[
              { value: 'audible', label: t('spec.audible') },
              { value: 'high', label: t('spec.high') },
            ]}
          />
          {preview && <SpectroCanvas spec={preview} maxHz={BANDS[band][1] * 1.15} label={t('spec.preview')} />}
          {samples && <p className="hint">{t('spec.length', { s: (samples.length / SR).toFixed(1) })}</p>}
          <div className="btn-row">
            <button type="button" className="btn btn--primary" disabled={!samples} onClick={() => void play()}>
              <Play size={18} aria-hidden="true" />
              {t('spec.play')}
            </button>
            <button type="button" className="btn btn--secondary" disabled={!samples} onClick={() => samples && void saveBlob(encodeWav(samples), 'codex-spektrogramm.wav')}>
              <Download size={18} aria-hidden="true" />
              {t('spec.save')}
            </button>
          </div>
          <button type="button" className="btn btn--secondary" disabled={!samples || mixState === 'working'} onClick={() => mixRef.current?.click()}>
            <FileAudio size={18} aria-hidden="true" />
            {mixState === 'working' ? t('crack.working') : t('spec.mix')}
          </button>
          <input ref={mixRef} type="file" accept="audio/*" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => void mixIntoFile(e.target.files?.[0])} />
          {mixState === 'error' && <p className="notice">{t('spec.fileError')}</p>}
          <p className="hint">{t('spec.mixHint')}</p>
        </>
      )}

      {mode === 'find' && (
        <>
          <div className="btn-row">
            <button type="button" className="btn btn--secondary" onClick={() => fileRef.current?.click()} disabled={recording}>
              <FileAudio size={18} aria-hidden="true" />
              {t('spec.open')}
            </button>
            <button type="button" className={`btn ${recording ? 'btn--primary' : 'btn--secondary'}`} onClick={() => void toggleRecord()}>
              {recording ? <Square size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
              {recording ? t('spec.stop') : t('spec.record')}
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="audio/*,video/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              void openFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          {recording && (
            <p className="hint scanning" role="status">
              <AudioLines size={16} aria-hidden="true" /> {t('spec.recording')}
            </p>
          )}
          {found.status === 'working' && <p className="hint scanning">{t('crack.working')}</p>}
          {found.status === 'error' && <p className="notice">{t('spec.fileError')}</p>}
          {found.status === 'done' && (
            <>
              <SpectroCanvas spec={found.spec} maxHz={found.result?.band === 'high' ? 21000 : 8000} label={t('spec.view')} />
              <p className="hint">{t('spec.viewHint', { s: found.seconds.toFixed(1) })}</p>
              <OutputCard label={t('spec.found')} text={found.result?.text ?? ''} />
              {!found.result && <p className="hint">{t('spec.notFound')}</p>}
            </>
          )}
        </>
      )}
    </div>
  )
}
