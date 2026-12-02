# Roadmap «Codex»

## Erledigt

- **V1** (Etappen 1–8): siehe README.
- **V2 Design:** «Mechanik × Signal», Liquid-Glass-Navigation, App-Icon «Morse-Ring».
- **V2.1 Roadmap-Paket:**
  - Bilderkennung für Pigpen (Foto → Text, auf dem Gerät)
  - Face ID über Passkeys (App-Seite fertig; Einschalten im Supabase-Dashboard, siehe README)
  - Drag & Drop in der Werkbank
  - Vorsichtigere Prozentwerte bei kurzen Texten (Kalibrierung)
  - Pigpen: Ausgabe als Bild kopieren, Code-Text einfügen
  - Werkbank: Pigpen-Schritte als Symbole
  - Graph: Nullstellen, Hoch-/Tiefpunkte, Schnittpunkte, Wertetabelle
  - Neue Chiffren: Atbash, Gartenzaun (Rail Fence), Playfair, Vigenère-Autokey und Beaufort
  - Aufräumen alter Codex-Gäste in Supabase
  - Erklärung zu jeder Chiffre (Vorschlag aus dem Test)

- **V2.2:**
  - Mini-LLM als Stufe 2 der Erkennung: kleines GPT auf Zeichen-Ebene, im Browser.
    - Ohne Mini-LLM: 112/119 Fälle auf Platz 1 richtig.
    - Mit Mini-LLM: 117/119.
  - Spektrogramm: Text in Audio verstecken und finden.
  - Neue Tools:
    - Enigma, Affine Chiffre, Bacon, Polybios/Klopfcode, Spaltentransposition
    - Braille, Buchstabiertafel, Hash & Prüfsumme, Base32, Zeitstempel

## Offen

- **Umzug auf den Raspberry Pi** (Hosting und selbst gehostetes Supabase, Zugriff über Tailscale).

## Brainstorming: weitere Tools

Bereits umgesetzt: siehe V2.2. Weitere Ideen, nach Aufwand sortiert:

- **Klein:**
  - ROT47
  - Morse mit eigenen Zeichen (z. B. «0/1»)
  - Zahlwörter (123 → «einhundertdreiundzwanzig»)
  - Farben (HEX ↔ RGB ↔ HSL)
  - Text-Statistik (Zeichen, Wörter, Häufigkeit, Koinzidenzindex)
- **Mittel:**
  - Bifid und Trifid
  - ADFGVX
  - Vierquadrat (Four-Square)
  - Nihilist
  - Rail Fence mit Versatz
  - T9/Handytastatur
  - Semaphor-Flaggen (Bilder)
  - Steganografie in Bildern (LSB)
  - QR-Code erzeugen und lesen
- **Gross:**
  - Enigma knacken (Turing-Bombe, vereinfacht)
  - Playfair, Autokey und Beaufort knacken (Hill Climbing mit dem Mini-LLM)
  - Hörbares Morse in Musik versteckt finden

## Ideen aus V2.1 und V2.2

- Passkeys einschalten: Supabase-Dashboard → Authentication → Passkeys (das Tool dafür fehlt hier, siehe README).
- Mini-LLM: grösserer Korpus (mehr Alltagssprache), Kandidaten-Erzeugung durch das Modell selbst (z. B. Vigenère-Schlüssel).
- Spektrogramm: Live-Ansicht während der Aufnahme.

- Pigpen-Foto: Schräg fotografierte Blätter entzerren, Ausschnitt wählen, Symbole antippen und direkt korrigieren.
- Playfair knacken (Hill Climbing mit dem Sprachmodell); Autokey und Beaufort knacken.
- Passkeys auch in den anderen Apps derselben Domain nutzen (gleiches Konto, gleiche Relying Party).
- Ältere Gäste ohne Markierung: 6 anonyme Nutzer ohne Codex-Einträge im geteilten Projekt. Ob sie zu Codex gehören, ist nicht sicher, darum bleiben sie.
- Graph: Ableitung und Fläche unter der Kurve einblenden.
