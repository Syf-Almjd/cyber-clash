export type Team = "blue" | "red";
export type Lane = "left" | "right";
export type Weakness = "sqli" | "phish" | "rootkit";
export type ArenaCondition = "manual" | "automated" | "coach";
export type MatchStatus = "lobby" | "playing" | "paused" | "ended";

export type CardId =
  | "port-drones"
  | "phish-swarm"
  | "soc-sentinel"
  | "hotfix-shield"
  | "sqli-breaker"
  | "firewall-turret"
  | "zeroday-strike"
  | "rootkit-titan";

export type CardRole = "troop" | "building" | "spell";

export interface CardDef {
  id: CardId;
  name: string;
  command: string;
  cost: number;
  role: CardRole;
  hp: number;
  dps: number;
  speed: number;
  range: number;
  radius: number;
  count: number;
  targetsTowersOnly: boolean;
  lifetimeSec?: number;
  spellRadius?: number;
  spellDamage?: number;
  healAmount?: number;
  color: string;
  glyph: string;
  shortTip: string;
  attackType?: Weakness;
}

export interface Tower {
  id: string;
  team: Team;
  lane: Lane | "core";
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  radius: number;
  range: number;
  dps: number;
  attackCooldown: number;
  destroyed: boolean;
  flash: number;
  weakness: Weakness;
  weaknessKnown: boolean;
  patchCooldown: number;
  exposed: number;
}

export interface Unit {
  id: string;
  team: Team;
  cardId: CardId;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  dps: number;
  speed: number;
  range: number;
  radius: number;
  targetsTowersOnly: boolean;
  isBuilding: boolean;
  lifeRemaining: number;
  attackCooldown: number;
  shieldHp: number;
  color: string;
  glyph: string;
  animT: number;
  flash: number;
  dir: number;
}

export interface Projectile {
  id: string;
  team: Team;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  speed: number;
  damage: number;
  color: string;
  radius: number;
}

export interface SpellEffect {
  id: string;
  team: Team;
  x: number;
  y: number;
  radius: number;
  color: string;
  ttl: number;
  maxTtl: number;
  label: string;
  kind: "ring" | "meteor" | "heal";
}

export interface Announcement {
  text: string;
  color: string;
  ttl: number;
  maxTtl: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  ttl: number;
  maxTtl: number;
  size: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  ttl: number;
}

export interface CoachAlert {
  id: string;
  title: string;
  message: string;
  counterCommand: string;
  ttl: number;
}

export interface HelperSuggestion {
  kind: "card" | "patch";
  cardId: CardId | null;
  towerId?: string;
  lane: Lane;
  reason: string;
  command: string;
}

export interface CommandLogLine {
  id: string;
  team: Team;
  text: string;
  timeStr: string;
}

export interface TermLine {
  id: string;
  kind: "cmd" | "ok" | "err" | "ai" | "info" | "why" | "ids" | "auto" | "scan";
  text: string;
}

export type SfxEvent = "deploy" | "hit" | "spell" | "towerDown" | "overclock" | "victory" | "defeat" | "tick" | "scan";

export interface ArenaState {
  status: MatchStatus;
  condition: ArenaCondition;
  elapsedSec: number;
  matchLengthSec: number;
  overtime: boolean;
  doubleElixir: boolean;
  blueBandwidth: number;
  redBandwidth: number;
  maxBandwidth: number;
  cooldowns: Record<Team, Partial<Record<CardId, number>>>;
  termLines: TermLine[];
  aiGhost: string | null;
  towers: Tower[];
  units: Unit[];
  projectiles: Projectile[];
  spellEffects: SpellEffect[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  shakeIntensity: number;
  blueCrowns: number;
  redCrowns: number;
  winner: Team | "draw" | null;
  commandLog: CommandLogLine[];
  helperSuggestion: HelperSuggestion | null;
  coachAlert: CoachAlert | null;
  announce: Announcement | null;
  introTimer: number;
  coachCooldown: number;
  cmdsTyped: number;
  cmdErrors: number;
  aiQueries: number;
  manLookups: number;
  eventsFired: number;
  scans: number;
  patches: number;
  redAiCooldown: number;
  blueAiCooldown: number;
  nextEntityId: number;
  pendingSfx: SfxEvent[];
  cardsPlayed: number;
  threatsCountered: number;
  mistakes: number;
  helperFollows: number;
  coachInterventions: number;
  spellsWasted: number;
  startedAtMs: number;
}

export interface ArenaMetrics {
  durationSec: number;
  condition: ArenaCondition;
  winner: Team | "draw" | null;
  blueCrowns: number;
  redCrowns: number;
  cardsPlayed: number;
  threatsCountered: number;
  threatsCounteredPerMin: number;
  mistakes: number;
  helperFollows: number;
  coachInterventions: number;
  blueTowerHpPercent: number;
  scans: number;
  patches: number;
  cmdsTyped: number;
  cmdErrors: number;
  aiQueries: number;
  manLookups: number;
}

