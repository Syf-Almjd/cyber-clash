import type { CardDef, CardId, Team, Unit, Weakness } from "./types";

export const ARENA_W = 540;
export const ARENA_H = 780;
export const RIVER_Y = 390;
export const LEFT_BRIDGE_X = 135;
export const RIGHT_BRIDGE_X = 405;

export const WEAKNESS_ORDER: Weakness[] = ["sqli", "phish", "rootkit"];
export const WEAKNESS_LABEL: Record<Weakness, string> = { sqli: "SQLi", phish: "PHISH", rootkit: "ROOT" };
export const WEAKNESS_COLOR: Record<Weakness, string> = { sqli: "#f2994a", phish: "#e86a9a", rootkit: "#9b6bd6" };

export const DECK_ORDER: CardId[] = [
  "soc-sentinel",
  "sqli-breaker",
  "port-drones",
  "firewall-turret",
  "zeroday-strike",
  "phish-swarm",
  "hotfix-shield",
  "rootkit-titan",
];

const none = { hp: 0, dps: 0, speed: 0, range: 0, radius: 0, count: 0, targetsTowersOnly: false };

export const CARDS: Record<CardId, CardDef> = {
  "port-drones": {
    id: "port-drones", name: "Port Drones", command: "nmap -sV --swarm", cost: 2, role: "troop",
    hp: 95, dps: 42, speed: 96, range: 72, radius: 10, count: 3, targetsTowersOnly: false,
    color: "#4fb3d9", glyph: "D",
    shortTip: "Scouts. Fly near an enemy tower to SCAN its weakness.",
  },
  "phish-swarm": {
    id: "phish-swarm", name: "Phish Swarm", command: "phish-wave --flood", cost: 3, role: "troop",
    hp: 70, dps: 48, speed: 104, range: 24, radius: 9, count: 4, targetsTowersOnly: false,
    color: "#e86a9a", glyph: "P", attackType: "phish",
    shortTip: "4 fast packets. Double damage on PHISH-weak towers.",
  },
  "soc-sentinel": {
    id: "soc-sentinel", name: "SOC Sentinel", command: "edr-guard --intercept", cost: 3, role: "troop",
    hp: 380, dps: 92, speed: 72, range: 88, radius: 15, count: 1, targetsTowersOnly: false,
    color: "#3fc1a5", glyph: "S",
    shortTip: "Defender. Intercepts breakers and swarms.",
  },
  "hotfix-shield": {
    id: "hotfix-shield", name: "Hotfix Shield", command: "sys-patch --hotfix", cost: 3, role: "spell", ...none,
    spellRadius: 96, spellDamage: 85, healAmount: 180, color: "#7bc86c", glyph: "+",
    shortTip: "Heals and shields your stuff, zaps enemy swarms.",
  },
  "sqli-breaker": {
    id: "sqli-breaker", name: "SQLi Breaker", command: "sqlmap --inject", cost: 4, role: "troop",
    hp: 560, dps: 120, speed: 86, range: 28, radius: 16, count: 1, targetsTowersOnly: true,
    color: "#f2994a", glyph: "B", attackType: "sqli",
    shortTip: "Tower hunter. Double damage on SQLi-weak towers.",
  },
  "firewall-turret": {
    id: "firewall-turret", name: "Firewall Turret", command: "iptables -A DROP", cost: 4, role: "building",
    hp: 640, dps: 110, speed: 0, range: 155, radius: 19, count: 1, targetsTowersOnly: false, lifetimeSec: 26,
    color: "#7b8696", glyph: "T",
    shortTip: "Static defence for 26s. Blocks and blasts a lane.",
  },
  "zeroday-strike": {
    id: "zeroday-strike", name: "Zero-Day Strike", command: "cve-2026 --strike", cost: 4, role: "spell", ...none,
    spellRadius: 92, spellDamage: 260, color: "#e5533d", glyph: "Z",
    shortTip: "Meteor AOE anywhere. Great on clusters or weak towers.",
  },
  "rootkit-titan": {
    id: "rootkit-titan", name: "Rootkit Titan", command: "rootkit --push", cost: 6, role: "troop",
    hp: 1250, dps: 135, speed: 44, range: 30, radius: 21, count: 1, targetsTowersOnly: true,
    color: "#9b6bd6", glyph: "R", attackType: "rootkit",
    shortTip: "Slow tank. Double damage on ROOT-weak towers.",
  },
};

export function unitFromCard(id: CardId, team: Team, x: number, y: number, uid = "tmp"): Unit {
  const c = CARDS[id];
  return {
    id: uid, team, cardId: id, x, y, hp: c.hp, maxHp: c.hp, dps: c.dps, speed: c.speed, range: c.range, radius: c.radius,
    targetsTowersOnly: c.targetsTowersOnly, isBuilding: c.role === "building", lifeRemaining: c.lifetimeSec ?? 999,
    attackCooldown: 0, shieldHp: 0, color: c.color, glyph: c.glyph, animT: 0, flash: 0, dir: team === "blue" ? -Math.PI / 2 : Math.PI / 2,
  };
}

export const COOLDOWN: Record<CardId, number> = {
  "port-drones": 3,
  "phish-swarm": 4,
  "soc-sentinel": 5,
  "hotfix-shield": 8,
  "sqli-breaker": 7,
  "firewall-turret": 10,
  "zeroday-strike": 12,
  "rootkit-titan": 14,
};
