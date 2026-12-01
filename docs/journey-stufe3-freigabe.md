# Stufe 3: Freigabe der Commit-Betreffe

Anhaken (`- [x]`) = der Betreff erscheint live, wörtlich so, wie er hier steht.
⚠ = bitte genau ansehen (interne Pfade, Bug-/Sicherheitsdetails, Namen Dritter wie Firmen, Plattformen, Personen).
Danach `node scripts/build-journey.mjs` erneut laufen lassen.

## YourBrand (alt)

- [x] 3416dfa · 2026-08-05 · ⚠ fix(seeds): batch seed-extra-users.ts inserts so SEED_USERS=100000 works
- [x] 2c622b7 · 2026-09-10 · ⚠ feat(bcrypt): isolate bcrypt in a dedicated piscina worker-thread pool
- [x] 0904cd0 · 2026-10-27 · ⚠ fix(resilience): Chat-Race, 23P01, FK-Indexes, media/pending, Auth-Pool
- [x] 16b2308 · 2026-10-27 · perf(chat): getConversations LATERAL JOIN statt korrelierter MAX-Subquery
- [x] 785f347 · 2026-10-28 · perf(discover): Deck-Rangliste 5 min je Nutzer in Redis cachen
- [x] 5375b08 · 2026-10-28 · ⚠ perf: Lastabwurf gegen Kippen unter Überlast, /tenant-Micro-Cache, CPU-Prioritäten
- [x] a587999 · 2026-10-28 · chore(loadtest): prod-Image, Postgres-Tuning, heavy-Gate 8, nginx-Log in Datei
- [x] 10af530 · 2026-10-28 · ⚠ perf(auth): bcrypt-Kosten 12 → 10, alte Hashes beim Login umhashen

## Lastgenerator

- [x] fc9c266 · 2026-10-22 · feat: Loadtest aus YourBrand als Engine mit austauschbaren Zielen
- [x] 0b61179 · 2026-10-22 · ⚠ feat(cpp): CLI-Optionen, Validierung, --help, tokens.csv einlesen
- [x] 76cc945 · 2026-10-23 · feat(loadgen): Full Load und Auswahl über den Endpunkt-Katalog
- [x] a5ff9d1 · 2026-10-23 · feat(cpp): epoll-Worker, Threads und Fortschritt — loadgen v1 lauffähig
- [x] 701241a · 2026-10-23 · ⚠ feat(cpp): Web-UI für loadgen (./run ui, :4455)
- [x] 1f350a6 · 2026-10-26 · feat(check): Lasttest als Regel
- [x] 4d1e938 · 2026-10-27 · feat(yourbrand): gewichteter Mix, Chat-Vorbereitung, --weights-Option
- [x] ee2bf78 · 2026-10-29 · ⚠ feat(loadgen): --auth-cookie for session logins, target yourbrandrewrite

## Tschobbo

- [x] 4612b15 · 2026-06-30 · ⚠ feat(scrapers): add LinkedIn adapter
- [x] 11c344f · 2026-06-30 · ⚠ fix(devjobs-at): __reactRouterContext + Streaming-State-Polling
- [x] bac0990 · 2026-07-01 · ⚠ fix(jobs-at): HTML fallback for detail pages without JSON-LD
- [x] a30dead · 2026-07-01 · ⚠ feat(scrapers): add AMS adapter
- [x] 2f1dc3c · 2026-07-02 · feat(filter): regex als Default-Filtermodus statt llama
- [x] 25b4b3e · 2026-09-30 · ⚠ feat(scrapers): add stepstone.at adapter
- [x] 8a4081c · 2026-11-14 · ⚠ feat(scrapers): Remote-Portale RemoteOK, Remotive, WWR, Jobicy, Himalayas, Arbeitnow, linkedin-remote
- [x] 54cebaf · 2026-11-25 · feat(postfach,nachfass): Positiv-Tab mit Antwort-Vorschlag, Nachfass als Newsletter

## kev.dev

- [x] cdbab47 · 2026-09-20 · Add "PROJEKTE" floor headline that stands up into a fixed page heading, harden mobile
- [x] 8cfaf09 · 2026-09-29 · feat(mobile): SAOS color-fill loader — blocks scroll until page is ready
- [x] 4d273d8 · 2026-10-30 · feat(contact): Schädel im Kontakt, ein Sägeblatt tief drin, Raketenfeuer, drehbar (#73)
- [x] 7fcbab0 · 2026-10-31 · feat(website): Kontakt-Schädel überarbeitet, Performance-Runde
- [x] a93b6c3 · 2026-10-31 · perf(hero): Cloth rechnet auf flachen Arrays statt Objekten
- [x] 38df463 · 2026-11-02 · ⚠ feat(routes): adhdActivated als Startseite mit Unterrouten, Portfolio auf /lessAdhd
- [x] 09986fd · 2026-11-10 · feat(testFable5.2): adhdActivated in laut – Shake, Flash, Funken, Glow, Shine
- [x] 1ced5fe · 2026-11-29 · ⚠ refactor: Seiten in pages/<name>/, geteilte Module in src/, Aufräumen

## Agent Tile

- [x] f460573 · 2026-11-10 · Umbau: agent-tile als ein Electron-Fenster (Webview, Terminal-Panes mit Glow, Panel)
- [x] 657579a · 2026-11-10 · Step 4: Quickshell-Panel mit aktiven Sessions, Subagents, Buttons und Blur
- [x] 8a6e707 · 2026-11-10 · App: Warnung bei Sessions draußen mit Übernahme, Abschnitt Zuletzt; agentd liefert pid
- [x] 942aba4 · 2026-11-10 · App: × blendet Panes nur aus, Panel ab 3 Terminals links, Diff-Ansicht pro Pane
- [x] 42bad48 · 2026-11-10 · ⚠ Step 2: agentd schreibt state.json mit Sessions und Subagents
- [x] ef8c4f6 · 2026-11-11 · App: Fenstersteuerung wie Hyprland, Sessions laufen in tmux und überleben die App
- [x] 274354a · 2026-11-13 · ⚠ Terminal: Kopieren per Maus/Doppelklick/Strg+Shift+C/V, Mausrad über tmux, Drag and Drop, Titel in /color-Farbe
- [x] b1ff61a · 2026-11-22 · ⚠ Strg+Plus/Minus/0 zoomt die fokussierte Kachel (Terminal-Schrift, Webseite, Panel), bleibt über Neustarts

## Userscripts

- [x] d9bdeb1 · 2026-04-15 · ⚠ initial release : AniworldAddon v0.7
- [x] 44e3489 · 2026-04-15 · v0.8 release
- [x] 74def48 · 2026-04-16 · added : Notificaton before skip / autoplay on skip to next episode
- [x] 8d09418 · 2026-04-23 · deleted dead code, made watched episode marking dynamic and editable
- [x] f651123 · 2026-06-09 · new verson 0.83
- [x] e09b91c · 2026-06-17 · fix: intro skip, fullscreen settings, F-hotkey, settings cleanup
- [x] 4b6e6f1 · 2026-06-17 · fix: remove player.play() from auto-skip to prevent conflict with handleAutoplay
- [x] 5c12cbd · 2026-07-07 · ⚠ Replace with AniScript Lite (ScriptCat) 1.0.0, rewrite README

## Oskalizer

- [x] f60a8c9 · 2026-10-10 · ⚠ feat(ton): Piper-Stimme Thorsten statt espeak-ng, espeak als Ersatz
- [x] 6462467 · 2026-11-10 · feat(tiere): echte CC0-Tierfotos und -laute
- [x] 2b0f046 · 2026-11-11 · feat(tiere): Tiervideos
- [x] f12992f · 2026-11-11 · feat(tiere): vier Tiere pro Taste
- [x] dce375a · 2026-11-11 · fix(laute): Rumpeln statt Tier, kaputte Laute raus
- [x] 0e98b2f · 2026-11-12 · feat(tiere): Affe und Katze auf jeder Taste, keine Zoo-Videos
- [x] f9e0c28 · 2026-11-14 · feat(tiere): freie Videos und Fotos für Affen und Katzen
- [x] 1c25af5 · 2026-11-19 · feat(wirbel): Modus Wirbel mit fallenden Buchstaben, Enter liest nicht mehr vor
