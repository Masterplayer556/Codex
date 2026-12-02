import { useEffect, useRef } from 'react'
import type { Spectrogram } from '../converters/spectrogram'

/** Zeichnet ein Spektrogramm: Zeit nach rechts, Frequenz nach oben (bis maxHz), Farbe = Pegel */
export function SpectroCanvas({ spec, maxHz, label }: { spec: Spectrogram; maxHz: number; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const bins = Math.min(spec.bins, Math.ceil(maxHz / spec.binHz))
    const w = spec.frames
    const h = 220
    c.width = w
    c.height = h
    const phos = getComputedStyle(c).getPropertyValue('--phos').trim() || '#4cc9f0'
    const [pr, pg, pb] = hexRgb(phos)
    const img = ctx.createImageData(w, h)
    for (let y = 0; y < h; y++) {
      const b = Math.floor(((h - 1 - y) / h) * bins)
      for (let x = 0; x < w; x++) {
        const db = spec.data[x * spec.bins + b]
        const v = Math.max(0, Math.min(1, (db + 75) / 75)) ** 1.6
        const i = (y * w + x) * 4
        // dunkel → Leuchtfarbe → weiss
        const hot = Math.max(0, v - 0.75) * 4
        img.data[i] = 4 + v * pr + hot * (255 - pr) * 0.8
        img.data[i + 1] = 8 + v * pg + hot * (255 - pg) * 0.8
        img.data[i + 2] = 11 + v * pb + hot * (255 - pb) * 0.8
        img.data[i + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
  }, [spec, maxHz])
  return (
    <figure className="display spectro" aria-label={label}>
      <canvas ref={ref} className="spectro__canvas" role="img" aria-label={label} />
      <div className="spectro__axis dtag" aria-hidden="true">
        <span>{Math.round(maxHz / 1000)} kHz</span>
        <span>0</span>
      </div>
    </figure>
  )
}

function hexRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim())
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [76, 201, 240]
}
