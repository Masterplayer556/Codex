// Ein Test über alle Tools: Verzeichnis, Seiten, Texte, Symbole und Werkbank passen zusammen.
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from '../App'
import { de } from '../i18n/de'
import { en } from '../i18n/en'
import { SettingsProvider } from '../settings/SettingsContext'
import { OPS } from '../workbench/ops'
import { TOOL_PAGES } from './pages'
import { AREAS, TOOLS } from './registry'

describe('Tool-Verzeichnis', () => {
  it('IDs sind eindeutig, Pfade passen zum Bereich', () => {
    expect(new Set(TOOLS.map((t) => t.id)).size).toBe(TOOLS.length)
    for (const t of TOOLS) {
      expect(AREAS.some((a) => a.id === t.area), t.id).toBe(true)
      expect(t.path, t.id).toBe(t.area === 'workbench' ? '/workbench' : `/${t.area}/${t.id}`)
    }
  })

  it('jedes Tool hat eine Seite, ein Symbol und Namen in beiden Sprachen – und umgekehrt', () => {
    for (const t of TOOLS) {
      expect(TOOL_PAGES[t.id], `Seite ${t.id}`).toBeTruthy()
      expect(t.icon, `Symbol ${t.id}`).toBeTruthy()
      expect(de[t.name]?.trim(), `de ${t.name}`).toBeTruthy()
      expect(en[t.name]?.trim(), `en ${t.name}`).toBeTruthy()
      expect(t.keywords.length, `Suchbegriffe ${t.id}`).toBeGreaterThan(1)
    }
    for (const id of Object.keys(TOOL_PAGES)) expect(TOOLS.some((t) => t.id === id), `Seite ohne Eintrag: ${id}`).toBe(true)
  })

  it('Werkbank-Verfahren: eindeutig, benannt, Standardwerte nur für vorhandene Felder', () => {
    expect(new Set(OPS.map((o) => o.id)).size).toBe(OPS.length)
    for (const o of OPS) {
      expect(de[o.name], o.name).toBeTruthy()
      expect(en[o.name], o.name).toBeTruthy()
      for (const k of Object.keys(o.defaults)) expect(o.fields.some((f) => f.key === k), `${o.id}.${k}`).toBe(true)
    }
  })
})

describe('Alle Tool-Seiten öffnen sich', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('codex.settings', JSON.stringify({ lang: 'de' }))
  })
  afterEach(cleanup)

  for (const t of TOOLS) {
    it(`${t.id}`, async () => {
      window.location.hash = `#${t.path}`
      render(
        <SettingsProvider>
          <App />
        </SettingsProvider>,
      )
      await act(async () => {})
      // Rechner-Modi teilen sich die Überschrift «Rechner»
      const title = t.area === 'calc' ? de['nav.calc'] : de[t.name]
      expect(await screen.findByRole('heading', { level: 1, name: title }, { timeout: 10000 })).toBeTruthy()
    }, 20000)
  }
})
