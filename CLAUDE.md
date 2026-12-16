# StrickApp – Regeln für Claude

Werbefreie Strick-App (PWA) für iPhone und iPad. Plan: https://claude.ai/artifact/4ntKMhhDPG4YFtqbdedmpu

## Aufbau

- `frontend/` – React + TypeScript (Vite), Bulletproof-React-Struktur:
  `src/app` (Routen, Router), `src/components` (geteilte Bausteine, `ui/` = shadcn/ui),
  `src/features/<funktion>` (nur was zu dieser Funktion gehört), `src/lib`, `src/hooks`, `src/testing`.
  Features importieren **nicht** voneinander; zusammengesteckt wird in `src/app`. Keine Barrel-Dateien.
- `backend/` – Cloudflare Worker mit Hono, D1 (Drizzle), R2 für PDFs (kommt mit dem PDF-Import). Je Funktion: routes → service → repository.
- `shared/` – Zod-Schemas und Typen, die Frontend und Backend teilen.
- Daten liegen zuerst auf dem Gerät (Dexie/IndexedDB) und werden mit dem Backend abgeglichen.

## Befehle

`npm run dev` (+ `npm run dev:api` für die API) · `npm test` · `npm run check` (Biome) · `npm run format` · `npm run build`

Deploy per GitHub Action: develop → stricken-dev.pokekiste.app, main → stricken.pokekiste.app (Secret `CLOUDFLARE_API_TOKEN`).
Sync: Muss auf jedem Gerät ohne Eingabe klappen. Alle Geräte nutzen einen gemeinsamen Sync-Code (`SYNC_CODE` in `frontend/src/features/sync/sync.ts`), es gibt keinen Geräte-Knopf. Pro Projekt gewinnt die neueste Änderung; Löschen ist eine Markierung (`deleted`), damit es überall ankommt. Eigene Codes oder Login erst, wenn eine zweite Person die App nutzt.

## Regeln

- SOLID: eine Aufgabe pro Datei/Funktion, Abhängigkeiten nach innen (Routen kennen Services, nicht D1).
- shadcn/ui-Bausteine werden aus dem GitHub-Repo `shadcn-ui/ui` (`apps/v4/registry/new-york-v4/ui`) kopiert,
  Import `cn` auf `@/lib/utils` umstellen.
- Die Pokekiste (Worker `pokemon-sammlung*`) läuft im selben Cloudflare-Konto: nie anfassen.
- Commits und PRs **ohne** Claude als Co-Autor.
- Oberfläche auf Deutsch, große Tipp-Flächen, auf dem iPad PDF und Zähler nebeneinander.
- UI-Bausteine: Drawer (Vaul) für Einstellungen auf dem Handy, `toast` aus Sonner für Meldungen und „Rückgängig“,
  `useWebHaptics` aus `web-haptics/react` für Tipp-Feedback (Safari kann nicht vibrieren), `useWakeLock` beim Zählen.
- Vor jedem Merge von UI-Code: Skill `web-design-guidelines` als Review, AccessLint für Kontraste.

## Design (verbindlich)

- **Erst Entwürfe, dann Code:** Jede sichtbare Änderung zuerst als Bild-Entwurf (iPhone, hell) an Lukas, einbauen erst nach seiner Wahl.
- Quelle der Wahrheit ist `frontend/DESIGN.md` (Format: `.claude/design-references/design-md-spec.md`, prüfen mit `npx @google/design.md lint frontend/DESIGN.md`).
  Stil: „Zuckerwatte“, vertraut, cozy, professionell; zartes Rosa, Beerenrosa für Aktionen, Gold fürs aktuelle Kapitel, Quicksand, Pillenformen. Kein Dark Mode, immer hell (Lukas).
- Skills fürs Design immer nutzen (`.claude/skills/`): `impeccable` (vor jeder UI-Änderung `reference/craft-floor.md`),
  `ui-ux-pro-max` (Paletten, Schriften, UX-Regeln), Emil Kowalskis Skills für Bewegung und Mobil-Gefühl
  (`emil-design-eng`, `animate`, `mobile-native`, `apple-design`, `gestures`, `review-animations` u. a.), `web-design-guidelines` als Review.
- Vorbilder: `.claude/design-references/awesome-design-md/` (DESIGN.md echter Marken, z. B. apple, airbnb, notion) und Mobbin (mobbin.com, iOS-Apps; nur im Browser mit Login).
- Bausteine: shadcn/ui als Basis; **antd-mobile** ergänzt mobile Muster, die shadcn nicht hat (z. B. `SwipeAction`). Farben von antd-mobile über seine CSS-Variablen an unsere Tokens binden.

## So wenig Code wie möglich (ponytail)

Regeln übernommen aus [ponytail](https://github.com/DietrichGebert/ponytail), MIT License, Copyright (c) 2026 DietrichGebert.

## Before you write

Read the task and the code it touches. List every place your change must reach: callers, tests, fixtures, config, exports. Check what your change could break for users: data it would destroy or expose, callers that stop working. That is scope. Extra features are not.

## The smallest complete change

Take the first option that fully works:

1. Does it need to exist? Skip features, options and flexibility nobody asked for, and name them in one line. A vague request ("build me X") gets the smallest version that does the core job.
2. Already in this codebase (a helper, component, service, pattern)? Use it the way the surrounding code does.
3. Standard library or a platform feature? Use it, unless the project has its own. A house component beats a native widget.
4. An installed dependency? Use it. Never add a dependency for a few lines.
5. Can it be one line a reader gets at a glance? One line.
6. Otherwise: the minimum code that works.

- Be lazy about the solution, never about the change itself: finish every part the task needs, including the callers, tests and fixtures your change breaks.
- No abstraction, wrapper, type conversion, option, config, boilerplate or "for later" code nobody asked for. Keep values in the form the platform already gives you. Deletion beats addition. Keep the structure the codebase already has: its layers, interfaces and conventions.
- The shortest working diff wins, once you know everything it must touch. A one-liner that needs decoding is not short.
- Comment only the why the code cannot show, in one line.
- Bug fix: before you edit, grep every caller of the function you touch, then fix the root cause once in the shared code.
- Code you move or merge keeps its error handling and validation.
- Between options of equal size, take the one that is correct on edge cases.
- Lazy code without its check is unfinished: new non-trivial logic (a branch, a loop, a parser, money or security, or a whole new script or app) leaves one small test or an assert-based self-check. Trivial changes need none.
- A shortcut with a known limit gets a code comment in this form: `shortcut: <the limit>, <when to upgrade>`.

Never cut: validation at trust boundaries, error handling that prevents data loss, security, accessibility, the calibration real hardware needs, anything the user asked for.
