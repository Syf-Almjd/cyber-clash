# Changelog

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
