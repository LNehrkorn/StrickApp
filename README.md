# Stricken

Werbefreie Strick-App für iPhone und iPad: Projekte mit Kapiteln, ToDos und Zählern, dazu der Import von PDF-Anleitungen.
Läuft als Web-App vom Home-Bildschirm unter **stricken.pokekiste.app**, komplett auf Cloudflare (Worker, D1, R2).

| Teil        | Technik                                                                               |
| ----------- | ------------------------------------------------------------------------------------- |
| `frontend/` | React, TypeScript, Vite, Tailwind, shadcn/ui, Dexie, pdf.js, dnd-kit, vite-plugin-pwa |
| `backend/`  | Cloudflare Worker mit Hono, D1 über Drizzle, R2 für PDFs                              |
| `shared/`   | Zod-Schemas für beide Seiten                                                          |

```sh
npm install
npm run dev        # App auf http://localhost:5173
npm run dev:api    # Worker lokal (nach npm run build)
npm test
npm run check      # Biome: Lint + Format
```
