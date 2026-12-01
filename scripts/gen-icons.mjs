// Erzeugt App-Icons und iOS-Splashscreens aus einer SVG-Vorlage.
// Nutzt Playwright (Chromium), lokal oder global installiert.
// Aufruf: npm run icons  (bei globalem Playwright: NODE_PATH=$(npm root -g) npm run icons)
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')

const ACCENT = '#3B5BDB'
const BG = { light: '#F7F7F8', dark: '#09090B' }

// "C" als Bogen, unabhängig von Schriften
const mark = (size, { radius = 0.22, scale = 1 } = {}) => {
  const r = 120 * scale
  const c = 256
  const o = r * Math.SQRT1_2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${512 * radius}" fill="${ACCENT}"/>
  <path d="M${c + o} ${c - o} A${r} ${r} 0 1 0 ${c + o} ${c + o}" fill="none" stroke="#fff" stroke-width="${56 * scale}" stroke-linecap="round"/>
</svg>`
}

// iPhone-Bildschirme (CSS-Punkte, Pixelfaktor), nur Hochformat
export const SPLASH = [
  [375, 667, 2], [375, 812, 3], [414, 896, 2], [414, 896, 3], [390, 844, 3], [393, 852, 3],
  [402, 874, 3], [420, 912, 3], [428, 926, 3], [430, 932, 3], [440, 956, 3],
]

const out = 'public'
mkdirSync(`${out}/splash`, { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage()

async function shot(html, w, h, file, transparent = false) {
  await page.setViewportSize({ width: w, height: h })
  await page.setContent(`<html><body style="margin:0;background:transparent">${html}</body></html>`)
  await page.screenshot({ path: file, omitBackground: transparent })
}

await shot(mark(192), 192, 192, `${out}/icon-192.png`, true)
await shot(mark(512), 512, 512, `${out}/icon-512.png`, true)
await shot(mark(512, { radius: 0, scale: 0.8 }), 512, 512, `${out}/icon-maskable-512.png`)
await shot(mark(180, { radius: 0 }), 180, 180, `${out}/apple-touch-icon.png`)

const links = []
for (const [w, h, dpr] of SPLASH) {
  for (const theme of ['light', 'dark']) {
    const W = w * dpr
    const H = h * dpr
    const icon = Math.round(W * 0.26)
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
