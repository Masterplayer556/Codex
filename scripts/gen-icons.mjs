// Erzeugt App-Icons, Favicon und iOS-Splashscreens aus der Bildmarke «Morse-Ring».
// Nutzt Playwright (Chromium), lokal oder global installiert; Node ≥ 22.18 (liest die .ts-Geometrie direkt).
// Aufruf: npm run icons  (bei globalem Playwright: NODE_PATH=$(npm root -g) npm run icons)
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { morseRing } from '../src/brand/morseRing.ts'

const { chromium } = createRequire(import.meta.url)('playwright')

// Farbwelt «Skriptorium»: Buchdeckel aus dunklem Leder, Goldprägung, C in Zinnober
const C = { bg: '#1A130D', bg2: '#3D2B1D', gold: '#D9B25A', track: '#3A2D22', red: '#EE6A43' }
const BG = { light: '#ECE3CF', dark: '#14110D' }
const ring = morseRing()

/** Bildmarke im 120er-Raster; radius = Eckenrundung (Anteil), scale = Grösse der Marke (für maskierbare Icons) */
const mark = (size, { radius = 0.225, scale = 1, glow = false } = {}) => {
  const t = (60 * (1 - scale)).toFixed(2)
  const g = glow ? 'filter="url(#glow)"' : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 120 120">
  <defs>
    <radialGradient id="bg" cx="30%" cy="22%" r="85%"><stop offset="0" stop-color="${C.bg2}"/><stop offset="1" stop-color="${C.bg}"/></radialGradient>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <rect width="120" height="120" rx="${120 * radius}" fill="url(#bg)"/>
  ${radius ? `<rect x="6.5" y="6.5" width="107" height="107" rx="${120 * radius - 6}" fill="none" stroke="${C.gold}" stroke-opacity="0.38" stroke-width="1" stroke-dasharray="2.2 1.6"/>` : ''}
  <g transform="translate(${t} ${t}) scale(${scale})">
    <path d="${ring.track}" fill="none" stroke="${C.track}" stroke-width="${ring.sw}" stroke-linecap="round"/>
    ${ring.dashes.map((d) => `<path d="${d}" fill="none" stroke="${C.gold}" stroke-width="${ring.sw}" stroke-linecap="round"/>`).join('')}
    ${ring.dots.map((c) => `<circle cx="${c.x}" cy="${c.y}" r="${c.r}" fill="${C.gold}"/>`).join('')}
    <circle cx="60" cy="60" r="22" fill="${C.red}" fill-opacity="0.1"/>
    <g ${g}>
      <path d="${ring.inner}" fill="none" stroke="${C.red}" stroke-width="8" stroke-linecap="round"/>
      <rect x="${ring.cursor.x}" y="${ring.cursor.y}" width="${ring.cursor.w}" height="${ring.cursor.h}" rx="1" fill="${C.red}"/>
    </g>
  </g>
</svg>`
}

// iPhone-Bildschirme (CSS-Punkte, Pixelfaktor), nur Hochformat
export const SPLASH = [
  [375, 667, 2], [375, 812, 3], [414, 896, 2], [414, 896, 3], [390, 844, 3], [393, 852, 3],
  [402, 874, 3], [420, 912, 3], [428, 926, 3], [430, 932, 3], [440, 956, 3],
]

const out = 'public'
mkdirSync(`${out}/splash`, { recursive: true })
writeFileSync(`${out}/favicon.svg`, mark(512).replace(/\n\s*/g, ''))

const browser = await chromium.launch()
const page = await browser.newPage()

async function shot(html, w, h, file, transparent = false) {
  await page.setViewportSize({ width: w, height: h })
  await page.setContent(`<html><body style="margin:0;background:transparent">${html}</body></html>`)
  await page.screenshot({ path: file, omitBackground: transparent })
}

await shot(mark(192), 192, 192, `${out}/icon-192.png`, true)
await shot(mark(512), 512, 512, `${out}/icon-512.png`, true)
await shot(mark(512, { radius: 0, scale: 0.78 }), 512, 512, `${out}/icon-maskable-512.png`)
await shot(mark(180, { radius: 0 }), 180, 180, `${out}/apple-touch-icon.png`)

const links = []
for (const [w, h, dpr] of SPLASH) {
  for (const theme of ['light', 'dark']) {
    const W = w * dpr
    const H = h * dpr
    const icon = Math.round(W * 0.28)
    const html = `<div style="width:${W}px;height:${H}px;background:${BG[theme]};display:flex;align-items:center;justify-content:center">${mark(icon)}</div>`
    const name = `splash/splash-${W}x${H}-${theme}.png`
    await shot(html, W, H, `${out}/${name}`)
    links.push(
      `<link rel="apple-touch-startup-image" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait) and (prefers-color-scheme: ${theme})" href="${name}" />`,
    )
  }
}
await browser.close()
console.log(links.join('\n'))
