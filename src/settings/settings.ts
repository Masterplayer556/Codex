import { readJson } from '../lib/storage'

export type Lang = 'de' | 'en'
export type Theme = 'auto' | 'light' | 'dark'
export type AngleUnit = 'deg' | 'rad'
export type UmlautMode = 'without' | 'with'

export interface Settings {
  lang: Lang
  theme: Theme
  angle: AngleUnit
  morseWpm: number
  morseTone: number
  umlautMode: UmlautMode
  guestSaveHistory: boolean
  /** Rechner: exakte Ergebnisse (Brüche, Wurzeln) zusätzlich zeigen */
  calcExact: boolean
}

export const SETTINGS_KEY = 'codex.settings'

export function defaultLang(languages: readonly string[] = typeof navigator === 'undefined' ? [] : navigator.languages): Lang {
  const first = (languages[0] ?? 'de').toLowerCase()
  return first.startsWith('en') ? 'en' : 'de'
}

export function defaultSettings(): Settings {
  return {
    lang: defaultLang(),
    theme: 'auto',
    angle: 'deg',
    morseWpm: 20,
    morseTone: 600,
    umlautMode: 'without',
    guestSaveHistory: false,
    calcExact: false,
  }
}

/**
 * Gespeicherte Einstellungen lesen. «Exakt» im Rechner lag früher nur auf dem Gerät (codex.calc) – seit es
 * eine Einstellung ist (und damit im Konto gesichert), wird der alte Wert einmal übernommen.
 */
export function loadSettings(): Settings {
  const settings = readJson(SETTINGS_KEY, defaultSettings())
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Record<string, unknown>
    if (!('calcExact' in raw)) {
      const calc = JSON.parse(localStorage.getItem('codex.calc') ?? '{}') as { exact?: unknown }
      if (calc.exact === true) settings.calcExact = true
    }
  } catch {
    /* Standard behalten */
  }
  return settings
}

const THEME_BG = { light: '#ECE3CF', dark: '#14110D' } as const

export function applyDocumentSettings(s: Pick<Settings, 'theme' | 'lang'>): void {
  const root = document.documentElement
  if (s.theme === 'auto') delete root.dataset.theme
  else root.dataset.theme = s.theme
  root.lang = s.lang
  // Statusleisten-Farbe an manuelle Wahl anpassen
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
    const own = m.media.includes('dark') ? THEME_BG.dark : THEME_BG.light
    m.content = s.theme === 'auto' ? own : THEME_BG[s.theme]
  })
}

/** Gemeinsame Grenzen für Morse-Tempo und Tonhöhe (Einstellungen, Morse-Seite, URL) */
export const MORSE_WPM = { min: 5, max: 50 } as const
export const MORSE_TONE = { min: 200, max: 1500 } as const
export const clampTo = (v: number, r: { min: number; max: number }, fallback: number) =>
  Number.isFinite(v) && v > 0 ? Math.min(r.max, Math.max(r.min, Math.round(v))) : fallback
