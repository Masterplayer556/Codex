# Design-System «Codex» (Konzept, V1)

> Einfach, ruhig, gut lesbar. Ein Akzent (Blau), viel Weissraum, Monospace für Codes und Ergebnisse. Keine Verläufe, keine Emojis, keine dekorativen Effekte.
> Die Mockups liegen in meinem Design-Canvas «Codex – 7 Layout-Ideen» (Reihe «Gewählt: Seitenmenü mit Icon-Leiste»).

## Farben

| Token | Hell | Dunkel | Verwendung |
|---|---|---|---|
| `--bg` | `#F7F7F8` | `#09090B` | Seitenhintergrund |
| `--surface` | `#FFFFFF` | `#18181B` | Karten, Leiste, Menü |
| `--surface-2` | `#F4F4F5` | `#27272A` | Sekundäre Knöpfe, Segment-Hintergrund |
| `--border` | `#E4E4E7` | `#27272A` | Kartenränder, Trennlinien |
| `--border-strong` | `#D4D4D8` | `#3F3F46` | Eingabefelder, Chips |
| `--text` | `#18181B` | `#FAFAFA` | Haupttext |
| `--text-muted` | `#52525B` | `#A1A1AA` | Labels, Zeitstempel, Hinweise |
| `--accent` | `#3B5BDB` | `#5C7CFA` | Primär-Knöpfe, aktive Elemente, Prozent |
| `--accent-hover` | `#2B4AC8` | `#748FFC` | Hover/aktiv gedrückt |
| `--accent-soft` | `#EEF2FF` | `#1E2650` | Aktiver Menüpunkt, aktives Leisten-Icon |
| `--output-bg` | `#18181B` | `#000000` | Ausgabe-Karte |
| `--output-text` | `#FFFFFF` | `#FFFFFF` | Text in der Ausgabe-Karte |
| `--overlay` | `rgba(9,9,11,0.45)` | `rgba(0,0,0,0.6)` | Abdunklung hinter dem Seitenmenü |
| `--danger` | `#DC2626` | `#F87171` | Fehler |
| `--success` | `#16A34A` | `#4ADE80` | Erfolg (z. B. «Kopiert») |

Alle Textfarben erfüllen mindestens einen Kontrast von 4.5:1. Farben nie als einziges Unterscheidungsmerkmal verwenden.

## Typografie

| Rolle | Schrift | Grösse / Gewicht |
|---|---|---|
| Schriftzug «Codex» | Space Grotesk | 34 px / 700 (Startseite), 26 px im Menü |
| Seitentitel | Inter | 26 px / 700 |
| Kartentitel | Inter | 16 px / 600 |
| Text | Inter | 15–16 px / 400 |
| Label (Versalien) | Inter | 12 px / 600, `letter-spacing: 0.6px`, `text-transform: uppercase` |
| Klein (Zeitstempel, Hinweise) | Inter | 12–13 px / 400 |
| Codes, Ein- und Ausgaben | JetBrains Mono | 17–18 px Eingabe, 22 px Ausgabe / 400–600 |
| Rechner-Anzeige | JetBrains Mono | 40 px / 600 (Ergebnis), 18 px (Ausdruck) |

Eingabefelder mindestens 16 px, damit iOS nicht zoomt. Schriften selbst hosten.

## Abstände und Formen

- Raster in 4-px-Schritten: 4, 8, 10, 12, 14, 16, 18, 20, 24, 28.
- Seitenrand Inhalt: 16–18 px; Abstand zwischen Blöcken: 14 px.
- Radius: Karten 14 px, Knöpfe 10–12 px, Segment 12 px (innen 9 px), Suchfeld und Chips 999 px (Pille), Leisten-Icons 12 px.
- Rahmen 1 px `--border`; keine Schatten (höchstens ganz dezent beim Seitenmenü).
- Tipp-Ziele mindestens 44 × 44 px.

## Komponenten

**Icon-Leiste (Rail)**
- 64 px breit, `--surface`, rechts 1 px `--border`, oben 20 px und unten 24 px Innenabstand (plus Safe Area).
- Icons 22 px, Linien-Icons mit 2 px Strichstärke (z. B. Lucide), Knopf 44 × 44, Radius 12.
- Reihenfolge: ☰ Menü (in `--text`), Trennlinie (28 × 1 px), Start/Suche, Decoder (Schloss), Umrechner (Pfeile ⇄), Rechner, Werkbank (Ebenen), Verlauf (Uhr), Abstand bis unten, Einstellungen (Zahnrad), Konto (Person).
- Aktiv: Hintergrund `--accent-soft`, Icon `--accent`; inaktiv: `--text-muted`. Jeder Knopf mit `aria-label`.

**Seitenmenü (Drawer)**
- 300 px breit, von links über Leiste und Inhalt, Overlay `--overlay`, Tipp auf das Overlay schliesst.
- Kopf: «Codex» (Space Grotesk 26 px) und runder ✕-Knopf (44 px, `--surface-2`).
- Einträge: 15 px, `min-height` 44 px, Radius 10. Aktiv: `--accent-soft` mit `--accent` und 600.
- Gruppen-Labels (Decoder, Umrechner, Rechner) im Label-Stil.
- Fuss: Trennlinie, Status «Gast» bzw. E-Mail, Knopf «DE | EN».

**Suchfeld (Startseite)**
- Pillenform: `--surface`, 1 px `--border-strong`, Radius 999, Innenabstand 4 px 4 px 4 px 18 px.
- Einzeiliges Textfeld (17 px) und runder Such-Knopf (44 px, `--accent`, weisse Lupe).
- Vor der Suche ein Hinweis darunter (13 px, `--text-muted`): «Text einfügen oder ein Tool suchen, z. B. «morse»».
- Die Gruppe aus Schriftzug und Suchfeld sitzt vertikal etwa in der Mitte, der Verlauf darunter.

**Ergebnis-Karte (Erkennung)**
- `--surface`, 1 px `--border`, Radius 14, Innenabstand 14.
- Zeile 1: «Sehr wahrscheinlich» (13 px muted) und % rechts (`--accent`, 600).
- Zeile 2: Verfahren und Parameter (16 px / 600).
- Zeile 3: Ergebnis (Mono 17 px).
- Primär-Knopf über die ganze Breite: «Zum ‹Tool›-Decoder →».
- Fusszeile: «Andere Möglichkeiten: …» (12 px muted).

**Verlaufseintrag**
- Karte: Radius 12, Innenabstand 10 × 12. Oben Eingabe → Ergebnis (Mono 14 px), darunter Tool · Datum, Uhrzeit (12 px muted, z. B. «Caesar −3 · 01.12.2026, 09:12»). Antippbar.

**Segment-Umschalter**
- Hintergrund `--border` (hell) bzw. `--surface-2` (dunkel), Radius 12, Innenabstand 4, Abstand 4.
- Segmente 13 px, `min-height` 38 px; aktiv mit `--surface` und `--text` in 600, sonst `--text-muted`.
- Verwendung: Modus (Verschlüsseln | Entschlüsseln | Knacken), Umlaute, Rechner-Modi, Winkel.

**Eingabe-Karte**
- `--surface`, 1 px `--border`, Radius 14, Innenabstand 12 × 14. Oben ein Label im Label-Stil, darunter ein Textfeld ohne Rahmen in Mono 18 px.

**Regler mit −/+**
- Zwei Knöpfe 44 × 44 (Rand `--border-strong`, Radius 12), dazwischen ein Range-Regler (`accent-color: --accent`) und der Wert rechts (Mono 18 px / 600).

**Ausgabe-Karte**
- `--output-bg`, Radius 14, Innenabstand 14–16. Label «AUSGABE» in `#A1A1AA`, Ergebnis Mono 22 px / 600.
- Darunter die Knöpfe «Kopieren» und «In Werkbank» (`#3F3F46`, weiss, Radius 8).

**Knöpfe**
- Primär: `--accent`, weiss, 15 px / 600, Radius 10, Innenabstand 12.
- Sekundär: `--surface-2`, `--text`, Radius 10.
- Chip: `--surface`, 1 px `--border-strong`, Radius 999, 13 px.
- Icon-Knopf: 44 × 44, `aria-label` Pflicht.

**Rechner-Tastenfeld**
- Raster mit 4 Spalten, Abstand 8, Tasten 56 px hoch, Radius 14.
- Zahlen: `--surface-2`; Funktionen: eine Stufe dunkler bzw. heller; Operatoren und =: `--accent`, weiss.
- Darüber die Anzeige rechtsbündig (Ausdruck 18 px muted, Ergebnis 40 px) und die Checkbox «Exakt anzeigen» (mindestens 44 px hoch).

**Pigpen-Symbole**
- Als SVG mit Linien in `currentColor`, 2 px Strichstärke, Punkte als gefüllte Kreise. Symbol-Tastatur als Raster mit Tasten von mindestens 44 px.

## Barrierefreiheit

- Echte `<button>`, `<a>`, `<input>` mit `<label>`, nie klickbare `<div>`.
- `aria-label` für Icon-Knöpfe; dekorative SVGs mit `aria-hidden="true"`.
- Fokus sichtbar (2 px `--accent` Outline).
- Hell und Dunkel folgen `prefers-color-scheme`, manuell in den Einstellungen übersteuerbar.

## Umsetzung im Code

- Tokens: `src/styles/tokens.css` (Hell als Standard, Dunkel über `prefers-color-scheme` oder `data-theme="dark"` auf `<html>`).
- Komponenten-Styles: `src/styles/app.css`.
- Zusätzliches Token `--surface-3` für Funktionstasten im Rechner («eine Stufe dunkler bzw. heller»).
- Schriften: `@fontsource` (Inter 400/600/700, Space Grotesk 700, JetBrains Mono 400/600), nur Latin-Subset.
- Icons: `lucide-react`, 22 px, Strichstärke 2.

## Abweichungen und Ergänzungen in V1

Bewusste Abweichungen vom Konzept, damit es auf dem iPhone gut funktioniert:

- **Rechner-Modi** (Wissenschaftlich, Programmierer, Graph, Erweitert): Auswahlmenü im Seitenkopf («Wissenschaftlich ▾») statt Segment-Umschalter – vier lange Wörter passen nicht in die Breite.
- **Rechner-Tastenfeld:** Zahlen- und Operator-Tasten 56 px, Funktionstasten 44 px hoch, damit das ganze Tastenfeld im installierten Modus auf ein iPhone 13 passt. Tasten-Namen für Screenreader beginnen mit der sichtbaren Beschriftung («x², Quadrat»).
- **Bit-Raster (Programmierer):** 8 Bits pro Zeile, 44 px hoch, auf schmalen iPhones etwa 35 px breit; deshalb einklappbar unter «Bits».
- **Pigpen-Tastatur:** Raster und X brechen auf schmalen Geräten automatisch untereinander um, damit jede Taste ≥ 44 px bleibt.
- **Ausgabe-Karte:** «In Werkbank» erscheint auf allen Tool-Seiten; die Prozentangabe bei Knack-Ergebnissen steht rechts oben im Kopf der Karte.

Ergänzte Komponenten (im Stil des Konzepts):

- **Ergebnis-Karte der Erkennung:** Stufen «Sehr wahrscheinlich» (≥ 90 %), «Wahrscheinlich» (≥ 60 %), «Unsicher, am ehesten»; andere Möglichkeiten als antippbare Links.
- **Werkbank-Schritt:** Karte mit Titel, ↑/↓/✕, Einstellungen als Felder, Zwischenergebnis auf `--surface-2`.
- **Morse-Taste:** runde Fläche in `--accent` (max. 220 px), dunkler beim Drücken.
- **Graph:** Funktionsfarben `#3B5BDB`, `#E8590C`, `#2F9E44`, `#AE3EC9`, `#F08C00`, `#1098AD`; Gitter in `--border`, Achsen in `--text-muted`.
- **Hinweis «Neue Version verfügbar»:** dunkle Leiste unten mit Knopf «Neu laden».
