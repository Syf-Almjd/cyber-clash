# Contributing to Cyber Clash

Thanks for wanting to make the arena better. Small, focused PRs get merged fastest.

## Set up

```bash
cd web && npm install && npm run dev     # http://localhost:3000
```

Before you open a PR, run the same checks CI runs:

```bash
npm test && npm run typecheck && npm run build
```

If you touched `mobile/`: `flutter analyze && flutter test`.

## Where things go

| You want to… | Edit |
|---|---|
| Add or change a command | `web/lib/arena/commands.ts` (spec, usage, `man` text) and `web/lib/arena/terminal.ts` (interpreter) |
| Change a unit, cost or cooldown | `web/lib/arena/cards.ts` |
| Change damage or weakness rules | `web/lib/arena/combat.ts`, `web/lib/arena/patching.ts` |
| Change what Pip or The Boss say | `web/lib/arena/ai-helper.ts`, `web/lib/arena/ai-tactics.ts` |
| Change how something looks | `web/lib/arena/sprites.ts`, `tower-sprite.ts`, `effects.ts`, or `web/features/arena/` |

## Rules of the arena

1. **The engine stays pure.** Nothing in `web/lib/arena` imports React or touches the DOM, except the canvas renderer and the sound module. Game rules belong in the engine, not in components.
2. **Every rule change comes with a test** in `web/lib/arena/simulation.test.ts`. Assert on what the player sees: state, terminal output, telemetry.
3. **Keep study mode fair.** Anything that changes Manual, Auto AI or Co-op Coach must behave identically for every participant. No randomness that differs between runs, and no LLM calls in the study path.
4. **Flat style only.** Solid colours, ink outlines, hard offset shadows. No gradients, glow or blur, in CSS or on the canvas.
5. **Commands should feel real.** Use a syntax a security person would recognise, and give each one a `real:` line that explains the concept it's based on.

## Reporting bugs

Open an issue with the commands you typed and what you expected. For security vulnerabilities, see [SECURITY.md](SECURITY.md).
