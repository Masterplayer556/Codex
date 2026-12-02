import { useEffect, useRef } from 'react'
import { useT } from '../i18n/useT'

/** Laufendes Spektrogramm vom Mikrofon: neue Spalte rechts, das Bild wandert nach links. */
export function LiveSpectro({ stream, maxHz = 20000 }: { stream: MediaStream; maxHz?: number }) {
  const t = useT()
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    const g = c?.getContext('2d')
    if (!c || !g) return
    const ctx = new AudioContext()
    const an = ctx.createAnalyser()
    an.fftSize = 2048
    an.smoothingTimeConstant = 0
    an.minDecibels = -100
    an.maxDecibels = -20
    ctx.createMediaStreamSource(stream).connect(an)
    const bins = new Uint8Array(an.frequencyBinCount)
    const W = 480
    const H = 220
    c.width = W
    c.height = H
    g.fillStyle = '#04080b'
    g.fillRect(0, 0, W, H)
    const phos = getComputedStyle(c).getPropertyValue('--phos').trim() || '#4cc9f0'
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(phos)
    const [pr, pg, pb] = m ? [1, 2, 3].map((i) => parseInt(m[i], 16)) : [76, 201, 240]
    const top = Math.min(bins.length, Math.ceil(maxHz / (ctx.sampleRate / an.fftSize)))
    const col = g.createImageData(2, H)
    let raf = 0
    const draw = () => {
      an.getByteFrequencyData(bins)
      for (let y = 0; y < H; y++) {
        const v = (bins[Math.floor(((H - 1 - y) / H) * top)] / 255) ** 1.6
        const hot = Math.max(0, v - 0.75) * 4
        for (let x = 0; x < 2; x++) {
          const i = (y * 2 + x) * 4
          col.data[i] = 4 + v * pr + hot * (255 - pr) * 0.8
          col.data[i + 1] = 8 + v * pg + hot * (255 - pg) * 0.8
          col.data[i + 2] = 11 + v * pb + hot * (255 - pb) * 0.8
          col.data[i + 3] = 255
        }
      }
      g.drawImage(c, -2, 0)
      g.putImageData(col, W - 2, 0)
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      void ctx.close()
    }
  }, [stream, maxHz])
  return (
    <figure className="display spectro" aria-label={t('spec.live')}>
      <figcaption className="dtag">{t('spec.live')}</figcaption>
      <canvas ref={ref} className="spectro__canvas" role="img" aria-label={t('spec.live')} />
      <div className="spectro__axis dtag" aria-hidden="true">
        <span>{Math.round(maxHz / 1000)} kHz</span>
        <span>0</span>
      </div>
    </figure>
  )
}
