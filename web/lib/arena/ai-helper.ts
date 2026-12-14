import { CARDS, WEAKNESS_LABEL } from "./cards";
import type { ArenaState } from "./types";

export interface AiReply {
  lines: string[];
  command?: string;
}

const TOPICS: { test: RegExp; lines: string[]; command?: string }[] = [
  {
    test: /sql/,
    lines: [
      "SQLi: an attacker feeds crafted input into a database query. The fix is parameterised queries and input validation.",
      "In game: SQLi Breaker deals double damage to towers that are weak to SQLi.",
    ],
  },
  {
    test: /phish/,
    lines: [
      "Phishing tricks people, not machines. Defences: user training, mail filtering, MFA so stolen passwords are not enough.",
      "In game: Phish Swarm deals double damage to PHISH-weak towers.",
    ],
  },
  {
    test: /root/,
    lines: [
      "A rootkit hides with high privileges. Defences: least privilege, integrity monitoring, patching the entry point.",
      "In game: Rootkit Titan is slow but deals double damage to ROOT-weak towers.",
    ],
  },
  {
    test: /patch|harden|accept|fix/,
    lines: [
      "You can't fix everything. 'patch <tower> --accept <type>' picks the ONE weakness a tower keeps. Accept the type nobody is attacking with.",
      "Costs 2 BW and has a 6s cooldown, so do not waste it.",
    ],
  },
  {
    test: /scan|nmap|recon|unknown|\?\?/,
    lines: ["Enemy weaknesses are hidden until scanned. Drones from 'nmap -sV <lane>' reveal a tower's weakness when they fly close."],
    command: "nmap -sV left",
  },
  {
    test: /firewall|iptables|drop/,
    lines: ["A firewall rule decides which traffic gets in. DROP discards matching packets. In game, a turret holds a lane for 26s."],
    command: "iptables -A INPUT -j DROP left",
  },
  {
    test: /cve|zero|strike|exposed/,
    lines: [
      "A CVE is a publicly known flaw. While a tower is EXPOSED (CVE banner) it takes 1.5x damage, so defend or patch it first.",
      "Zero-Day Strike works on a tower or on the enemy units in a lane.",
    ],
  },
  {
    test: /bandwidth|bw|cooldown|cost/,
    lines: ["Every command costs bandwidth (BW) and has its own cooldown. Plan: cheap scouts first, spend big on the push that matches a known weakness."],
  },
];

export function askAi(state: ArenaState, prompt: string): AiReply {
  const q = prompt.toLowerCase().trim();
  if (!q) return { lines: ["Ask me something, e.g. 'ai what should I do' or 'ai what is sqli'."] };

  if (/what (should|do|now)|next|stuck|help me|advice|suggest/.test(q)) {
    const s = state.helperSuggestion;
    if (s) return { lines: [s.reason, "You decide. Run it, change it, or ignore it."], command: s.command };
    return { lines: ["No immediate threat. Scout a red tower so you learn its weakness."], command: "nmap -sV left" };
  }

  const hit = TOPICS.find((t) => t.test.test(q));
  if (hit) return { lines: hit.lines, command: hit.command };

  const exposed = state.towers.find((t) => !t.destroyed && t.exposed > 0 && /danger|threat|risk|wrong/.test(q));
  if (exposed) return { lines: [`${exposed.name} is exposed (CVE) and weak to ${WEAKNESS_LABEL[exposed.weakness]}.`] };

  return {
    lines: [
      `I can explain: sqli, phish, rootkit, patch, scan, firewall, cve, bandwidth. Or ask 'what should I do'. (${CARDS["port-drones"].name} is a good opener.)`,
    ],
  };
}

