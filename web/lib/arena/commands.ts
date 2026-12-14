import { ARENA_W, CARDS, COOLDOWN, LEFT_BRIDGE_X, RIGHT_BRIDGE_X, RIVER_Y, WEAKNESS_LABEL } from "./cards";
import { HOSTS, hostIp } from "./network";
import type { ArenaState, CardId, Lane, TermLine, Team } from "./types";

export interface CmdSpec {
  name: string;
  card?: CardId;
  usage: string;
  what: string;
  real: string;
}

export const SPECS: CmdSpec[] = [
  {
    name: "nmap", card: "port-drones", usage: "nmap -sV <ip>",
    what: "Send scout drones at a host. When they get close, they reveal its weak service.",
    real: "nmap finds open ports and service versions. Attackers recon with it; defenders run it on themselves to see what is exposed.",
  },
  {
    name: "phish", card: "phish-swarm", usage: "phish <ip>",
    what: "Fast phishing swarm. Double damage on hosts with a weak mail server.",
    real: "Phishing tricks people into handing over credentials. Training, mail filtering (SPF/DMARC) and MFA are the defence.",
  },
  {
    name: "edr", card: "soc-sentinel", usage: "edr <your-ip>",
    what: "Put an EDR sentinel on one of your hosts. It intercepts intruders.",
    real: "EDR agents watch endpoints for suspicious behaviour and can isolate a compromised machine.",
  },
  {
    name: "sqlmap", card: "sqli-breaker", usage: "sqlmap -u <ip>",
    what: "Tower hunter. Double damage on hosts with an injectable web app.",
    real: "SQL injection abuses unchecked input to run database queries. Parameterised queries fix it.",
  },
  {
    name: "rootkit", card: "rootkit-titan", usage: "rootkit <ip>",
    what: "Slow armoured tank. Double damage on hosts with an old kernel.",
    real: "A rootkit hides deep in a system with high privileges. Least privilege, patching and integrity checks help.",
  },
  {
    name: "iptables", card: "firewall-turret", usage: "iptables -A INPUT -s <attacker-ip> -j DROP",
    what: "Block an attacker. Raises a firewall turret for 26s on the path that IP attacks.",
    real: "iptables filters packets. A DROP rule for a source address silently discards everything it sends.",
  },
  {
    name: "cve-2026", card: "zeroday-strike", usage: "cve-2026 <ip>",
    what: "Zero-day strike. Aim at a red host to hit it, or at your own host to wipe the intruders on it.",
    real: "A zero-day is a flaw nobody has patched yet. Attackers use it before defenders even know it exists.",
  },
  {
    name: "sys-patch", card: "hotfix-shield", usage: "sys-patch --hotfix <your-ip>",
    what: "Heal and shield one of your hosts and the units around it.",
    real: "A hotfix patches a live system fast. Exposed services should be patched first.",
  },
  {
    name: "patch", usage: "patch <your-ip> --accept <sqli|phish|rootkit>",
    what: "Harden a host. It stays weak to ONLY the type you accept (2 BW).",
    real: "You can rarely fix everything. Risk acceptance means choosing which weakness to live with, ideally the one nobody is exploiting.",
  },
  { name: "hosts", usage: "hosts", what: "List every host on both networks.", real: "Know your scope: which addresses are yours and which you are authorised to test." },
  { name: "status", usage: "status", what: "Host health, known weaknesses and ready commands.", real: "An asset inventory: you cannot defend what you cannot see." },
  { name: "help", usage: "help", what: "List commands.", real: "" },
  { name: "man", usage: "man <command>", what: "Read the manual page for a command.", real: "" },
  { name: "ai", usage: "ai <question>", what: "Ask the AI helper. It explains and suggests; you decide.", real: "" },
  { name: "clear", usage: "clear", what: "Clear the terminal.", real: "" },
];

export const SPEC_BY_NAME: Record<string, CmdSpec> = Object.fromEntries(SPECS.map((s) => [s.name, s]));

// The command a team would type to play this card on this lane.
export function commandFor(cardId: CardId, lane: Lane, team: Team = "blue"): string {
  const enemy: Team = team === "blue" ? "red" : "blue";
  const them = hostIp(enemy, lane);
  const mine = hostIp(team, lane);
  switch (cardId) {
    case "port-drones": return `nmap -sV ${them}`;
    case "phish-swarm": return `phish ${them}`;
    case "sqli-breaker": return `sqlmap -u ${them}`;
    case "rootkit-titan": return `rootkit ${them}`;
    case "soc-sentinel": return `edr ${mine}`;
    case "firewall-turret": return `iptables -A INPUT -s ${them} -j DROP`;
    case "zeroday-strike": return `cve-2026 ${them}`;
    case "hotfix-shield": return `sys-patch --hotfix ${mine}`;
  }
}

// Each team has its own terminal. Blue's is the one solo players see.
export function pushTerm(state: ArenaState, kind: TermLine["kind"], text: string, team: Team = "blue"): void {
  const line = { id: `t${state.nextEntityId++}`, kind, text };
  if (team === "blue") state.termLines = [...state.termLines.slice(-79), line];
  else state.redTermLines = [...state.redTermLines.slice(-79), line];
}

export function manLines(spec: CmdSpec): string[] {
  const card = spec.card ? CARDS[spec.card] : null;
  return [
    `NAME      ${spec.name}`,
    `USAGE     ${spec.usage}`,
    `DOES      ${spec.what}`,
    ...(spec.real ? [`REAL LIFE ${spec.real}`] : []),
    ...(card ? [`COST      ${card.cost} BW, cooldown ${COOLDOWN[card.id]}s`] : []),
  ];
}

const IDS_PORT: Partial<Record<CardId, string>> = {
  "port-drones": "*", "phish-swarm": "25", "sqli-breaker": "443", "rootkit-titan": "22", "zeroday-strike": "8443",
};

// What the defender's IDS sees when the attacker strikes. Defensive moves are invisible to it.
export function idsLine(cardId: CardId, lane: Lane, attacker: Team = "red"): string | null {
  const port = IDS_PORT[cardId];
  if (!port) return null;
  const c = CARDS[cardId];
  const sig = c.attackType ? WEAKNESS_LABEL[c.attackType] : cardId === "port-drones" ? "port scan" : "RCE attempt";
  const tool = SPECS.find((s) => s.card === cardId)!.name;
  const defender: Team = attacker === "red" ? "blue" : "red";
  return `[IDS] ${hostIp(attacker, lane)} → ${hostIp(defender, lane)}:${port}  ${tool} · ${sig}`;
}

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)] as number[]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

export function nearestCommand(word: string): string | null {
  let best: string | null = null;
  let bestD = 3;
  for (const s of SPECS) {
    const d = editDistance(word, s.name);
    if (d < bestD) {
      bestD = d;
      best = s.name;
    }
  }
  return best;
}

export function laneX(lane: Lane): number {
  return lane === "left" ? LEFT_BRIDGE_X : RIGHT_BRIDGE_X;
}

export function laneOfX(x: number): Lane {
  return x < ARENA_W / 2 ? "left" : "right";
}

export function deployPoint(cardId: CardId, lane: Lane): { x: number; y: number } {
  const role = CARDS[cardId].role;
  if (role === "building") return { x: laneX(lane), y: RIVER_Y + 80 };
  if (role === "spell") return { x: laneX(lane), y: 600 };
  return { x: laneX(lane), y: RIVER_Y + 60 };
}

const COMPLETIONS = [
  ...Object.values(HOSTS).flatMap((h) => [h.ip, h.host]),
  "--accept", "--hotfix", "-sV", "-sn", "-u", "-A", "-s", "INPUT", "-j", "DROP", "sqli", "phish", "rootkit",
];

export function autocomplete(input: string, ghost: string | null): string {
  if (input === "" && ghost) return ghost;
  const endsSpace = input.endsWith(" ");
  const parts = input.split(/\s+/);
  const last = endsSpace ? "" : (parts[parts.length - 1] ?? "");
  const pool = parts.length <= 1 && !endsSpace ? SPECS.map((s) => s.name) : COMPLETIONS;
  const matches = pool.filter((w) => last !== "" && w.toLowerCase().startsWith(last.toLowerCase()));
  if (matches.length === 0) return input;
  let common = matches[0];
  for (const m of matches) while (!m.toLowerCase().startsWith(common.toLowerCase())) common = common.slice(0, -1);
  const done = matches.length === 1 ? `${matches[0]} ` : common;
  return input.slice(0, input.length - last.length) + done;
}
