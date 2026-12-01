# Roadmap «Codex»

Nicht Teil von Version 1. Wird nach V1 priorisiert.

- **Mini-LLM** als zweite Stufe der Erkennung (bewertet die Top-Kandidaten aus der Statistik). Andockpunkt: `DetectStage` in `src/detect/detect.ts` – eine Stufe bekommt Eingabe und Kandidaten und darf deren `logP` anpassen; die Prozentwerte werden danach neu normiert.
- **Spektrogramm:** Text in Audio verstecken und darin finden
- **Bilderkennung für Pigpen** (Foto → Text)
- **Face ID** über Passkeys
- **Drag & Drop** in der Werkbank
- **Umzug auf den Raspberry Pi** (Hosting + selbst gehostetes Supabase, Zugriff über Tailscale)
- Weitere Codes, Umrechner und Tools (Brainstorming folgt)
- Ausgefeiltes Design

## Ideen aus der Entwicklung von V1

- Prozentwerte der Erkennung bei sehr kurzen Texten vorsichtiger machen (Kalibrierung, z. B. mit der LLM-Stufe)
- Pigpen: Ausgabe als Bild kopieren; Pigpen-Code-Text einfügen statt nur Symbol-Tastatur
- Werkbank: Pigpen-Schritte als Symbole statt Code-Text anzeigen
- Graph: Nullstellen, Extrempunkte und Schnittpunkte markieren; Wertetabelle
- Weitere Varianten bekannter Chiffren (Vigenère-Autokey, Beaufort) und weitere Klassiker (Atbash, Rail Fence, Playfair)
- Aufräumen alter anonymer Gast-Nutzer in Supabase (z. B. geplante Funktion, die Gäste ohne Einträge nach 30 Tagen entfernt)
