import { ARENA_W } from "./cards";
import type { ArenaState, Lane, Team, Tower, Weakness } from "./types";

// Every tower is a host on a network. Red sits in 203.0.113.0/24 (TEST-NET-3,
// reserved for documentation, so it can never be a real machine). Blue is a LAN.
export interface HostInfo {
  ip: string;
  host: string;
}

export const RED_NET = "203.0.113.0/24";
export const BLUE_NET = "10.0.0.0/24";

export const HOSTS: Record<string, HostInfo> = {
  "red-left": { ip: "203.0.113.10", host: "gw.redcorp.net" },
  "red-right": { ip: "203.0.113.20", host: "auth.redcorp.net" },
  "red-core": { ip: "203.0.113.5", host: "core.redcorp.net" },
  "blue-left": { ip: "10.0.0.10", host: "gw.blue.lan" },
  "blue-right": { ip: "10.0.0.20", host: "auth.blue.lan" },
  "blue-core": { ip: "10.0.0.5", host: "core.blue.lan" },
};

// What `nmap -sV` finds on a host, by the weakness it currently has.
export const SERVICE: Record<Weakness, { port: number; svc: string; version: string; finding: string }> = {
  sqli: { port: 443, svc: "https", version: "nginx 1.18 · /login?id=", finding: "injectable parameter" },
  phish: { port: 25, svc: "smtp", version: "Postfix 3.4", finding: "no SPF/DMARC" },
  rootkit: { port: 22, svc: "ssh", version: "OpenSSH 7.2p2", finding: "kernel 4.4, privesc" },
};

export function ipOf(towerId: string): string {
  return HOSTS[towerId].ip;
}

export function hostIp(team: Team, lane: Lane | "core"): string {
  return HOSTS[`${team}-${lane}`].ip;
}

// Accepts an IP, a hostname, or a URL such as http://203.0.113.20/login?id=1.
export function resolveTarget(state: ArenaState, token: string): Tower | null {
  const bare = token.toLowerCase().replace(/^[a-z]+:\/\//, "").replace(/[/:?].*$/, "");
  const id = Object.keys(HOSTS).find((k) => HOSTS[k].ip === bare || HOSTS[k].host === bare);
  return id ? state.towers.find((t) => t.id === id) ?? null : null;
}

export function findTarget(state: ArenaState, args: string[]): Tower | null {
  for (const a of args) {
    const t = resolveTarget(state, a);
    if (t) return t;
  }
  return null;
}

export const LANE_WORD = /^(left|right|core|l|r|incoming-left|incoming-right)$/i;

export function hostsTable(state: ArenaState): string[] {
  return state.towers.map((t) => {
    const h = HOSTS[t.id];
    const tag = t.team === "blue" ? "yours" : "target";
    return `${h.ip.padEnd(14)} ${h.host.padEnd(18)} ${t.destroyed ? "down" : tag}`;
  });
}

// One short block, printed when a scan reveals a red host.
export function scanReport(t: Tower): string[] {
  const h = HOSTS[t.id];
  const s = SERVICE[t.weakness];
  return [`nmap ${h.host} (${h.ip})`, `  ${`${s.port}/tcp`.padEnd(8)} ${s.svc.padEnd(6)} ${s.version}  → ${s.finding}`];
}

// Where a unit lands on the board when it targets this host.
export function laneForCore(state: ArenaState, team: Team): Lane | null {
  const down = state.towers.find((t) => t.team === team && t.lane !== "core" && t.destroyed);
  return down ? (down.lane as Lane) : null;
}

export function xOfTower(t: Tower): number {
  return t.lane === "core" ? ARENA_W / 2 : t.x;
}
