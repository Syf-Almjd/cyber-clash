import { WEAKNESS_LABEL } from "./cards";
import { ipOf } from "./network";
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
      "You can't fix everything. 'patch <your-ip> --accept <type>' picks the ONE weakness a host keeps. Keep the type nobody is attacking with.",
      "Costs 2 BW and has a 6s cooldown, so do not waste it.",
    ],
  },
  {
    test: /scan|nmap|recon|unknown|\?\?/,
    lines: ["Red's weak services are hidden until you scan. 'nmap -sn 203.0.113.0/24' finds hosts; 'nmap -sV <ip>' finds the weakness."],
    command: "nmap -sV 203.0.113.10",
  },
  {
    test: /firewall|iptables|drop/,
    lines: ["Copy the attacker IP from an IDS line and DROP it. In game, a turret guards that path for 26s."],
    command: "iptables -A INPUT -s 203.0.113.10 -j DROP",
  },
  {
    test: /cve|zero|strike|exposed/,
    lines: [
      "A CVE is a publicly known flaw. While a tower is EXPOSED (CVE banner) it takes 1.5x damage, so defend or patch it first.",
      "cve-2026 <red-ip> hits a host; cve-2026 <your-ip> wipes the intruders on it.",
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
    if (s) return { lines: [s.reason], command: s.command };
    return { lines: ["All quiet. Scan a red host to learn its weakness."], command: "nmap -sV 203.0.113.10" };
  }

  const hit = TOPICS.find((t) => t.test.test(q));
  if (hit) return { lines: hit.lines, command: hit.command };

  const exposed = state.towers.find((t) => !t.destroyed && t.exposed > 0 && /danger|threat|risk|wrong/.test(q));
  if (exposed) return { lines: [`${ipOf(exposed.id)} is exposed (CVE) and weak to ${WEAKNESS_LABEL[exposed.weakness]}.`] };

  return {
    lines: [
      "Ask about: sqli, phish, rootkit, patch, scan, firewall, cve, bandwidth. Or: ai what should I do",
    ],
  };
}

