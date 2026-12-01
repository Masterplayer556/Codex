# Design-System «Codex» V2 – Mechanik × Signal

> Ein Gerät aus Messing und Navy mit leuchtenden Anzeigen. Bedienteile sehen aus wie echte Teile: verschraubte Platten, versenkte Schlitze für Eingaben, Tasten mit Hub, Anzeigen mit Leuchtschrift.
> Jeder Bereich hat seine eigene Leuchtfarbe. Die Navigation schwebt als Liquid Glass über dem Inhalt.
> Entwürfe: Design-Leinwand «Codex – Navigation, Design-Konzepte und App-Icons» (Seiten 4 «Mechanik × Signal» und 5 «App-Icon, Runde 2»).

Dunkel ist das Hauptdesign. Hell nutzt dieselben Bauteile auf hellen Platten; die Anzeigen bleiben dunkel wie bei echten Geräten.

## Farben

### Grundfarben

| Token | Dunkel | Hell | Verwendung |
|---|---|---|---|
| `--bg` | `#0B1220` | `#E6EAF1` | Hintergrund |
| `--surface` / `--surface-hi` | `#162133` / `#1B283E` | `#FFFFFF` | Platten (Verlauf von oben nach unten) |
| `--surface-2` | `#1E2B42` | `#F3F5F9` | Walzen-Scheibe, Funktionstasten |
| `--key-top` / `--key-bot` | `#24344F` / `#1B283D` | `#FFFFFF` / `#F1F4F8` | Tasten (Verlauf) |
| `--slot` | `#070D17` | `#EDF0F5` | Schlitze (Eingaben, Segment-Hintergrund) |
| `--border` / `--border-strong` | `#24324B` / `#33456A` | `#D3DAE5` / `#B6C1D2` | Ränder, Teilstriche |
| `--text` / `--text-muted` | `#EEF1F6` / `#A3AEC2` | `#0F1724` / `#4A5568` | Text |
| `--brass` | `#D4AF6A` (hi `#ECD29B`, lo `#A9843F`) | `#8A6627` | Mechanik: Schriftzug, Haupttasten, Fokus, Links |
| `--disp-bg` | `#04080B` | `#0B1220` | Anzeigen (immer dunkel) |
| `--tape` / `--tape-ink` | `#F1E6CF` / `#2A2116` | gleich | Papierstreifen der Decoder |
| `--danger` | `#FF6B6B` | `#C92A2A` | Fehler |

### Bereichsfarben

`data-area` auf `.app` (aus der Route) setzt `--area` (Akzent auf Platten) und `--phos` (Leuchtfarbe in Anzeigen). Auch die Lichtflecken im Hintergrund wechseln weich in diese Farbe.

| Bereich | `--phos` (Anzeigen) | `--area` Hell |
|---|---|---|
| Decoder | Mint `#39E6A1` | `#0B7A55` |
| Umrechner | Cyan `#4CC9F0` | `#0A6F98` |
| Rechner | Amber `#FFB547` | `#A65D00` |
| Werkbank | Violett `#C4B0FF` (Akzent `#B197FC`) | `#6741D9` |
| Verlauf | Rosa `#FF8FA3` | `#C2334A` |
| Start, Einstellungen, Konto | Messing / Mint | – |

Text erfüllt mindestens 4.5:1. Farbe ist nie das einzige Merkmal (Lampen haben immer ein Label daneben).

## Typografie

| Rolle | Schrift | Grösse / Gewicht |
|---|---|---|
| Schriftzug «CODEX» | Space Grotesk | 20 px / 700, Versalien, Sperrung 7 px, Messing mit Schein |
| Seitentitel | Space Grotesk | 30 px / 700, darunter ein Lineal (Hauptstriche in der Bereichsfarbe) |
| Graviertes Label (`.eng`, `.label`) | Space Grotesk | 11 px / 600, Versalien, Sperrung 2.2 px |
| Anzeige-Label (`.dtag`) | JetBrains Mono | 11 px / 500, Versalien |
| Text | Inter | 15–16 px / 400 |
| Ein- und Ausgaben | JetBrains Mono | 17–18 px Eingabe, 22–24 px Ausgabe / 600 |

Eingabefelder mindestens 16 px, damit iOS nicht zoomt. Schriften selbst gehostet (`@fontsource`, nur Latin).

## Bauteile

- **Glas (`.glass`):**
  - halbtransparent, `backdrop-filter: blur(22px) saturate(185%)`
  - Glanzkante oben links, Lichtkante innen unten
  - ein Lichtreflex, der dem Finger folgt (`--gx/--gy` über `glassLight`)
  - Einsatz: Navigation, Suchknopf, «Mehr»-Blatt, Update-Hinweis
- **Platte (`.card`, `.plate`):** Verlauf `--surface-hi` → `--surface`, 1 px Rand, Innenlicht oben, Schatten. `.plate` hat vier Schrauben in den Ecken.
- **Schlitz:** Eingaben (`.input-card`, `.search`, `.text-input`, `.select`) liegen versenkt, mit Innenschatten. Im Fokus bekommen sie einen Rand und einen Schein in der Bereichsfarbe.
- **Taste:**
  - `.btn--secondary`, `.keycap-btn`, `.chip`, `.key`, `.pp-key`: Verlauf, Unterkante, beim Drücken 2 px nach unten
  - Haupttaste in Messing (`.btn--primary`, `.key--op`, Suchknopf)
  - `=` leuchtet in der Bereichsfarbe
- **Kippschalter (`.segmented`):** Schlitz mit Tasten. Die gewählte Taste ist erhaben und ihre Lampe leuchtet in der Bereichsfarbe.
- **Anzeige (`.display`, `.output-card`, `.calc-display`):** fast schwarz mit Lichtschein der Leuchtfarbe, Eckmarken, feinem Zeilenraster und Leuchtschrift.
- **Papierstreifen:** Ausgaben im Bereich Decoder sind gelochte Papierstreifen mit gezacktem Abriss.
- **Lampe (`.led`):** 7 px mit Hof, in der Bereichsfarbe. Sie steht vor Bereichs-Labels, Chips und dem Status «Bereit/Offline».
- **Segmentbalken (`SegmentMeter`):** 20 Segmente, zeigt die Wahrscheinlichkeit der Erkennung.

## Navigation (Liquid Glass)

- **Glas-Leiste unten:**
  - Tabs: Start, Decoder, Umrechner, Rechner, Mehr. Daneben ein runder Glasknopf «Suchen oder erkennen»: Er führt zur Startseite und setzt den Fokus ins Suchfeld.
  - Die **Linse** gleitet mit Federung zum aktiven Tab und dehnt sich dabei kurz.
  - **Wischen** über die Leiste: Die Linse folgt dem Finger und wird grösser, Loslassen öffnet den Tab darunter.
  - **Einklappen:** Beim Runterscrollen verschwinden die Beschriftungen und die Kapsel wird schmaler. Beim Hochscrollen klappt sie wieder auf.
- **«Mehr»-Blatt:**
  - Glas-Blatt von unten mit Griff.
  - Inhalt: Schnellzugriffe (Werkbank, Verlauf, Einstellungen, Konto), alle Tools nach Bereich mit Lampen, Konto-Status, Sprache.
  - Schliessen: nach unten ziehen, Tipp daneben, Escape oder Zurück.
- Der Inhalt scrollt unter dem Glas durch (unten Platz für die Leiste plus Safe Area).

## Signatur-Elemente

- **Caesar-Walze:**
  - Aufbau: Aussenring (Klartext) fest, Innenring (Geheimtext) in der Bereichsfarbe. Er dreht sich mit Federung und nimmt immer den kürzeren Weg.
  - Bedienung: −/+ mit Umlauf (1 ↔ 25) oder mit dem Finger drehen. Der Regler darunter bleibt für Tastatur und Screenreader.
  - Anzeige: Das Messing-Fenster oben zeigt die Zuordnung, ebenso die Anzeige «A → D».
- **Häufigkeit:** Leuchtbalken der Ausgabe-Buchstaben (Caesar, Vigenère), der häufigste in Amber.
- **Startseite:**
  - Kopf: Schriftzug mit Bildmarke, Status-Lampe (Bereit/Offline), Konto-Taste.
  - Suchschlitz.
  - Erkennung: Platte mit Anzeige (Treffer, Verfahren, Ergebnis, Segmentbalken) und Messing-Taste zum Tool.
  - Vier Bereichs-Kacheln.
  - Verlauf als Protokoll in einer Anzeige.
- **Morse-Taste:** Messing-Knopf in einer Fassung. Beim Drücken leuchtet der Ring in der Bereichsfarbe.
- **Werkbank:** Schritte sind Module, verbunden durch leuchtende Kabel.

## App-Icon «Morse-Ring»

- «CODEX» als Morsecode (−·−· −−− −·· · −··−) in Messing rund um einen Ring, gegen den Uhrzeigersinn ab oben rechts.
- Die Lücke rechts macht den Ring zum C. Innen leuchtet ein Mint-C, in der Öffnung blinkt in der App ein Cursor.
- Geometrie: `src/brand/morseRing.ts`. Logo in der App: `Logo.tsx`. Icons, Favicon und Startbilder erzeugt `npm run icons` aus derselben Geometrie.

## Bewegung

- Federung `cubic-bezier(0.32, 1.4, 0.5, 1)` für Linse, Blatt und Walze.
- Tasten drücken sich in 60–80 ms ein.
- `prefers-reduced-motion`: Alle Animationen und Übergänge sind praktisch aus.

## Barrierefreiheit

- Echte `<button>`, `<a>` und `<input>` mit `<label>`.
- Dekorative SVGs und Leuchtbalken sind `aria-hidden`. Die Häufigkeit hat eine Textzusammenfassung, die Walze ein `aria-label` wie «Walze: A wird zu D».
- Wischen, Ziehen und Drehen sind Zusatzwege. Alles geht auch mit Antippen und Tastatur.
- Fokus sichtbar: 2 px Messing.
- Tipp-Ziele mindestens 44 × 44 px.

## Umsetzung im Code

- Tokens: `src/styles/tokens.css`.
  - Dunkel ist Standard.
  - Hell über `prefers-color-scheme: light` oder `data-theme="light"`.
  - Bereiche über `[data-area]`.
- Styles: `src/styles/app.css`.
- Navigation: `GlassNav.tsx`, `MoreSheet.tsx`, `glass.ts`.
- Walze: `components/tool/Rotor.tsx`. Häufigkeit: `components/tool/FreqBars.tsx`.
- Icons: `lucide-react`, 21–22 px, Strichstärke 2.
