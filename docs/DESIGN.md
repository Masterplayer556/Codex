# Design-System «Codex» V3 – Skriptorium (Handschrift × Chiffre)

Codex heisst Handschrift. Die App sieht darum aus wie eine Schreibstube für Geheimschriften:
Pergament statt Glas, Tinte statt Neon, Pigmente statt Leuchtfarben.
Schiefertafeln mit Kreide zeigen Ergebnisse. Die Leiste ist aus Leder mit Goldprägung, die Suche ist ein Siegel.

V2 «Mechanik × Signal» (Navy, Messing, Phosphor-Anzeigen) ist damit abgelöst.

## Materialien

| Material | Wofür | Umsetzung |
|---|---|---|
| Pergament | Hintergrund, Blätter (Karten) | warme Papierfarbe, feine Körnung (SVG-Rauschen als Maske), Altersrand am Bildschirmrand |
| Tinte | Text | fast schwarzes Braun, gedämpft für Nebentext |
| Pigmente | Bereiche | historische Malfarben, siehe unten |
| Schiefer | Anzeigen, Rechner-Display, Ausgaben | in beiden Modi dunkel, Kreidestaub, Text in Kreidefarben |
| Papierstreifen | Decoder-Ausgabe | gelochter Rand oben, gezackter Abriss unten |
| Leder | Navigation, Hinweise | Narbung, gestrichelte Naht, Goldprägung |
| Siegellack | Suche, «=»-Taste | rotes Lackrund mit eingeprägtem Ring, leicht unrund |
| Blattgold | Marke, Links, Fokus | Gold für Text dunkel genug für 4.5 : 1 |

## Farben

Alle Farben stehen als `light-dark(hell, dunkel)` in `src/styles/tokens.css`.
Welche gilt, entscheidet `color-scheme`: System, oder `data-theme="light"`/`"dark"` aus den Einstellungen.
Anzeigen setzen `color-scheme: dark`, der Papierstreifen `light`. Darin gelten automatisch die passenden Werte aller Tokens.

### Grundfarben

| Token | Hell (Pergament) | Dunkel («Nachtschrift») |
|---|---|---|
| `--bg` | `#ECE3CF` | `#14110D` |
| `--surface` (Blatt) | `#F7F1E3` | `#1E1914` |
| `--surface-2` | `#E7DDC7` | `#28211A` |
| `--border` | `#D6C8AB` | `#3A3127` |
| `--rule` (Zierlinien) | `#C9B893` | `#4A3E31` |
| `--text` (Tinte) | `#231B12` | `#F0E6D0` |
| `--text-muted` | `#665846` | `#B4A487` |
| `--brass` (Gold für Text) | `#7C5A14` | `#D9B25A` |
| `--gilt` (Blattgold, Zierde) | `#B8902E` | `#D9B25A` |
| `--disp-bg` (Schiefer) | `#1D2225` | `#1D2225` |
| `--chalk` | `#ECE6D8` | `#ECE6D8` |

### Pigmente der Bereiche

| Bereich | Pigment | Auf Pergament hell | Auf Pergament dunkel | Kreide (Schiefer) | Lesebändchen |
|---|---|---|---|---|---|
| Decoder | Zinnober | `#A8361B` | `#F2774F` | `#FF9372` | `#B23A1E` |
| Umrechner | Ultramarin | `#2B4A9E` | `#93A9FF` | `#A9BCFF` | `#2F53B0` |
| Rechner | Ocker | `#82540A` | `#E8AE48` | `#F2C46A` | `#A8700F` |
| Werkbank | Grünspan | `#1D6857` | `#5BC7A8` | `#7AD9BD` | `#23806A` |
| Verlauf | Purpur | `#8C2C5B` | `#EA8BBA` | `#F5A3CB` | `#9A3366` |
| Start, Mehr | Blattgold | `#7C5A14` | `#D9B25A` | – | `#B8902E` |

Alle Text-Pigmente erreichen auf Blatt und Hintergrund mindestens 4.5 : 1, die Kreide auf Schiefer mindestens 6 : 1.
`[data-area]` setzt `--area` (Pigment) und `--phos` (Kreide); `.app[data-area]` zusätzlich `--ribbon`.

## Typografie

| Rolle | Schrift | Einsatz |
|---|---|---|
| Titel, Marke | Fraunces (variabel, optische Grösse, kursiv) | Seitentitel 36 px, «Codex» 54 px, Tool-Namen im Inhaltsverzeichnis, Leerstellen kursiv |
| Bedienung | Instrument Sans (variabel) | Knöpfe, Labels, Fliesstext, Leiste |
| Geheimtext | IBM Plex Mono 400/600 | Ein- und Ausgaben, Kostproben, Zahlen |

- Nur der lateinische Ausschnitt wird geladen (`src/styles/fonts.css`), damit der Offline-Cache klein bleibt.
- **Rubrizierte Initiale:** Der erste Buchstabe jedes Seitentitels steht im Pigment des Bereichs (`::first-letter`).
- **Kapitälchen-Zeile** (`.eng`, `.label`): 11.5 px, gesperrt, Grossbuchstaben.
- Rechner-Ziffern in Fraunces mit Versalziffern.

## Signatur-Elemente

- **Titelkopf** (`ToolHeader`): Raute + Kapitälchen-Zeile, Titel mit rubrizierter Initiale, darunter eine doppelte Haarlinie mit Zierstück (Punkt · Raute · Punkt).
- **Titelblatt** (Startseite): Morse-Ring, «Codex» gross, kursive Unterzeile «Werkstatt für Geheimschriften». Dahinter schimmert eine Tabula recta (Vigenère-Tafel) als Wasserzeichen.
- **Register der Bereiche:** vier Blätter mit Farbschnitt (Pigmentstreifen oben) und gerahmter Initiale.
- **Inhaltsverzeichnis** (Bereichsseiten): ein Blatt mit linierten Zeilen. Jede Zeile hat Symbol, Name und eine Kostprobe wie `CODEX → FRGHA` (`src/tools/specimens.ts`, nachgerechnet in `specimens.test.ts`).
- **Lesebändchen:** Der aktive Tab trägt ein Seidenband in der Bereichsfarbe, das über die Oberkante der Leder-Leiste hängt. Beim Wechsel fällt es kurz nach.
- **Siegel:** Suchknopf in der Leiste und auf der Startseite, «=»-Taste im Rechner.
- **Lettern:** Rechner-Tasten als Papierblöcke; Rechenzeichen im Ocker-Pigment.
- **Stempel:** Die Sicherheit der Erkennung steht schräg als Stempel auf der Schiefertafel.
- **Liniertes Papier:** Eingabefelder haben Schreibheft-Linien, die mit dem Text mitlaufen.
- **Leerstellen:** kursiver Satz mit Zierstück in Blattgold.
- **Rauten** statt Lampen: Merkzeichen in Listen, Umschaltern und Überschriften.

## App-Icon «Morse-Ring»

- Buchdeckel aus dunklem Leder mit gestrichelter Goldnaht.
- «CODEX» als Morsecode (−·−· −−− −·· · −··−) in Gold rund um einen Ring; die Lücke rechts macht den Ring zum C.
- Innen ein C in Zinnober, in der Öffnung (in der App) ein blinkender Cursor.
- Geometrie: `src/brand/morseRing.ts`, Logo in der App: `Logo.tsx`. Icons, Favicon und Startbilder erzeugt `npm run icons`.
- Statusleiste: hell `#ECE3CF`, dunkel `#14110D` (`index.html`, `settings.ts`, Manifest).

## Bewegung

- Federung `cubic-bezier(0.32, 1.4, 0.5, 1)` für Lesebändchen, Walze und Umschalter-Raute.
- Tasten drücken sich 1 px ein (60–80 ms).
- `prefers-reduced-motion`: Alle Animationen und Übergänge sind praktisch aus.

## Barrierefreiheit

- Echte `<button>`, `<a>` und `<input>` mit `<label>`.
- Dekoratives ist `aria-hidden`: Zierlinien, Tabula recta, Kostproben, Lesebändchen.
- Wischen, Ziehen und Drehen sind Zusatzwege; alles geht auch mit Antippen und Tastatur.
- Fokus sichtbar: 2 px Gold. Tipp-Ziele mindestens 44 × 44 px.
- Lighthouse Barrierefreiheit: 100.

## Umsetzung im Code

- Tokens: `src/styles/tokens.css`. Schriften: `src/styles/fonts.css`. Styles: `src/styles/app.css`.
- Die Klassennamen aus V2 bleiben (`.glass`, `.plate`, `.display`, `.led` …), nur ihr Material ist neu:
  `.glass` = Leder, `.plate`/`.card` = Blatt, `.display` = Schiefer, `.led` = Raute.
- Navigation: `GlassNav.tsx` (die «Linse» ist jetzt das Lesebändchen).
- Kostproben: `src/tools/specimens.ts`.
- Icons: `lucide-react`, 20–22 px, Strichstärke 1.9–2.
