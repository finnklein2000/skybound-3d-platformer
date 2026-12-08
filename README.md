# SKYFORGE – Glut über den Wolken

Ein kurzes Third-Person-3D-Plattform-Abenteuer mit Three.js. Das Spiel läuft vollständig im Browser. Es benötigt keinen Spielserver, kein Konto und keine API-Schlüssel.

## Lokal starten

Voraussetzung: Node.js 22.14 oder neuer und npm.

1. Das Projektarchiv entpacken und im entpackten Ordner ein Terminal öffnen.
2. `npm install` ausführen.
3. `npm run dev` ausführen.
4. `http://localhost:3000` im Browser öffnen.

`npm run typecheck` prüft den TypeScript-Code.
`npm run build` prüft den Code und erzeugt die statisch auslieferbare Version unter `dist/`.
`npm run preview -- --host 0.0.0.0 --port 3000` startet die gebaute Version.

Für reproduzierbare Abhängigkeiten ist außerdem `pnpm-lock.yaml` enthalten. Mit pnpm: `pnpm install --frozen-lockfile`, anschließend `pnpm dev`.

Das Verzeichnis `dist/` muss über einen HTTP-Server ausgeliefert werden; ein direkter Doppelklick auf die HTML-Datei ist wegen ES-Modulen nicht ausreichend.

## Steuerung

| Aktion | Tastatur / Maus |
| --- | --- |
| Bewegen | WASD oder Pfeiltasten |
| Springen | Leertaste |
| Schneller laufen | Umschalt |
| Kamera drehen | Maus ziehen oder Q / E |
| Kameraabstand | Mausrad |
| Pause / Fortsetzen | Esc oder P |
| Zum Checkpoint zurück | R |
| Ton umschalten | M |

Auf Touch-Geräten erscheinen ein Bewegungsstick und eine Sprungtaste. Gamepads werden über den linken Stick, die untere Aktionstaste und den rechten Stick unterstützt.

## Spielziel

Folge den roten Plattformen zum Himmelskern. Die beiden Signalfeuer sind automatische Checkpoints und füllen die drei Herzen auf. Sammle unterwegs bis zu 18 Energiekerne. Nach einem Sturz setzt das Spiel am letzten Checkpoint fort; nach drei verlorenen Herzen kannst du dort neu ansetzen. Das Zielportal schließt die Expedition ab. Danach ist ein vollständiger Neustart möglich.

## Projekteinstiege

- `index.html` und `src/main.ts`: eigenständiges Vite-Spiel.
- `src/pages/index.tsx`: kleiner Adapter für eine Next.js-basierte Vorschau. Er lädt unverändert dieselbe Spiel-Engine, keine Website.
- `src/game/`: Welt, Figur, Kamera, Spiellogik, Anzeige, Effekte und Klang.
- `src/engine/`: feste Zeitschritte und Eingabe.
- `public/assets/generated/skyforge-cloud-panorama.webp`: enthaltenes Wolkenpanorama.

Das Projekt verwendet WebGL 2. Aktuelle Desktop-Browser mit Hardwarebeschleunigung sind empfohlen. Die Oberfläche ist deutsch. Die Signalfeuer speichern den Fortschritt für die laufende Sitzung, nicht dauerhaft.

Auf Software-Grafikadaptern aktiviert das Spiel automatisch eine leichtere Darstellung mit Schatten, aber ohne Bloom. Sie lässt sich auch mit `?quality=low` an der Spieladresse einschalten.

Die Geräuschkulisse wird lokal mit Web Audio erzeugt. Das Wolkenpanorama wurde für dieses Projekt erzeugt; alle Spielmodelle und Effekte entstehen aus 3D-Geometrie und Shadern.

## Browserprüfungen und Archive

`scripts/test-browser.mjs` prüft Bewegung, Sprung, Sammelobjekte, Pause, Respawn, Game-over und Neustart über einen bereits laufenden Chrome-Browser mit Remote-Debugging. `scripts/test-course.mjs` steuert den echten Parcours mit simuliertem Gamepad-Eingang, ohne Figurenpositionen oder Kollisionen zu verändern. Beispiel: `CDP_PORT=9222 node scripts/test-browser.mjs`. Das Spiel muss dafür unter `http://localhost:3000` laufen.

`python3 scripts/package-release.py` erstellt ein Quellcode-Archiv mit Assets und ein separates Archiv aller vorhandenen echten Screenshots und Testergebnisse unter `public/downloads/`. Es installiert keine Abhängigkeiten und startet keinen Server.

Das Quellcode-Archiv enthält keine vorinstallierten `node_modules` und ist nicht mit einem vorkompilierten Produktions-Build gleichzusetzen. Der konkrete Prüfstand ist in den beigefügten Testergebnissen dokumentiert.
