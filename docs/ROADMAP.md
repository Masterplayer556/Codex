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

## Offen

- **Mini-LLM** als zweite Stufe der Erkennung (bewertet die Top-Kandidaten aus der Statistik). Andockpunkt: `DetectStage` in `src/detect/detect.ts`.
- **Spektrogramm:** Text in Audio verstecken und darin finden.
- **Umzug auf den Raspberry Pi** (Hosting und selbst gehostetes Supabase, Zugriff über Tailscale).
- **Weitere Codes, Umrechner und Tools** (Brainstorming folgt).

## Ideen aus V2.1

- Pigpen-Foto: Schräg fotografierte Blätter entzerren, Ausschnitt wählen, Symbole antippen und direkt korrigieren.
- Playfair knacken (Hill Climbing mit dem Sprachmodell); Autokey und Beaufort knacken.
- Passkeys auch in den anderen Apps derselben Domain nutzen (gleiches Konto, gleiche Relying Party).
- Ältere Gäste ohne Markierung: 6 anonyme Nutzer ohne Codex-Einträge im geteilten Projekt. Ob sie zu Codex gehören, ist nicht sicher, darum bleiben sie.
- Graph: Ableitung und Fläche unter der Kurve einblenden.
