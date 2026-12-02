// Browser-Teil der Pigpen-Bildfunktionen: Foto laden und Symbole als PNG ausgeben.
import type { PigpenToken } from '../../ciphers/pigpen'
import { glyphGeometry } from '../../ciphers/pigpenGeometry'
import type { GrayImage } from '../../ciphers/pigpenVision'

/** Foto laden (EXIF-Drehung beachtet), auf höchstens maxDim Pixel verkleinern, in Graustufen umrechnen. */
export async function loadGray(file: Blob, maxDim = 1000): Promise<{ gray: GrayImage; url: string }> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height))
  const w = Math.max(1, Math.round(bmp.width * scale))
  const h = Math.max(1, Math.round(bmp.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(bmp, 0, 0, w, h)
  bmp.close()
  const rgba = ctx.getImageData(0, 0, w, h).data
  const data = new Uint8Array(w * h)
  for (let i = 0; i < data.length; i++) data[i] = (rgba[i * 4] * 299 + rgba[i * 4 + 1] * 587 + rgba[i * 4 + 2] * 114) / 1000
  return { gray: { width: w, height: h, data }, url: canvas.toDataURL('image/jpeg', 0.8) }
}

/** Graubild als Vorschau (für entzerrte Fotos) */
export function grayToUrl(gray: GrayImage): string {
  const canvas = document.createElement('canvas')
  canvas.width = gray.width
  canvas.height = gray.height
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(gray.width, gray.height)
  for (let i = 0; i < gray.data.length; i++) {
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = gray.data[i]
    img.data[i * 4 + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  return canvas.toDataURL('image/jpeg', 0.8)
}

const PAPER = '#F1E6CF'
const INK = '#2A2116'

/** Symbole wie auf dem Papierstreifen als PNG (Wortumbruch bei maxWidth). */
export function tokensToPng(tokens: PigpenToken[], glyph = 56, maxWidth = 960): Promise<Blob> {
  const gap = glyph * 0.18
  const wordGap = glyph * 0.6
  const pad = glyph * 0.5
  const words: PigpenToken[][] = [[]]
  for (const t of tokens) {
    if (t.kind === 'char' && /\s/.test(t.ch)) words.push([])
    else words[words.length - 1].push(t)
  }
  const wordW = (w: PigpenToken[]) => w.length * glyph + Math.max(0, w.length - 1) * gap
  const lines: PigpenToken[][][] = [[]]
  let lineW = 0
  for (const w of words.filter((x) => x.length)) {
    const add = (lineW ? wordGap : 0) + wordW(w)
    if (lineW && lineW + add > maxWidth - 2 * pad) {
      lines.push([w])
      lineW = wordW(w)
    } else {
      lines[lines.length - 1].push(w)
      lineW += add
    }
  }
  const width = Math.ceil(Math.min(maxWidth, Math.max(...lines.map((l) => l.reduce((s, w, i) => s + wordW(w) + (i ? wordGap : 0), 0))) + 2 * pad))
  const lineH = glyph * 1.35
  const height = Math.ceil(lines.length * lineH - (lineH - glyph) + 2 * pad)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, width, height)
  ctx.strokeStyle = INK
  ctx.fillStyle = INK
  ctx.lineWidth = glyph / 12
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `600 ${Math.round(glyph * 0.6)}px "JetBrains Mono", monospace`
  const s = glyph / 24
  lines.forEach((line, li) => {
    let x = pad
    const y = pad + li * lineH
    line.forEach((word, wi) => {
      if (wi) x += wordGap
      word.forEach((t, k) => {
        if (k) x += gap
        if (t.kind === 'symbol') {
          const g = glyphGeometry(t.code)
          if (g) {
            ctx.beginPath()
            for (const l of g.lines) l.forEach((p, i) => (i ? ctx.lineTo(x + p[0] * s, y + p[1] * s) : ctx.moveTo(x + p[0] * s, y + p[1] * s)))
            ctx.stroke()
            if (g.dot) {
              ctx.beginPath()
              ctx.arc(x + g.dot[0] * s, y + g.dot[1] * s, 1.9 * s, 0, Math.PI * 2)
              ctx.fill()
            }
          }
        } else ctx.fillText(t.ch, x + glyph / 2, y + glyph / 2)
        x += glyph
      })
    })
  })
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png'))
}

/** PNG in die Zwischenablage; geht das nicht (älteres iOS), wird geteilt oder heruntergeladen. */
export async function copyOrSaveImage(blob: Blob, name = 'pigpen.png'): Promise<'copied' | 'shared' | 'saved'> {
  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      return 'copied'
    }
  } catch {
    /* weiter mit Teilen/Speichern */
  }
  const file = new File([blob], name, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] })
    return 'shared'
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  return 'saved'
}
