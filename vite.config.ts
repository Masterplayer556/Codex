import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import type { Plugin } from 'vite'
import { loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

/**
 * Content-Security-Policy als <meta> (GitHub Pages kann keine eigenen Header senden), nur im Build:
 * Skripte nur von hier (plus Hash des kleinen Theme-Skripts), Verbindungen nur zu Supabase.
 * Eine künftige XSS-Lücke könnte so weder fremden Code laden noch das Login-Token wegschicken.
 */
function csp(): Plugin {
  return {
    name: 'codex-csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const env = loadEnv(ctx.server?.config.mode ?? 'production', process.cwd(), 'VITE_')
        const supa = env.VITE_SUPABASE_URL ? new URL(env.VITE_SUPABASE_URL) : null
        const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`)
        const policy = [
          "default-src 'self'",
          `script-src 'self' 'wasm-unsafe-eval' ${hashes.join(' ')}`,
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob:",
          "media-src 'self' blob: mediastream:",
          "font-src 'self'",
          "worker-src 'self' blob:",
          `connect-src 'self'${supa ? ` ${supa.origin} wss://${supa.host}` : ''}`,
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
        ].join('; ')
        return html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`)
      },
    },
  }
}

// base './' = relative Pfade: läuft unter /codex/, /Codex/ und später auf dem Pi ohne Anpassung.
export default defineConfig({
  base: './',
  // ES-Module im Worker: math.js/nerdamer werden dort erst bei Bedarf nachgeladen
  worker: { format: 'es' },
  plugins: [
    react(),
    csp(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Codex',
        short_name: 'Codex',
        description: 'Decoder, Umrechner und Rechner in einer App',
        lang: 'de',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0B1220',
        theme_color: '#0B1220',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2,bin}', 'icon-*.png', 'apple-touch-icon.png'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    // Der Erkennungs-Benchmark (*.bench-test.ts, ~1 min) läuft separat: npm run bench:detect
    include: process.env.CODEX_BENCH ? ['src/**/*.bench-test.ts'] : ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test-setup.ts'],
  },
})
