# Cyber Clash · web

The browser game: Next.js 16, React 19, strict TypeScript, Canvas 2D and Web Audio. See the [root README](../README.md) for the full tour.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # engine tests (node:test + tsx)
npm run typecheck
npm run build
```

| Path | What |
|---|---|
| `app/` | Routes: `/` and `/play` (arena), `/study` (study flow) |
| `features/arena/` | React UI: lobby, HUD, onboarding, post-match report, `use-arena` game loop |
| `lib/arena/` | Pure engine: `simulation.ts`, `terminal.ts`, `commands.ts`, combat, AI, telemetry, renderer |
| `features/game/`, `lib/game/` | The defend → attack → review study prototype and quiz data |
