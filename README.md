<p align="center">
  <a href="https://cyberclash-game.vercel.app"><img src=".github/assets/banner.svg" alt="Cyber Clash: type real security commands, scan weaknesses, patch towers, smash the Mainframe" width="100%"></a>
</p>

<p align="center">
  <a href="https://cyberclash-game.vercel.app"><img alt="Play now" src="https://img.shields.io/badge/%E2%96%B6%20PLAY%20NOW-cyberclash--game.vercel.app-6fbf73?style=for-the-badge&labelColor=12141b"></a>
</p>

<p align="center">
  <a href="https://github.com/Syf-Almjd/cyber-clash/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Syf-Almjd/cyber-clash/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-f2c230?labelColor=12141b"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-f3efe6?logo=nextdotjs&logoColor=white&labelColor=12141b">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-4a90d9?logo=react&logoColor=white&labelColor=12141b">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-4a90d9?logo=typescript&logoColor=white&labelColor=12141b">
  <img alt="Flutter + Flame" src="https://img.shields.io/badge/Flutter-Flame-4a90d9?logo=flutter&logoColor=white&labelColor=12141b">
  <img alt="Zero image assets" src="https://img.shields.io/badge/image%20assets-0-e5533d?labelColor=12141b">
</p>

<p align="center">
  <b>A real-time red-vs-blue tower fight with no buttons to click. You win by typing security commands into a terminal.</b><br>
  <sub>Scan with <code>nmap</code>. Read the IDS log. Patch the right weakness. Drop a <code>cve-2026</code> on the enemy Mainframe before the clock runs out.</sub>
</p>

<p align="center">
  <img src=".github/assets/demo.gif" alt="Cyber Clash in AUTO AI mode: the AI types commands, explains why, and units fight across two lanes" width="88%">
</p>

---

## Contents

- [Why it exists](#why-it-exists)
- [How to play](#how-to-play)
- [Three ways to play: the human–AI experiment](#three-ways-to-play-the-humanai-experiment)
- [Under the hood](#under-the-hood)
- [Run it locally](#run-it-locally)
- [Project layout](#project-layout)
- [Roadmap](#roadmap) · [Contributing](#contributing) · [License](#license)

## Why it exists

Most security training is a slide deck followed by a quiz. Cyber Clash teaches the same ideas the way a SOC analyst meets them: **under time pressure, with partial information, and with an AI assistant whose advice you still have to judge.**

It is also a research instrument. The same match can be played **manually**, **fully automated by an AI**, or **human + AI coach**, so we can measure whether working *with* an AI makes people faster and more accurate than working alone, or than watching the AI do it. Every match exports clean telemetry (CSV/JSON) for analysis.

<table>
  <tr>
    <td width="50%"><img src=".github/assets/battle.png" alt="Co-op coach mode: the terminal, the AI helper Pip, and The Boss calling out a weak tower"></td>
    <td width="50%"><img src=".github/assets/lobby.png" alt="Lobby: pick Co-op Coach, Manual or Auto AI and hit Battle Now"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Co-op Coach.</b> You type; Pip suggests; The Boss calls out mistakes.</sub></td>
    <td align="center"><sub><b>Lobby.</b> Pick a mode and get into a fight in one click.</sub></td>
  </tr>
</table>

## How to play

Each side defends **three towers**: two outer towers and a **Mainframe**. A match lasts **3 minutes**, bandwidth doubles in the last 60 seconds, and a tie goes to sudden death. Every command costs **bandwidth (BW)** and has its own cooldown.

```console
$ nmap -sV left
ok: Port Drones deployed on left lane (-2 BW, cooldown 3s)
[IDS] sqlmap activity on left lane (SQLi)
$ patch left --accept sqli
ok: Blue Firewall now keeps only a SQLi weakness (-2 BW)
$ phish right
ok: Phish Swarm deployed on right lane (-3 BW, cooldown 4s)
$ ai what should I do
AI> A Red unit is heading down the left lane. Intercept it.
AI> suggested: edr left   (press Tab on an empty line to load it)
```

| Command | What it does |
|---|---|
| `nmap -sV <lane>` | Send scout drones. Reveals hidden (`???`) enemy tower weaknesses. |
| `phish` · `sqlmap` · `rootkit` `<lane>` | Attack units. Hitting the matching weakness deals **1.75× damage**. |
| `edr <lane>` · `iptables -A INPUT -j DROP <lane>` | Defensive units that hold a lane against incoming attackers. |
| `cve-2026 <lane\|core\|incoming-lane>` | A zero-day strike: hit a lane, the enemy Mainframe, or units pushing at you. |
| `sys-patch --hotfix <lane>` | Repair a damaged tower. |
| `patch <left\|right\|core> --accept <type>` | Pick the **one** weakness a tower keeps. Choose based on what Red is fielding. |
| `status` · `help` · `man <cmd>` · `ai <question>` · `clear` | Situational awareness, docs and the AI helper. |

**The skills it trains:** reconnaissance before committing, matching an exploit to a weakness, reading attack evidence in the `[IDS]` log, and prioritising patches on a budget. Wrong syntax costs nothing, and the terminal explains what you got wrong. `Tab` autocompletes.

Scripted incidents hit **at the same moment for every player** (a CVE at 0:40, another at 1:35, a bandwidth surge at 2:20), so results stay comparable across participants.

## Three ways to play: the human–AI experiment

| Mode | Who types | AI helper (Pip) | AI coach (The Boss) |
|---|---|---|---|
| 🟡 **Co-op Coach** | You | Suggests a command and explains why; never acts for you | Steps in **only** when you make a mistake |
| 🔵 **Manual** | You | Off | Off |
| 🔴 **Auto AI** | The AI, with a `why:` line for every command | n/a | Off |

These map to points on Parasuraman, Sheridan & Wickens' *levels of automation* model. The design question: **does human-centred orchestration beat both full manual control and full automation**, on speed, on accuracy and on what the player actually understands afterwards?

The AI helper and coach are **deterministic and rule-based on purpose**. An LLM would add latency, run-to-run variance and the occasional hallucination, all of which would contaminate a between-subjects study. Every participant in the same state gets the same advice, instantly.

Each match logs `scans`, `patches`, `mistakes`, `threatsCounteredPerMin`, `cmdsTyped`, `cmdErrors`, `aiQueries`, `manLookups`, `coachInterventions`, `helperFollows`, crowns and tower integrity, and exports them as CSV or JSON. A separate pre/post knowledge quiz and survey flow lives at [`/study`](https://cyberclash-game.vercel.app/study).

📄 Full write-ups: [game design review](docs/game-design-review.md) · [study protocol](docs/study-protocol.md) · [arena rules](docs/arena.md)

## Under the hood

```mermaid
flowchart LR
    subgraph UI["features/arena (React)"]
        T["Terminal input"] --> H["use-arena hook<br/>rAF game loop"]
        H --> HUD["HUD · Lobby · Post-match"]
    end
    subgraph Engine["lib/arena (pure TypeScript, no React, no DOM)"]
        I["terminal.ts<br/>command interpreter"] --> S["simulation.ts<br/>stepArena(state, dt)"]
        S --> C["combat · patching<br/>incidents · cooldowns"]
        S --> AI["ai-tactics · ai-helper<br/>Red AI, Pip, The Boss"]
        S --> TL["telemetry.ts<br/>CSV / JSON export"]
    end
    subgraph Draw["Canvas 2D"]
        R["renderer · sprites<br/>tower-sprite · effects"]
    end
    H -- "runCommand()" --> I
    H -- "stepArena()" --> S
    H -- "draw(state)" --> R
```

**Engineering notes**

- **The game is a pure function of its state.** `lib/arena` has no React and no DOM. `stepArena(state, dt)` advances the world, and `runCommand(state, text)` interprets a typed line. That is why the engine is fast to unit-test and was easy to port to Flutter.
- **Zero image or audio assets.** Every tower, unit, river and explosion is drawn procedurally on a `<canvas>` with a small draw kit (flat fills, ink outlines, hard offset shadows; no gradients, glow or blur). Sound effects are synthesized live with the Web Audio API. The whole game ships as static HTML/JS.
- **A real command parser, not string matching.** Commands have usage specs, lane and target validation, cost and cooldown checks, and helpful errors. Mistyped commands are counted as telemetry instead of being punished.
- **One ruleset, two clients.** [`mobile/`](mobile) is a Flutter + Flame port with the same commands, weaknesses and patch logic, with its own view-model tests.
- **Strict TypeScript, no runtime dependencies beyond React and Next.js.**

| | |
|---|---|
| **Web** | Next.js 16 (App Router, every route prerendered static), React 19, TypeScript (strict), Canvas 2D, Web Audio |
| **Mobile** | Flutter 3 + Flame |
| **Tests** | `node:test` + tsx (engine), `flutter_test` (mobile) |
| **CI / hosting** | GitHub Actions, Vercel |

## Run it locally

Requires Node.js 22 or newer.

```bash
git clone https://github.com/Syf-Almjd/cyber-clash.git
cd cyber-clash/web
npm install
npm run dev          # http://localhost:3000
```

```bash
npm test             # engine tests (combat, commands, incidents, telemetry)
npm run typecheck
npm run build
```

**Mobile (optional):**

```bash
cd mobile
flutter create . --platforms=ios,android,web   # one time: generate platform folders
flutter pub get
flutter test
flutter run
```

## Project layout

```
web/
  app/                 routes: / and /play (arena), /study (quiz + survey flow)
  features/arena/      React UI: lobby, HUD, onboarding, post-match report
  features/game/       the original defend → attack → review study prototype
  lib/arena/           the engine: simulation, terminal, AI, combat, rendering
  lib/game/            prototype engine, scenario and quiz data
mobile/                Flutter + Flame port of the arena
docs/                  arena rules, design review, study protocol
```

## Roadmap

- [ ] Online 1v1 (two humans) over WebRTC
- [ ] More weakness types: XSS, credential stuffing, misconfigured S3
- [ ] Replay viewer built from the exported action log
- [ ] Optional LLM-powered coach for free play (kept out of study mode)
- [ ] Prompt-injection lane: a Red unit that tries to poison the AI helper's advice, to teach when *not* to trust the AI

Ideas and PRs are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Contributing

Bug reports, balance tweaks and new commands are all welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md); for security issues, see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © Saif Almajd

<p align="center"><sub>Built with flat colours, ink outlines and a lot of <code>nmap</code>.</sub></p>
