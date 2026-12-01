# Codex

Decoder, Umrechner und Rechner in einer Web-App (PWA), gebaut fürs iPhone. Läuft offline, auf Deutsch und Englisch, hell und dunkel.

**Live:** https://masterplayer556.github.io/Codex/

## Stand

| Etappe | Inhalt | Status |
|---|---|---|
| 1 | Grundgerüst: PWA, Navigation, Startseite, Einstellungen, CI/Deploy | ✅ |
| 2 | Decoder: Caesar, Vigenère, Pigpen | offen |
| 3 | Morse, Zahlensysteme, wissenschaftlicher Rechner | offen |
| 4 | Automatische Erkennung, Gast-Modus | offen |
| 5 | Konto und Verlauf (Supabase) | offen |
| 6 | Werkbank, weitere Umrechner | offen |
| 7 | Rechner komplett | offen |
| 8 | Abschluss | offen |

## Lokal starten

Voraussetzung: Node.js 22 (siehe `.nvmrc`).

```bash
npm install
cp .env.example .env.local   # Supabase-Werte eintragen (ab Etappe 5 nötig)
npm run dev                  # http://localhost:5173
```

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklungsserver |
| `npm run typecheck` | TypeScript prüfen |
| `npm run lint` | Lint (oxlint) |
| `npm test` | Tests (Vitest) |
| `npm run build` | Produktions-Build nach `dist/` |
| `npm run preview` | Build lokal ansehen |
| `npm run icons` | App-Icons und iOS-Splashscreens neu erzeugen (braucht Playwright) |

## Technik

- **Vite + React + TypeScript**, eigener kleiner Hash-Router (`#/decoder/caesar`), damit GitHub Pages bei Reload kein 404 liefert.
- **vite-plugin-pwa** (Workbox) für Offline und Installation. Neue Versionen werden angekündigt, nicht automatisch neu geladen.
- `base: './'` (relative Pfade): Die App läuft unter jedem Pfad, also auch später auf dem Raspberry Pi ohne Anpassung.
- Schriften selbst gehostet über `@fontsource`, Icons von `lucide-react`.
- Alles ausser der Startseite wird per Lazy Loading erst bei Bedarf geladen.

Struktur:

```
src/
  components/   Icon-Leiste, Seitenmenü, Segment-Umschalter …
  i18n/         Texte DE/EN
  lib/          Router, Speicher-Helfer
  pages/        Seiten
  settings/     Einstellungen (localStorage)
  styles/       Design-Tokens und Styles (siehe docs/DESIGN.md)
  tools/        Tool-Verzeichnis und Tool-Suche
```

## Deploy

GitHub Actions (`.github/workflows/ci.yml`) läuft bei jedem Push: Typecheck, Lint, Tests, Build. Auf `main` folgt danach das Deploy auf GitHub Pages. Ein roter Schritt stoppt das Deploy.

Einmalig im Repo einstellen:

1. **Settings → Pages → Source: GitHub Actions**
2. **Settings → Secrets and variables → Actions → New repository secret**:
   - `VITE_SUPABASE_URL` = `https://vvgvlrwhnirooxoukbze.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = der Publishable Key (`sb_publishable_…`) aus Supabase → Project Settings → API Keys

## Supabase

Das Projekt wird mit anderen Apps geteilt. Darum gilt:

- Alle Tabellen von Codex beginnen mit `codex_`.
- Row Level Security auf allen Tabellen. Der Publishable Key ist im Build sichtbar, das ist okay, solange RLS dicht ist.
- Migrationen liegen unter `supabase/migrations/` (ab Etappe 5).
- Auth: E-Mail/Passwort und Anonymous Sign-Ins aktiv; Redirect URL `https://masterplayer556.github.io/codex/**`.

Für den späteren Umzug auf ein selbst gehostetes Supabase ändern nur die zwei `VITE_SUPABASE_*`-Werte.

## Dokumentation

- [Design-System](docs/DESIGN.md)
- [Roadmap](docs/ROADMAP.md)
