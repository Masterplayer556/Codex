# Codex

Decoder, Umrechner und Rechner in einer Web-App (PWA), gebaut fürs iPhone. Läuft offline, auf Deutsch und Englisch, hell und dunkel.

**Live:** https://masterplayer556.github.io/Codex/ (auf dem iPhone in Safari öffnen → Teilen → «Zum Home-Bildschirm»)

## Funktionen

| Bereich | Tools |
|---|---|
| **Decoder** | Caesar (Walze), Vigenère (klassisch, Autokey, Beaufort; alle drei knacken), Pigpen (2 Varianten, Symbol-Tastatur, Foto-Erkennung mit Geradeziehen und Ecken-Entzerrung, Code einfügen, als Bild kopieren), A1Z26 (3 Varianten), Atbash, Gartenzaun/Rail Fence (mit Versatz; knacken), Playfair (knacken), Enigma I/M3 (Walzenfenster, Lampenfeld, Steckerbrett; knacken als vereinfachte Turing-Bombe), Affine Chiffre (knacken), Bacon, Polybios/Klopfcode, Spaltentransposition, ROT47/ROT18, Bifid (knacken), Trifid, ADFGVX/ADFGX, Vierquadrat (knacken), Nihilisten-Chiffre, allgemeine Substitution (knacken, Zuordnung von Hand nachbessern), Wortmuster & Anagramme, Symbol-Alphabete (Rosenkreuzer, Maya-Zahlen). Schlüsselwort per Wörterbuch raten bei Vigenère, Playfair und Bifid. Jede Chiffre mit kurzer Erklärung unter dem Titel |
| **Umrechner** | Morse (Text, Ton, Licht, Tippen, Mikrofon, Audiodatei auch unter Musik, eigene Zeichen wie 0/1), Zahlensysteme, Text ↔ ASCII/Unicode, Base64, Base32, URL-Encoding, römische Zahlen, Einheiten, Braille, Buchstabiertafel (NATO, DIN 5009), Hash & Prüfsumme (SHA-256, SHA-1, MD5, CRC32), Zeitstempel, Spektrogramm (Text in Audio verstecken und finden, Live-Ansicht), Zahlwörter (DE/EN), Farben (HEX, RGB, HSL, HSV, CMYK, Namen), Text-Statistik (inkl. Koinzidenzindex), Handy-Tastatur (T9 mit Wörterbuch und Satzzusammenhang per Mini-LLM, Mehrfach tippen), Winkeralphabet (Semaphor), Bild-Steganografie (LSB, Bitebenen), QR-Code (erstellen, mit Kamera oder aus Bild lesen), Koordinaten (DD, DMM/Geocaching, DMS, LV95, LV03, UTM; Formel mit Variablen, Wegpunkt-Projektion, Kreuzpeilung, Entfernung und Richtung) |
| **Rechner** | Wissenschaftlich (inkl. «Exakt anzeigen»), Programmierer, Graph (mit Nullstellen, Hoch-/Tiefpunkten, Schnittpunkten, Wertetabelle), Erweitert (Gleichungen, Analysis, Matrizen, komplexe Zahlen, Statistik, Primfaktoren, Einheiten) |
| **Werkbank** | Ketten aus allen Verfahren mit Zwischenergebnissen, Schritte per Ziehen ordnen, Rezepte |
| **Startseite** | Tool-Suche, automatische Erkennung mit Prozentwerten (Statistik + Mini-LLM, auch Ketten wie Base64 → Caesar), Chiffre-Fingerabdruck, Verlauf |
| **Mehr** | Alle Tools mit Filter, zuletzt benutzt, Fall-Notizbuch je Rätsel/Geocache (Notizen, Variablen, Ergebnisse) |
| **Konto** | Login mit Passwort oder Face ID (Passkeys), Gast-Modus mit geteiltem Gast-Verlauf, Hauptkonto sieht alle Verläufe, Offline-Sync |

Alle Umlaut-Chiffren haben den Schalter «ohne (oe, ss)» / «mit (ö, ß)»; Caesar und Vigenère zusätzlich ein eigenes Alphabet.

## Stand

| Etappe | Inhalt | Status |
|---|---|---|
| 1 | Grundgerüst: PWA, Navigation, Startseite, Einstellungen, CI/Deploy | ✅ |
| 2 | Decoder: Caesar, Vigenère, Pigpen | ✅ |
| 3 | Morse, Zahlensysteme, wissenschaftlicher Rechner | ✅ |
| 4 | Automatische Erkennung, Gast-Modus | ✅ |
| 5 | Konto und Verlauf (Supabase) | ✅ |
| 6 | Werkbank, weitere Umrechner | ✅ |
| 7 | Rechner komplett | ✅ |
| 8 | Abschluss: Lighthouse, Doku | ✅ |
| V2 | Design «Mechanik × Signal», Glas-Navigation, App-Icon Morse-Ring | ✅ |
| V2.1 | Roadmap-Paket: neue Chiffren, Erklärungen, Pigpen-Foto, Graph-Punkte, Face ID, Gast-Aufräumen | ✅ |
| V2.2 | Mini-LLM, Spektrogramm, 10 weitere Tools | ✅ |
| V2.3 | Knacken (Playfair, Autokey, Beaufort, Enigma), Mini-LLM mit Alltagssätzen, 13 weitere Tools, Morse in Musik, Live-Spektrogramm, Pigpen-Foto entzerren | ✅ |
| V2.4 | Playfair auch Englisch (Statistik je Sprache), Substitution knacken, Koordinaten, T9 mit Satzzusammenhang | ✅ |
| V2.5 | Prüfung (25 Fehler behoben), Mehr-Tab, Fall-Notizbuch, Ketten-Erkennung, neue Tools und Knacker, CI mit Benchmark, E2E, RLS-Tests, Budget, Lighthouse | ✅ |
| V3 | Design «Skriptorium»: Pergament, Pigmente, Schiefer-Anzeigen, Leder-Leiste mit Lesebändchen, Siegel-Suche, Titelblatt, Inhaltsverzeichnis mit Kostproben, neues App-Icon | ✅ |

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
| `npm run bench:detect` | Erkennungs-Benchmark (218 Fälle, mit und ohne Mini-LLM) |
| `npm run e2e` | End-to-End-Tests (Playwright, nach `npm run build`; Chromium und WebKit) |
| `npm run size` | Grössen-Budget des Builds prüfen |
| `DATABASE_URL=… supabase/tests/run.sh` | Zugriffsregeln (RLS) gegen eine leere Postgres-Datenbank prüfen, nie gegen das echte Projekt |
| `npm run build` | Produktions-Build nach `dist/` |
| `npm run preview` | Build lokal ansehen |
| `npm run icons` | App-Icons, Favicon und iOS-Startbilder aus der Bildmarke «Morse-Ring» erzeugen (braucht Playwright, Node ≥ 22.18) |
| `node scripts/build-lang-stats.mjs <de> <en>` | Sprachstatistik (Buchstaben/Paare DE/EN) aus Textordnern neu berechnen |

## Technik

- **Vite + React + TypeScript**, eigener kleiner Hash-Router (`#/decoder/caesar`), damit GitHub Pages bei Reload kein 404 liefert.
- **vite-plugin-pwa** (Workbox) für Offline und Installation. Neue Versionen werden angekündigt, nicht automatisch neu geladen.
- `base: './'` (relative Pfade): Die App läuft unter jedem Pfad, also auch später auf dem Raspberry Pi ohne Anpassung.
- Schriften selbst gehostet über `@fontsource`, Icons von `lucide-react`.
- QR-Codes: `uqr` (MIT) erzeugt, `jsQR` (Apache-2.0) liest; beide laden erst auf der QR-Seite. Die T9-Wortliste (10 000 Wörter) lädt erst beim Entschlüsseln.
- Alles ausser der Startseite wird per Lazy Loading erst bei Bedarf geladen.

Struktur:

```
src/
  calc/         Rechenkern (math.js), Zahlenformat, exakte Form (nerdamer)
  ciphers/      Verfahren als reine Funktionen (Caesar, Vigenère, Pigpen …)
  detect/       Automatische Erkennung (Statistik, erweiterbar um weitere Stufen)
  account/      Supabase-Client (lazy), Anmeldung, Gast-Sitzung, Einstellungen im Konto
  history/      Verlauf (IndexedDB) und Sync mit codex_history
  converters/   Umrechner (Morse inkl. Ton/Tippen/Mikrofon, Zahlensysteme, Base64, URL, Zeichencodes, Römisch, Einheiten)
  lang/         Sprachmodell DE/EN (Buchstaben- und Paarhäufigkeiten) für Knacken und Erkennung
  workbench/    Werkbank: alle Verfahren als Schritte, Ketten, Rezepte
  workers/      Web Worker für schwere Berechnungen (z. B. Vigenère knacken)
  components/   Leder-Leiste mit Lesebändchen, Logo, Walze, Segment-Umschalter …
  i18n/         Texte DE/EN
  lib/          Router, Speicher-Helfer
  pages/        Seiten
  settings/     Einstellungen (localStorage)
  styles/       Design-Tokens und Styles (siehe docs/DESIGN.md)
  tools/        Tool-Verzeichnis, Tool-Suche und Tool-Seiten
```

### Rechner

- **math.js** rechnet (Dezimal, komplex, Matrizen, Einheiten). Winkel in Grad sind Standard; `log` = Basis 10, `ln` = natürlich.
- **nerdamer** liefert die exakte Form (z. B. `√2/2`). Es wird erst geladen, wenn «Exakt anzeigen» aktiv ist. Jede exakte Form wird mit dem Dezimalwert gegengeprüft; gibt es keine schöne Form (z. B. `sin(1)`), steht «Keine exakte Form».
- Anzeige: 10 signifikante Stellen, Dezimalpunkt, Tausendertrennung `1'000'000`.
- **Programmierer:** eigener Rechenkern mit BigInt (`src/calc/programmer.ts`), Bitbreite 8/16/32/64, Zweierkomplement, Vorrang wie in C, Bits zum Antippen.
- **Graph:** bis 6 Funktionen auf einem Canvas, Verschieben mit einem Finger, Zoomen mit zwei Fingern (oder Mausrad), Polstellen werden erkannt, Antippen zeigt den Punkt.
- **Erweitert:** Gleichungen und Gleichungssysteme (nerdamer, sonst numerisch), Ableiten (math.js), Stammfunktion und bestimmtes Integral (exakt, wenn möglich, sonst Simpson), Matrizen, komplexe Zahlen (kartesisch und polar), Statistik (Quartile wie Excel QUARTILE.INC), Primfaktoren (Pollard-Rho bis 10³⁰), ggT/kgV, Rechnen mit Einheiten (`5 km/h to m/s`).

### Werkbank

Eingabe → beliebig viele Schritte → Ausgabe, live berechnet, jeder Schritt mit Zwischenergebnis. Alle Verfahren stehen in `src/workbench/ops.ts` (Einstellungen als Strings, damit sie in URL, Verlauf und Rezepte passen). «In Werkbank» auf den Tool-Seiten übernimmt Eingabe und Verfahren als ersten Schritt. Rezepte liegen lokal und im Konto (`codex_recipes`, nur eigenes Konto, keine Gäste).

### Morse tippen und hören

- **Tippen:** Kurz/lang wird an den eigenen Tipp-Dauern erkannt (zwei Gruppen, Grenze dazwischen); das Tempo kommt aus den Pausen innerhalb eines Buchstabens.
- **Hören:** Mikrofon → AudioWorklet (eigener Audio-Thread) misst per Goertzel-Algorithmus die Tonstärke für 400–1000 Hz in Blöcken von 512 Samples; die stärkste Frequenz wird automatisch gewählt (oder fest eingestellt). Eine Schwelle mit Rauschabstand und Hysterese erzeugt Ein/Aus, daraus erkennt derselbe Keyer wie beim Tippen die Zeichen.

### Morse in Audiodateien

Für Musik, Aufnahmen oder Video-Ton (Morse → Hören → «Aus Audiodatei»). Läuft im Web Worker auf 22 kHz mono:

1. Kurzzeit-Spektrum alle 10 ms. Je Frequenz zählt, wie weit sie über ihren Nachbarn liegt (ein Morseton ist schmal).
2. Gewählt wird die Frequenz, deren Pegel am deutlichsten an und aus springt und deren Töne zum Muster kurz : lang ≈ 1 : 3 passen.
3. Die genaue Frequenz kommt aus dem Unterschied der Spektren «an» minus «aus» (Musik liegt in beiden und fällt weg).
4. Wie ein Funkempfänger wird auf diese Frequenz heruntergemischt und schmal gefiltert (Tiefpass 4. Ordnung, Breite nach Tempo, 10–30 Hz). Musik daneben fällt fast ganz weg.
5. Örtliche Schwellen (Boden und Spitze über ±0.6 s) teilen in Ein/Aus, derselbe Keyer wie beim Mikrofon liest die Zeichen.

Die Sicherheit (0–100 %) sagt, wie gut die Töne zu Morse passen. Test: «TREFFPUNKT BAHNHOF UM ACHT» mit 15 WpM unter dreistimmiger Musik gleicher Lautstärke wird fehlerfrei gelesen.

### Knacken ohne Schlüssel (V2.3)

- **Playfair:** Simulated Annealing bei fester Temperatur (0.08 je Buchstabe; meist Buchstaben tauschen, selten Zeilen/Spalten tauschen oder spiegeln), bewertet mit Buchstaben-Vierergruppen je Sprache (`src/lang/quadgrams-de.bin`, `-en.bin`, je 228 KB, 4 Bit je Eintrag, aus rund 30 Mio. Buchstaben Wikipedia + Tatoeba; ungesehene Gruppen 0.01/N). Neustart, wenn ein Lauf 1.5 Mio. Schritte keinen neuen Bestwert findet; ist der Text lesbar (über −11.2 je Buchstabe), wird noch kurz nachpoliert. «Automatisch» wechselt zwischen Deutsch und Englisch. Messung: Deutsch ab etwa 120 Buchstaben in 3–10 s, Englisch ab etwa 250 Buchstaben in wenigen Sekunden; kürzere englische Texte gelingen nur teilweise («gründlich», bis 60 s).
- **Substitution:** Start nach Buchstabenhäufigkeit, dann Hill Climbing über alle Tauschpaare mit Neustarts aus dem gestörten Bestwert, je Sprache mit deren Vierergruppen; der bessere Wert je Buchstabe gewinnt.
- **Autokey:** je Schlüssellänge 1–12 Hill Climbing über die Schlüsselbuchstaben mit Dreiergruppen (`src/lang/trigrams.ts`); jeder Schlüsselbuchstabe kostet ln 26.
- **Beaufort:** Geheim = Schlüssel − Klar. Mit dem negierten Text ist das Vigenère, darum knackt der Vigenère-Knacker.
- **Enigma (vereinfachte Turing-Bombe):** Mit Crib werden alle Walzenlagen × 17 576 Grundstellungen geprüft, ob das bekannte Wort an seiner Stelle herauskommt (fast jede falsche Stellung scheitert schon am ersten Buchstaben); ohne Positionsangabe jede Stelle, an der kein Buchstabe auf sich selbst fällt. Ringe AAA, ohne Steckerbrett. Ohne Crib (ab 120 Buchstaben): Koinzidenzindex wählt die besten Stellungen, dann wird das Steckerbrett Paar für Paar aufgebaut.

### Automatische Erkennung

Startet auf der Startseite erst mit dem Such-Knopf und läuft im Web Worker. Jede Deutung *h* der Eingabe *x* (Klartext, Caesar je Verschiebung, Vigenère, Affin, Atbash, ROT47, Gartenzaun je Schienenzahl, Base64, Base32, Hex, Binär, Zeichencodes, A1Z26, Morse, Bacon, Braille, Buchstabiertafel, Polybios, URL-Kodierung, rückwärts, Zahl, dazu Ketten aus zwei Schichten wie Base64 → Caesar) bekommt

```
log P(x | h) + log P(h)
```

- `P(h)`: feste Ausgangschance je Verfahren (`PRIORS` in `src/detect/detect.ts`, Summe 100 %), bei Schlüsseln geteilt durch die Zahl möglicher Schlüssel (Caesar 1/25, Vigenère 26^−L).
- `P(x | h)`: Wahrscheinlichkeit des entschlüsselten Textes unter dem Sprachmodell DE/EN. Jedes Zeichen zählt (Buchstaben über Buchstabenpaare, dazu Leerzeichen, Satzzeichen, Ziffern), damit Ergebnisse unterschiedlicher Länge vergleichbar sind.
- Ketten: eine Kodierung aussen (Base64, Hex, Binär, Zeichencodes, Base32, URL, Morse, A1Z26, rückwärts) und innen Caesar, Atbash, rückwärts, Base64 oder Hex; Ausgangschance `PRIORS.chain`, gleichmässig verteilt. Erst ab 16 Zeichen, weil bei kurzen Texten fast jede Kombination irgendwie passt.
- Prozent = Softmax über alle Deutungen.
- Benchmark (`npm run bench:detect`, läuft in der CI): 22 Verfahren × 10 Sätze; Stand 216 von 218 richtig, mit und ohne Mini-LLM.
- Kalibrierung für kurze Eingaben (`src/detect/calibration.ts`): Unter 24 Zeichen werden die Log-Werte gedämpft (Faktor Zeichen/24, mindestens 0.3). Kurze Texte bekommen so vorsichtigere Prozentwerte, und die Ergebnis-Karte weist darauf hin.

**Stufe 2: Mini-LLM.** Ein kleines GPT auf Zeichen-Ebene (4 Schichten, Breite 96, 4 Köpfe, Kontext 96 Zeichen, rund 465 000 Parameter, int8, ~0.5 MB) bewertet die 6 besten Kandidaten neu. Trainiert ist es auf denselben 40 Wikipedia-Artikeln (DE/EN) und rund 120 000 Alltagssätzen von [Tatoeba](https://tatoeba.org) (CC BY 2.0 FR), kleingeschrieben, Ziffern als 0, zu 15 % ohne Leerzeichen; Validierung ≈ 2.06 Bit pro Zeichen (Buchstabenpaare ≈ 3.5). Auf kurzen Alltagssätzen, die nicht im Training waren, sank der Wert durch die Tatoeba-Sätze von 2.81 auf 2.25 Bit pro Zeichen. Auswertung auf 119 verschlüsselten kurzen Sätzen: Statistik allein 112 richtig, mit Mini-LLM 117. Es läuft im Web Worker (`src/lang/miniGpt.ts`), wird erst bei der ersten Erkennung geladen und ist offline im Cache. Für die besten K Kandidaten ersetzt es das Buchstabenpaar-Modell:

```
log P'(x | h) = log P(x | h) − Bigramm(Ausgabe) + MiniLLM(Ausgabe)
```

Die Wahrscheinlichkeit dieser K Kandidaten wird unter ihnen neu verteilt, alle anderen behalten ihren Wert. Training und Export: `scripts/llm/train.py` (PyTorch); die Prüfung `src/lang/miniGpt.test.ts` vergleicht die Browser-Rechnung mit PyTorch.

### Knacken und Prozentwerte

Ein Kandidat (z. B. Caesar-Verschiebung 3) bekommt eine Log-Wahrscheinlichkeit nach einem Buchstabenpaar-Modell für Deutsch und Englisch (aus je 20 Wikipedia-Artikeln, nur aggregierte Zahlen). Die Prozentwerte sind die daraus berechneten Wahrscheinlichkeiten (Softmax, gleiche Ausgangschance für alle Kandidaten). Bei Vigenère kostet jeder Schlüsselbuchstabe zusätzlich ln(Alphabetgrösse), damit längere Schlüssel nicht automatisch gewinnen.

## Performance

Lighthouse (Mobil, simulierte langsame Verbindung und 4-fach gedrosselte CPU), lokaler Produktions-Build:

| Seite | Performance | Barrierefreiheit | Best Practices |
|---|---|---|---|
| Startseite | 100 | 100 | 100 |
| Decoder (Caesar, Vigenère) | 97 | 100 | 100 |
| Umrechner (Morse, Einheiten) | 97 | 100 | 100 |
| Rechner: Wissenschaftlich / Programmierer / Erweitert | 98 / 99 / 98 | 100 | 100 |
| Rechner: Graph | 90 | 100 | 100 |
| Werkbank / Verlauf / Einstellungen | 96 / 99 / 99 | 100 | 100 |

V2.3 (Dezember 2026, gleiche Messung mit eingerichtetem Supabase): Caesar 88–92 (vorher 91–92), neue Seiten Bifid 88–92, Farben 92, T9 90; Barrierefreiheit und Best Practices überall 100. Die neuen Tools vergrössern das Start-Bündel um etwa 11 KB (gzip), vor allem durch Texte.

So bleibt es schnell:

- Code-Splitting: jede Seite wird erst beim Öffnen geladen; die Startseite lädt nur React und das Nötigste.
- **math.js und nerdamer laufen im Web Worker** (Rechner, Erweitert) und werden auch dort erst bei Bedarf geladen. Der Graph nutzt eine schlanke math.js-Instanz (`src/calc/mathLite.ts`, lädt etwa 6× schneller), die Werkbank lädt math.js nur für den Schritt «Rechnen».
- Vigenère knacken und die Erkennung laufen im Worker, die Mikrofon-Analyse im AudioWorklet.
- Eingaben werden mit `useDeferredValue` bzw. Debounce berechnet.

## Deploy

GitHub Actions (`.github/workflows/ci.yml`) läuft bei jedem Push: Typecheck, Lint, Tests, Build mit Grössen-Budget, dazu parallel Erkennungs-Benchmark, End-to-End-Tests (Chromium und WebKit, inkl. offline), RLS-Tests gegen eine Wegwerf-Datenbank und Lighthouse mit Mindestwerten. Auf `main` folgt danach das Deploy auf GitHub Pages. Ein roter Schritt stoppt das Deploy.

Einmalig im Repo einstellen:

1. **Settings → Pages → Source: GitHub Actions**
2. **Settings → Secrets and variables → Actions → New repository secret**:
   - `VITE_SUPABASE_URL` = `https://vvgvlrwhnirooxoukbze.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = der Publishable Key (`sb_publishable_…`) aus Supabase → Project Settings → API Keys

## Konto, Gast-Modus und Verlauf

- **Ohne Login** läuft alles lokal. Mit «Verlauf speichern (Gast)» meldet sich die App anonym an (Supabase Anonymous Sign-In) und speichert den Verlauf im geteilten Gast-Konto: Jeder Gast sieht die Gast-Einträge.
- **Mit Login** (E-Mail/Passwort, Konto-Seite) wird immer gespeichert. Das **Hauptkonto** (Tabelle `codex_admins`) sieht alle Einträge, gekennzeichnet als «Ich» oder «Gast».
- **Offline:** Einträge landen zuerst in IndexedDB und werden synchronisiert, sobald Internet da ist (bei Anmeldung, «online», beim Zurückkehren in die App und jede Minute). Löschungen offline werden nachgeholt.
- **Abmelden** lädt Ausstehendes hoch und leert danach das Gerät, damit der nächste Gast nichts vom Hauptkonto sieht.
- **Nach einer Neuinstallation** (z. B. App vom Home-Bildschirm entfernt) kommt alles aus dem Konto zurück: Verlauf, Fälle, Rezepte und Einstellungen (inkl. «Exakt» im Rechner, `calcExact`). Die Liste im Rechner wird aus den eigenen Rechnungen im Verlauf neu aufgebaut. Nur «Zuletzt benutzt» beginnt wieder leer.
- Die Sitzung liegt unter dem eigenen Schlüssel `codex-auth`, damit sie sich nicht mit anderen Apps auf derselben Domain (gleiches Supabase-Projekt) vermischt.
- **Face ID (Passkeys):** Auf der Konto-Seite «Face ID einrichten» (angemeldet) und «Mit Face ID anmelden» (abgemeldet). Das nutzt die Passkey-Funktion von Supabase Auth (`experimental: { passkey: true }` im Client). Im Supabase-Dashboard ist das unter Authentication → Passkeys eingeschaltet (Relying Party ID `masterplayer556.github.io`, Origin `https://masterplayer556.github.io`). Wäre es aus, zeigt die App einen Hinweis.
- **Gast-Aufräumen:** Neue Gäste bekommen die Markierung `app = codex`. Die Funktion `codex_cleanup_guests()` löscht nur so markierte anonyme Nutzer, die seit 30 Tagen nicht aktiv waren und keine Einträge in `codex_`-Tabellen haben. Sie läuft höchstens einmal am Tag, wenn das Hauptkonto die App öffnet. Gäste anderer Apps und ältere, unmarkierte Gäste bleiben unberührt.

## Supabase

Das Projekt wird mit anderen Apps geteilt. Darum gilt:

- Alle Tabellen und Funktionen von Codex beginnen mit `codex_`: `codex_history`, `codex_settings`, `codex_recipes`, `codex_cases`, `codex_admins`, `codex_is_admin()`, `codex_cleanup_guests()`.
- Row Level Security auf allen Tabellen (Regeln in `supabase/migrations/`):
  - Hauptkonto: liest und löscht alles, schreibt «Ich»- und «Gast»-Einträge.
  - Gast (anonym): liest alle Gast-Einträge, schreibt nur eigene Gast-Einträge.
  - Andere Konten: sehen nur eigene Zeilen und dürfen keine Verläufe schreiben.
  - Fälle (`codex_cases`): jede Person, auch ein Gast, sieht nur die eigenen (höchstens 200).
  - Geprüft in der CI mit `supabase/tests/` (Postgres mit nachgebildetem Supabase-Auth).
  - Nicht angemeldet: kein Zugriff.
- Der Publishable Key ist im Build sichtbar; das ist okay, weil RLS dicht ist.
- Migrationen liegen unter `supabase/migrations/` und sind im Projekt eingespielt.
- Lokal: `.env.local` mit `VITE_SUPABASE_URL` und `VITE_SUPABASE_PUBLISHABLE_KEY` (siehe `.env.example`). Ohne diese Werte läuft die App nur lokal.

Für den späteren Umzug auf ein selbst gehostetes Supabase: Migrationen einspielen, die User-ID in `codex_admins` anpassen und die zwei `VITE_SUPABASE_*`-Werte ändern.

## Dokumentation

- [Design-System](docs/DESIGN.md)
- [Roadmap](docs/ROADMAP.md)
