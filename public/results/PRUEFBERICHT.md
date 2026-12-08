# Skyforge – tatsächlicher Prüfstand

Stand: 29.–30.11.2026.

## Was läuft

- Die bestehende Three.js-Engine läuft in der Next.js-basierten Vorschau über einen kleinen Adapter unter `src/pages/index.tsx`. Das Spiel wurde nicht durch eine Website oder ein Mockup ersetzt.
- Der Vorschau-Server kompiliert die Spielroute und beantwortet `/` mit HTTP 200.
- Vite ist installiert: `vite/6.4.6 linux-x64 node-v22.23.5`. Der frühere Fehler `vite: not found` ist in dieser Umgebung nicht mehr vorhanden.
- Der eigenständige Vite-Einstieg (`index.html`, `src/main.ts`) ist weiterhin im Quellcode enthalten.

## Tatsächlich ausgeführte Browserprüfungen

Chrome mit WebGL 2 und Software-Grafikadapter. Das Spiel aktiviert dort automatisch die leichtere Darstellung. Alle Tests bedienen die echte Spiellogik über Eingaben; es gibt keine Teleportation und kein Abschalten von Kollisionen.

### Zwölf grundlegende Prüfungen: bestanden

Initialisierung, WASD-Bewegung, Sammeln eines Energiekerns, Sprung und Landung, angehaltene Zeit während der Pause, Fortsetzen, Ton-Schalter, R-Rückkehr, Sturz mit Herzverlust und automatischem Respawn, Game-over nach drei Herzen, neuer Versuch vom Checkpoint und vollständiger Neustart.

Ergebnisse: `browser-tests.json`.

### Vollständiger Parcours: bestanden

Ein automatisierter Durchlauf mit simuliertem Gamepad-Stick und Sprungtaste erreichte:

- beide Checkpoints;
- sämtliche Sprungplattformen, einschließlich der beweglichen Plattform;
- 18 von 18 Energiekernen;
- den regulären Gewinnzustand am Zielportal.

Der Lauf enthielt fünf Stürze und echte Wiederholungen an den Checkpoints. Die Hindernisse wurden nicht umgangen oder deaktiviert. Das Ergebnis ist kein fehlerfreier Speedrun und kein Hardware-Gamepad-Test.

Ergebnisse einschließlich Einzelschritten und Wiederholungen: `course-tests.json`.

### Vier Kamera-/Touch-Prüfungen: bestanden

Kameradrehung mit kamerarelativer Bewegung, sichtbare Touch-Steuerung, Bewegung per Touch-Stick und Touch-Sprung mit Landung. Touch wurde mit echten Touch-Ereignissen in einem emulierten mobilen Chrome-Viewport mit 390 × 844 CSS-Pixeln geprüft, nicht auf einem physischen Smartphone.

Ergebnisse: `touch-camera-tests.json`.

In diesen drei Testsuiten wurden keine JavaScript-Ausnahmen erfasst.

## Visuelle Prüfung und Nachweise

Die tatsächlich gerenderte Spielszene wurde visuell geprüft: warmer Wolkenhimmel, roter metallischer Laufsteg, türkisfarbene Figur, schwingende Zahnradsägen und schwebende Industrieanlagen. Enthalten sind Desktop-, Checkpoint-, Kamera-, Mobil- und Gewinn-Screenshots.

`skyforge-gameplay.webm` ist eine rund 32 Sekunden lange, unbearbeitete Browseraufnahme ohne Ton. Sie zeigt reale Bewegung, Sprünge, Sammeln, Kameradrehung, Rückkehr und Pause. Die originalen Chrome-Compositor-Frames wurden mit ihren ursprünglichen Zeitstempeln aufgezeichnet und anschließend als WebM codiert. Es wurden keine Schnitte, Beschleunigungen oder generierten Zwischenbilder verwendet. Die Software-Grafik begrenzt die sichtbare Bildrate.

Der direkte Bildschirmrekorder meldete eine beendete Sitzung; der Live-Videoencoder brach wegen Rückstand ab. Deshalb wurde die dokumentierte Compositor-Aufnahme verwendet. Details stehen in `recording.json`.

## Nicht als erfolgreich bestätigt

Der letzte Aufruf der kombinierten Vorschau-/Produktionsbuild-Prüfung endete mit einem Infrastruktur-Timeout nach 600.000 ms. Es liegt daraus kein erfolgreicher separater Vite-Produktionsbuild vor. Die unabhängig danach ausgeführten Browserprüfungen und die laufende Vorschau sind davon zu unterscheiden.

Das Quellcode-Archiv ist vollständig mit Assets, Lockfile, Startanleitung und Testskripten, enthält aber bewusst kein als geprüft ausgegebenes vorkompiliertes `dist/`. Lokale Befehle für Installation, Start und Build stehen in der README.
