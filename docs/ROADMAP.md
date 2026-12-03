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

- **V2.3:**
  - Knacken: Playfair (Simulated Annealing mit Vierergruppen), Autokey, Beaufort, Enigma (vereinfachte Turing-Bombe mit Crib oder Koinzidenzindex + Steckerbrett)
  - Mini-LLM mit 120 000 Alltagssätzen (Tatoeba) neu trainiert: auf Alltagssätzen 2.25 statt 2.81 Bit pro Zeichen
  - Neue Tools: ROT47/ROT18, Bifid, Trifid, ADFGVX/ADFGX, Vierquadrat, Nihilist, Zahlwörter, Farben, Text-Statistik, Handy-Tastatur (T9), Winkeralphabet, Bild-Steganografie, QR-Code
  - Gartenzaun mit Versatz, Morse mit eigenen Zeichen, Morse in Audiodateien (auch unter Musik), Live-Spektrogramm
  - Pigpen-Foto: automatisch geradeziehen, Perspektive über vier Ecken entzerren
  - ROT47 in der automatischen Erkennung
  - 6 alte anonyme Test-Gäste in Supabase gelöscht (vorher geprüft: keine Daten in anderen Apps)

- **V2.4:**
  - Playfair knacken auch auf Englisch: Vierergruppen je Sprache aus rund 30 Mio. Buchstaben, neue Suche (feste Temperatur, Neustarts, Nachpolieren), Sprache und Dauer wählbar
  - Allgemeine Substitution mit Knacken und Nachbessern per Antippen
  - Koordinaten: DD, DMM (Geocaching), DMS, LV95, LV03, UTM, Wegpunkt-Projektion, Entfernung und Richtung
  - T9: Vorauswahl nach Satzzusammenhang (Mini-LLM)
  - Winkeralphabet: Figuren mit zwei Schultern

- **V2.5 (Prüfung und Ausbau, Dezember 2026):**
  - 25 Fehler behoben (Sync, Konto, Worker, Sicherheit inkl. Content-Security-Policy, Rechner, Oberfläche)
  - Symbol je Tool, «Mehr» als eigener Tab mit allen Tools und Filter, zuletzt benutzte Tools, Rechner genauer (1÷0, Rundung)
  - Einfügen/Leeren an jeder Eingabe, Ergebnis «Als Eingabe» übernehmen, Beispiele als «z. B. …»
  - A1Z26 mit Wortwerten, Quersumme und digitaler Wurzel; Erkennung → Werkbank
  - Erkennung: Ketten aus zwei Schichten (z. B. Base64 → Caesar), Rückwärts, URL-Kodierung, Chiffre-Fingerabdruck
  - Koordinaten: Formel mit Variablen (A, B, …), Kreuzpeilung
  - Neue Tools: Wortmuster & Anagramme, Symbol-Alphabete (Rosenkreuzer, Maya-Zahlen)
  - Bifid und Vierquadrat knacken, Schlüsselwort per Wörterbuch raten (Vigenère, Playfair, Bifid)
  - Fall-Notizbuch je Rätsel/Geocache (Notizen, Variablen, Ergebnisse; synchronisiert)
  - CI: Erkennungs-Benchmark, End-to-End-Tests (Chromium, WebKit, offline), RLS-Tests, Grössen-Budget, Lighthouse

## Offen

- **Umzug auf den Raspberry Pi** (Hosting und selbst gehostetes Supabase, Zugriff über Tailscale).

## Brainstorming: weitere Tools

Alle bisherigen Ideen sind umgesetzt (siehe V2.2 und V2.3). Neue Ideen:

- **Klein:**
  - Vigenère mit Ziffern-Schlüssel (Gronsfeld)
  - Leetspeak und Spiegelschrift
- **Mittel:**
  - Templer-Chiffre und Tanzende Männchen (bisher weggelassen: es gibt kein einheitliches vollständiges Alphabet)
  - Hill-Chiffre (Matrizen) mit Knacken über bekannte Paare
  - Homophone Substitution knacken
  - Spaltentransposition knacken (Schlüssellänge + Vierergruppen)
  - DTMF-Töne (Telefon-Wahltöne) aus Audio erkennen
- **Gross:**
  - Enigma mit Ringstellung und Steckerbrett beim Crib (echte Bombe mit Menüs)
  - Playfair: kurze englische Texte (unter 200 Buchstaben) zuverlässiger

## Ideen aus V2.3

- T9: eigene Wörter merken.
- Bild-Steganografie: Passwort (Bits verteilt nach Schlüssel), mehrere Bits pro Kanal.
- QR: WLAN- und Kontakt-Codes als Formular.
- Morse in Musik: mehrere Sender gleichzeitig, Anzeige im Spektrogramm markieren.
- Pigpen-Foto: einzelne Symbole antippen und korrigieren.
- Graph: Ableitung und Fläche unter der Kurve einblenden.
