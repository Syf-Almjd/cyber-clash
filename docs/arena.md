# Cyber Clash arena (`web/`, routes `/` and `/play`)

Real-time two-lane tower fight. The player **types commands** into a terminal; there are no card buttons. Code: `web/lib/arena/` (pure engine), `web/features/arena/` (UI). The quiz and survey protocol stays at `/study`.

## Loop
Defend 3 towers per side (2 outer, 1 Mainframe), 3-minute match, 2x bandwidth in the last 60s, sudden death on a tie. Every command costs bandwidth (BW) and has its own cooldown (`COOLDOWN` in `cards.ts`).

## Commands (`commands.ts` SPECS, `terminal.ts` interpreter)
`nmap -sV <lane>` scout · `phish` · `edr` · `sqlmap` · `rootkit` · `iptables -A INPUT -j DROP <lane>` · `cve-2026 <lane|core|incoming-lane>` · `sys-patch --hotfix <lane>` · `patch <tower> --accept <type>` · `status` · `help` · `man <cmd>` · `ai <question>` · `clear`.
Wrong syntax fails without spending anything and explains why (counts in `cmdErrors`). Tab autocompletes, or loads the AI suggestion on an empty line.

## Mechanics
- **Weakness:** each tower has one of `sqli | phish | rootkit`. Matching attack = 1.75x damage. Enemy weaknesses are `???` until scanned (drones within 150px, or a matching hit).
- **Patch:** `patch` sets the one weakness a tower keeps. 2 BW, 6s cooldown. Patching to a type Red already fields is logged as a mistake.
- **Incidents (scripted, identical for every participant):** 40s CVE on Blue Firewall, 95s CVE on Red Auth (exposed = 1.5x damage for 12s), 140s bandwidth surge.
- **IDS log:** every Red command prints an `[IDS]` line. Reading it is the "attack evidence" skill.

## Study conditions
| Mode | Terminal | `ai` / `man` | Boss alerts |
|---|---|---|---|
| manual (A) | player types | disabled | off |
| automated (B) | AI types, with `why:` lines | n/a | off |
| coach (C) | player types | on, plus live helper box | on mistakes |

## Logged per match (CSV/JSON export)
`scans` (weaknesses found), `patches` (fixed), `mistakes`, `threatsCountered(PerMin)`, `cmdsTyped`, `cmdErrors`, `aiQueries`, `manLookups`, `coachInterventions`, `helperFollows`, crowns, tower integrity.

## Style rule
Flat colours, ink outlines, hard offset shadows. No gradients, glow or blur in UI or canvas.

