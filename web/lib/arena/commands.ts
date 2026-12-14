import { ARENA_W, CARDS, COOLDOWN, LEFT_BRIDGE_X, RIGHT_BRIDGE_X, RIVER_Y, WEAKNESS_LABEL } from "./cards";
import type { ArenaState, CardId, Lane, TermLine } from "./types";

export interface CmdSpec {
  name: string;
  card?: CardId;
  usage: string;
  what: string;
  real: string;
}

export const SPECS: CmdSpec[] = [
  {
    name: "nmap", card: "port-drones", usage: "nmap -sV <left|right>",
    what: "Send scout drones. Drones near an enemy tower SCAN its weakness.",
    real: "nmap finds open ports and service versions. Attackers recon with it; defenders run it on themselves to see what is exposed.",
  },
  {
    name: "phish", card: "phish-swarm", usage: "phish <left|right>",
    what: "Fast phishing swarm. Double damage on PHISH-weak towers.",
    real: "Phishing tricks people into handing over credentials. Training and mail filtering are the defence.",
  },
  {
    name: "edr", card: "soc-sentinel", usage: "edr <left|right>",
    what: "Deploy a SOC sentinel that intercepts attackers.",
    real: "EDR agents watch endpoints for suspicious behaviour and can isolate a compromised machine.",
  },
  {
    name: "sqlmap", card: "sqli-breaker", usage: "sqlmap <left|right>",
    what: "Tower hunter. Double damage on SQLi-weak towers.",
    real: "SQL injection abuses unchecked input to run database queries. Parameterised queries fix it.",
  },
  {
    name: "rootkit", card: "rootkit-titan", usage: "rootkit <left|right>",
    what: "Slow armoured tank. Double damage on ROOT-weak towers.",
    real: "A rootkit hides deep in a system with high privileges. Least privilege and integrity checks help.",
  },
  {
    name: "iptables", card: "firewall-turret", usage: "iptables -A INPUT -j DROP <left|right>",
    what: "Raise a firewall turret for 26s that blocks and blasts a lane.",
    real: "iptables filters packets. A DROP rule silently discards traffic that matches it.",
  },
  {
    name: "cve-2026", card: "zeroday-strike", usage: "cve-2026 <left|right|core|incoming-left|incoming-right>",
    what: "Meteor strike on a red tower, or on the enemy units in a lane.",
    real: "A zero-day is a flaw nobody has patched yet. Attackers use it before defenders even know it exists.",
  },
  {
    name: "sys-patch", card: "hotfix-shield", usage: "sys-patch --hotfix <left|right>",
    what: "Heal and shield your units and tower in that lane.",
    real: "A hotfix patches a live system fast. Exposed services should be patched first.",
  },
  {
    name: "patch", usage: "patch <left|right|core> --accept <sqli|phish|rootkit>",
    what: "Harden a tower. It will stay weak to ONLY the type you accept (2 BW).",
    real: "You can rarely fix everything. Risk acceptance means choosing which weakness to live with, ideally the one nobody is exploiting.",
  },
  { name: "status", usage: "status", what: "Show tower health, weaknesses and ready commands.", real: "An asset inventory: you cannot defend what you cannot see." },
  { name: "help", usage: "help", what: "List commands.", real: "" },
  { name: "man", usage: "man <command>", what: "Read the manual page for a command.", real: "" },
  { name: "ai", usage: "ai <question>", what: "Ask the AI helper. It explains and suggests; you decide.", real: "" },
  { name: "clear", usage: "clear", what: "Clear the terminal.", real: "" },
];

export const SPEC_BY_NAME: Record<string, CmdSpec> = Object.fromEntries(SPECS.map((s) => [s.name, s]));
export const LANE_WORDS: Record<string, Lane> = { left: "left", l: "left", right: "right", r: "right" };
export const KEYWORDS = new Set(["INPUT", "DROP", "TCP"]);

export function commandFor(cardId: CardId, lane: Lane): string {
  const spec = SPECS.find((s) => s.card === cardId)!;
  switch (cardId) {
    case "port-drones": return `nmap -sV ${lane}`;
    case "firewall-turret": return `iptables -A INPUT -j DROP ${lane}`;
    case "zeroday-strike": return `cve-2026 ${lane}`;
    case "hotfix-shield": return `sys-patch --hotfix ${lane}`;
    default: return `${spec.name} ${lane}`;
  }
}

export function pushTerm(state: ArenaState, kind: TermLine["kind"], text: string): void {
  state.termLines = [...state.termLines.slice(-79), { id: `t${state.nextEntityId++}`, kind, text }];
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

export function idsLine(cardId: CardId, lane: Lane): string {
  const c = CARDS[cardId];
  const kind = c.attackType ? WEAKNESS_LABEL[c.attackType] : cardId === "port-drones" ? "recon scan" : "exploit attempt";
  const tool = SPECS.find((s) => s.card === cardId)!.name;
  return `[IDS] ${tool} activity on ${lane} lane (${kind})`;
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

const COMPLETIONS = ["left", "right", "core", "incoming-left", "incoming-right", "--accept", "--hotfix", "-sV", "-A", "INPUT", "-j", "DROP", "sqli", "phish", "rootkit"];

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
