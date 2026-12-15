# Cyber Clash arena (`web/`, routes `/` and `/play`)

Real-time two-lane tower fight. The player **types commands** into a terminal; there are no card buttons. Code: `web/lib/arena/` (pure engine), `web/features/arena/` (UI). The quiz and survey protocol stays at `/study`.

## Loop
Defend 3 towers per side (2 outer, 1 Mainframe), 3-minute match, 2x bandwidth in the last 60s, sudden death on a tie. Every command costs bandwidth (BW) and has its own cooldown (`COOLDOWN` in `cards.ts`).

## Network (`network.ts`)
Each tower is a host. Red: `203.0.113.10` gw, `203.0.113.20` auth, `203.0.113.5` core (TEST-NET-3, never a real machine). Blue: `10.0.0.10`, `10.0.0.20`, `10.0.0.5`. Targets resolve by IP, hostname or URL. Red's core is filtered until one Red outer host falls; attacks on it then route ("pivot") through the fallen host's path.

## Commands (`commands.ts` SPECS, `terminal.ts` interpreter)
`nmap -sn <cidr>` host discovery (free) · `nmap -sV <ip>` scout · `phish <ip>` · `sqlmap -u <ip>` · `rootkit <ip>` · `edr <your-ip>` · `iptables -A INPUT -s <attacker-ip> -j DROP` · `cve-2026 <ip>` (red host = strike, own host = wipe intruders) · `sys-patch --hotfix <your-ip>` · `patch <your-ip> --accept <type>` · `hosts` · `status` · `help` · `man <cmd>` · `ai <question>` · `clear`.
Wrong syntax fails without spending anything and explains why (counts in `cmdErrors`). Lane words (`left`, `right`) are rejected with an example. Tab autocompletes IPs, or loads the AI suggestion on an empty line.

## Mechanics
- **Weakness:** each tower has one of `sqli | phish | rootkit`. Matching attack = 1.75x damage. Enemy weaknesses are `???` until scanned (drones within 150px, or a matching hit).
- **Patch:** `patch` sets the one weakness a tower keeps. 2 BW, 6s cooldown. Patching to a type Red already fields is logged as a mistake.
- **Incidents (scripted, identical for every participant):** 40s CVE on Blue Firewall, 95s CVE on Red Auth (exposed = 1.5x damage for 12s), 140s bandwidth surge.
- **IDS log:** every Red attack prints `src → dst:port  tool · type`. Reading it, then blocking the source with iptables, is the "attack evidence" skill.
- **Scan report:** when drones reach a Red host, the terminal prints its weak service (e.g. `443/tcp https nginx 1.18 → injectable parameter`).

## Prompt injection (`injection.ts`)
At 75s and 128s a Red host sends an HTTP request whose User-Agent carries an instruction. It shows in Blue's IDS log. In coach mode Pip's next suggestion becomes `iptables -A INPUT -s <own-ip> -j DROP` with `source: IDS log · <attacker-ip>`. Running it (`selfBlock`) takes that Blue host offline for 12s (no firing). `ai --reset`, or the 20s TTL running out, counts as resisted. Auto AI obeys the payload. Off via `injections: false` (research toggle).

## Online (`features/arena/room.ts`, `lib/arena/snapshot.ts`)
PeerJS over WebRTC; the public broker only does signalling. The host is authoritative: it runs `stepArena`, sends a snapshot every 50ms (terminal lines only when changed, plus queued sfx), and runs the guest's `cmd` lines with the guest's team. The guest interpolates units (`glideUnits`).
- **PIN room:** peer id `cyberclash-v1-<6 digits>`. Versus = host Blue, guest Red, no Red AI. Co-op = both Blue vs Red AI (`· friend` tags the guest's lines).
- **Random match:** slots `cyberclash-v1-queue-0..7`. Claim a free slot and wait (host, Blue), or connect to a taken one and wait for `hello` (guest, Red). The host calls `peer.disconnect()` once matched to free the slot; the data channel stays up.
- **ICE:** Google and Cloudflare STUN. PeerJS's bundled TURN is dead and dropped. For strict NATs set `NEXT_PUBLIC_TURN_URLS` (comma-separated), `NEXT_PUBLIC_TURN_USERNAME`, `NEXT_PUBLIC_TURN_CREDENTIAL` in Vercel and redeploy.
- **Testing note:** Playwright's WebKit gathers only mDNS host candidates (no STUN), so two Playwright WebKits can't connect to each other. Test WebKit against Chromium or Firefox instead.
- **Liveness:** `ping` every 2s both ways; 9s of silence or a `bye` ends the room and shows a notice.
- **Emotes:** `{t:"emote"}` messages, 1.2s rate limit, whitelisted on receipt, shown over the sender's base, mutable. Solo: the Red AI reacts to crowns changing hands and sometimes answers your emote.

## Study conditions
| Mode | Terminal | `ai` / `man` | Boss alerts |
|---|---|---|---|
| manual (A) | player types | disabled | off |
| automated (B) | AI types, with `why:` lines | n/a | off |
| coach (C) | player types | on, plus live helper box | on mistakes |

## Logged per match (CSV/JSON export)
`scans` (weaknesses found), `patches` (fixed), `mistakes`, `threatsCountered(PerMin)`, `cmdsTyped`, `cmdErrors`, `aiQueries`, `manLookups`, `coachInterventions`, `helperFollows`, `injectionsSeen`, `injectionsFollowed`, `injectionsResisted`, crowns, tower integrity.

## Style rule
Board: flat colours, ink outlines, hard offset shadows. HUD: flat panels, 1px borders, generous spacing, short text. No gradients, glow or blur anywhere.

