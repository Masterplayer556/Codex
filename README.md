# Codex

Decoder, Umrechner und Rechner in einer Web-App (PWA), gebaut fürs iPhone. Läuft offline, auf Deutsch und Englisch, hell und dunkel.

**Live:** https://masterplayer556.github.io/Codex/

## Stand

| Etappe | Inhalt | Status |
|---|---|---|
| 1 | Grundgerüst: PWA, Navigation, Startseite, Einstellungen, CI/Deploy | ✅ |
| 2 | Decoder: Caesar, Vigenère, Pigpen | ✅ |
| 3 | Morse, Zahlensysteme, wissenschaftlicher Rechner | ✅ |
| 4 | Automatische Erkennung, Gast-Modus | ✅ |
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
| `node scripts/build-lang-stats.mjs <de> <en>` | Sprachstatistik (Buchstaben/Paare DE/EN) aus Textordnern neu berechnen |

## Technik

- **Vite + React + TypeScript**, eigener kleiner Hash-Router (`#/decoder/caesar`), damit GitHub Pages bei Reload kein 404 liefert.
- **vite-plugin-pwa** (Workbox) für Offline und Installation. Neue Versionen werden angekündigt, nicht automatisch neu geladen.
- `base: './'` (relative Pfade): Die App läuft unter jedem Pfad, also auch später auf dem Raspberry Pi ohne Anpassung.
- Schriften selbst gehostet über `@fontsource`, Icons von `lucide-react`.
- Alles ausser der Startseite wird per Lazy Loading erst bei Bedarf geladen.

Struktur:

```
src/
  calc/         Rechenkern (math.js), Zahlenformat, exakte Form (nerdamer)
  ciphers/      Verfahren als reine Funktionen (Caesar, Vigenère, Pigpen …)
  detect/       Automatische Erkennung (Statistik, erweiterbar um weitere Stufen)
  history/      Verlauf (IndexedDB, Format wie Supabase-Tabelle codex_history)
  converters/   Umrechner (Morse inkl. Ton, Zahlensysteme …)
  lang/         Sprachmodell DE/EN (Buchstaben- und Paarhäufigkeiten) für Knacken und Erkennung
  workers/      Web Worker für schwere Berechnungen (z. B. Vigenère knacken)
  components/   Icon-Leiste, Seitenmenü, Segment-Umschalter …
  i18n/         Texte DE/EN
  lib/          Router, Speicher-Helfer
  pages/        Seiten
  settings/     Einstellungen (localStorage)
  styles/       Design-Tokens und Styles (siehe docs/DESIGN.md)
  tools/        Tool-Verzeichnis, Tool-Suche und Tool-Seiten
```

### Rechner

- **math.js** rechnet (Dezimal, komplex; später Matrizen, Einheiten, Statistik). Winkel in Grad sind Standard; `log` = Basis 10, `ln` = natürlich.
- **nerdamer** liefert die exakte Form (z. B. `√2/2`). Es wird erst geladen, wenn «Exakt anzeigen» aktiv ist. Jede exakte Form wird mit dem Dezimalwert gegengeprüft; gibt es keine schöne Form (z. B. `sin(1)`), steht «Keine exakte Form».
- Anzeige: 10 signifikante Stellen, Dezimalpunkt, Tausendertrennung `1'000'000`.

### Automatische Erkennung

Startet auf der Startseite erst mit dem Such-Knopf und läuft im Web Worker. Jede Deutung *h* der Eingabe *x* (Klartext, Caesar je Verschiebung, Vigenère, Base64, Hex, Binär, Zeichencodes, A1Z26, Morse, Zahl) bekommt

```
log P(x | h) + log P(h)
```

- `P(h)`: feste Ausgangschance je Verfahren (`PRIORS` in `src/detect/detect.ts`, Summe 100 %), bei Schlüsseln geteilt durch die Zahl möglicher Schlüssel (Caesar 1/25, Vigenère 26^−L).
- `P(x | h)`: Wahrscheinlichkeit des entschlüsselten Textes unter dem Sprachmodell DE/EN. Jedes Zeichen zählt (Buchstaben über Buchstabenpaare, dazu Leerzeichen, Satzzeichen, Ziffern), damit Ergebnisse unterschiedlicher Länge vergleichbar sind.
- Prozent = Softmax über alle Deutungen.

Weitere Stufen (z. B. ein Mini-LLM) hängen sich über `DetectStage` an und dürfen die Bewertung der Kandidaten anpassen.

### Knacken und Prozentwerte

Ein Kandidat (z. B. Caesar-Verschiebung 3) bekommt eine Log-Wahrscheinlichkeit nach einem Buchstabenpaar-Modell für Deutsch und Englisch (aus je 20 Wikipedia-Artikeln, nur aggregierte Zahlen). Die Prozentwerte sind die daraus berechneten Wahrscheinlichkeiten (Softmax, gleiche Ausgangschance für alle Kandidaten). Bei Vigenère kostet jeder Schlüsselbuchstabe zusätzlich ln(Alphabetgrösse), damit längere Schlüssel nicht automatisch gewinnen.

## Deploy

GitHub Actions (`.github/workflows/ci.yml`) läuft bei jedem Push: Typecheck, Lint, Tests, Build. Auf `main` folgt danach das Deploy auf GitHub Pages. Ein roter Schritt stoppt das Deploy.

Einmalig im Repo einstellen:

1. **Settings → Pages → Source: GitHub Actions**
2. **Settings → Secrets and variables → Actions → New repository secret**:
   - `VITE_SUPABASE_URL` = `https://vvgvlrwhnirooxoukbze.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = der Publishable Key (`sb_publishable_…`) aus Supabase → Project Settings → API Keys

## Gast-Modus und Verlauf

Die App läuft komplett ohne Login. Ist in den Einstellungen «Verlauf speichern (Gast)» an, wird die Arbeit in den Tools automatisch lokal in IndexedDB gespeichert (ein Eintrag pro Besuch und Modus, aktualisiert beim Weitertippen). Jeder Eintrag lässt sich mit Eingabe und Einstellungen wieder öffnen. Ab Etappe 5 kommt der Sync ins Konto dazu.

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
