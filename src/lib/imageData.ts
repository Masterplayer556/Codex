// Bilder als Pixel laden und wieder als PNG speichern (für Bild-Steganografie und QR).
export interface Pixels {
  width: number
  height: number
  data: Uint8ClampedArray
}

export class ImageTooLarge extends Error {}

/** Bild in Originalgrösse laden (keine Skalierung, damit versteckte Bits erhalten bleiben). maxDim → verkleinern statt Fehler */
export async function loadPixels(file: Blob, o: { maxPixels?: number; maxDim?: number } = {}): Promise<Pixels> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  let w = bmp.width
  let h = bmp.height
  if (o.maxDim && Math.max(w, h) > o.maxDim) {
    const s = o.maxDim / Math.max(w, h)
    w = Math.max(1, Math.round(w * s))
    h = Math.max(1, Math.round(h * s))
  }
  if (o.maxPixels && w * h > o.maxPixels) {
    bmp.close()
    throw new ImageTooLarge()
  }
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(bmp, 0, 0, w, h)
  bmp.close()
  return { width: w, height: h, data: ctx.getImageData(0, 0, w, h).data }
}

function toCanvas(p: Pixels): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = p.width
  canvas.height = p.height
  canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(p.data), p.width, p.height), 0, 0)
  return canvas
}

export function pixelsToPng(p: Pixels): Promise<Blob> {
  return new Promise((resolve, reject) => toCanvas(p).toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png'))
}

export const pixelsToUrl = (p: Pixels) => toCanvas(p).toDataURL('image/png')
