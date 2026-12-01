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
