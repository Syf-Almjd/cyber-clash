# Changelog

## 1.2.1 (2026-12-15)

- **Fix: Find opponent failed in Firefox** with "Couldn't reach the matchmaking server". Matchmaking now uses one reusable seeker connection, knocks on every queue slot before claiming one, and survives broker hiccups.
- **Fix: slow Safari connections** were given up on too early. The connect timeout is now 12s.
- **Networking:** dropped PeerJS's bundled TURN relay, which no longer works. Added more STUN servers, and optional relay settings (`NEXT_PUBLIC_TURN_URLS`, `NEXT_PUBLIC_TURN_USERNAME`, `NEXT_PUBLIC_TURN_CREDENTIAL`) for players on strict networks.
- **Escape** closes the guide, the friends panel and the search.
- **Short and landscape screens:** the lobby scrolls instead of being clipped.

## 1.2.0 (2026-12-15)

- **Prompt injection:** Red hides instructions in an HTTP User-Agent that reaches Blue's IDS log. Pip reads the log and is poisoned into suggesting you firewall your own host. Following it takes the host offline for 12s; `ai --reset` or ignoring it resists. Auto AI falls for it on its own. Three new telemetry metrics, and a research-mode toggle.
- **Find opponent:** one-click random 1v1 against another real player, through a serverless matchmaking queue.
- **Play with friends:** 6-digit PIN rooms and `/?join=PIN` invite links. Versus (Blue vs Red) or co-op (both Blue vs the Red AI, shared terminal).
- **Emotes:** 😂 😡 😭 👍 😎 🤯 GG and *Nice hack!* bubbles over each base, with mute. The Red AI reacts in solo games.
- **Netcode:** host-authoritative simulation, 20 Hz snapshots with interpolation, forwarded sound effects, heartbeat-based disconnect detection.

## 1.1.0 (2026-12-15)

- **Real network targets:** every tower is a host with an IP and hostname. Commands target IPs (`sqlmap -u 203.0.113.20`), hostnames or URLs, not lanes.
- **Host discovery and service fingerprinting:** `nmap -sn 203.0.113.0/24`, `hosts`, and an nmap-style service report when a scan lands.
- **IDS with addresses:** `203.0.113.10 → 10.0.0.10:443  sqlmap · SQLi`. Block attackers by source IP with `iptables -A INPUT -s <ip> -j DROP`.
- **Network segmentation:** Red's core is filtered until an outer host falls; then you pivot.
- **Redesigned UI:** a cleaner lobby, a modern terminal with tagged lines, a one-line AI hint, IP labels on the board, fewer words everywhere, and a phone layout that fits.

## 1.0.0 (2026-12-14)

First public release.

- **Arena:** real-time two-lane red-vs-blue tower fight, played by typing commands (`nmap`, `phish`, `sqlmap`, `rootkit`, `edr`, `iptables`, `cve-2026`, `sys-patch`, `patch`).
- **Weakness system:** hidden tower weaknesses revealed by scanning, 1.75× damage for a matching attack, and risk-based patching.
- **Three modes:** Manual, Auto AI (the AI types and explains each move), and Co-op Coach (Pip suggests, The Boss calls out mistakes).
- **Scripted incidents** at fixed times so study runs stay comparable.
- **Telemetry export** to CSV and JSON.
- **`/study`:** pre/post quiz, defend → attack → review prototype and questionnaire.
- **Mobile:** Flutter + Flame port of the arena.
