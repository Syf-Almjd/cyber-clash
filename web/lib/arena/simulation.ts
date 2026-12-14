import { checkPlayerMistake, computeHelperSuggestion, stepAutomatedBlueAI, stepEnemyRedAI } from "./ai-tactics";
import { ARENA_H, ARENA_W, CARDS, LEFT_BRIDGE_X, RIGHT_BRIDGE_X, RIVER_Y } from "./cards";
import { commandFor, idsLine, pushTerm } from "./commands";
import { cooldownLeft, startCooldown, tickCooldowns } from "./cooldowns";
import { damageTower, damageUnit, spawnBurst, stepCombat, stepEffects } from "./combat";
import { runIncidents } from "./incidents";
import { poisonSuggestion, stepInjection } from "./injection";
import type { ArenaCondition, ArenaState, CardId, MatchMode, Team, Tower, Weakness } from "./types";

const START_WEAKNESS: Record<string, Weakness> = {
  "red-left": "phish", "red-right": "sqli", "red-core": "rootkit",
  "blue-left": "sqli", "blue-right": "rootkit", "blue-core": "phish",
};

function tower(id: string, team: Team, lane: Tower["lane"], name: string, x: number, y: number, hp: number, radius: number, dps: number, range: number): Tower {
  return {
    id, team, lane, name, x, y, hp, maxHp: hp, radius, range, dps, attackCooldown: 0, destroyed: false, flash: 0,
    weakness: START_WEAKNESS[id], weaknessKnown: false, patchCooldown: 0, exposed: 0, offline: 0,
  };
}

function makeTowers(): Tower[] {
  return [
    tower("red-left", "red", "left", "Red Firewall", LEFT_BRIDGE_X, 155, 1400, 26, 88, 165),
    tower("red-right", "red", "right", "Red Auth", RIGHT_BRIDGE_X, 155, 1400, 26, 88, 165),
    tower("red-core", "red", "core", "Red Mainframe", ARENA_W / 2, 104, 2400, 34, 112, 180),
    tower("blue-left", "blue", "left", "Blue Firewall", LEFT_BRIDGE_X, 625, 1400, 26, 88, 165),
    tower("blue-right", "blue", "right", "Blue Auth", RIGHT_BRIDGE_X, 625, 1400, 26, 88, 165),
    tower("blue-core", "blue", "core", "Blue Mainframe", ARENA_W / 2, 694, 2400, 34, 112, 180),
  ];
}

export interface MatchOptions {
  mode?: MatchMode;
  injections?: boolean;
}

export function createArenaState(condition: ArenaCondition, nowMs = Date.now(), opts: MatchOptions = {}): ArenaState {
  const mode = opts.mode ?? "solo";
  const state: ArenaState = {
    status: "lobby",
    condition,
    mode,
    elapsedSec: 0,
    matchLengthSec: 180,
    overtime: false,
    doubleElixir: false,
    blueBandwidth: 5,
    redBandwidth: 5,
    maxBandwidth: 10,
    cooldowns: { blue: {}, red: {} },
    termLines: [],
    redTermLines: [],
    aiGhost: null,
    towers: makeTowers(),
    units: [],
    projectiles: [],
    spellEffects: [],
    particles: [],
    floatingTexts: [],
    shakeIntensity: 0,
    blueCrowns: 0,
    redCrowns: 0,
    winner: null,
    commandLog: [],
    helperSuggestion: null,
    coachAlert: null,
    announce: { text: "BATTLE START!", color: "#f2c230", ttl: 1.6, maxTtl: 1.6 },
    introTimer: 0,
    coachCooldown: 0,
    cmdsTyped: 0,
    cmdErrors: 0,
    aiQueries: 0,
    manLookups: 0,
    eventsFired: 0,
    scans: 0,
    patches: 0,
    redAiCooldown: 2.2,
    blueAiCooldown: 1.8,
    nextEntityId: 1,
    pendingSfx: [],
    cardsPlayed: 0,
    threatsCountered: 0,
    mistakes: 0,
    helperFollows: 0,
    coachInterventions: 0,
    spellsWasted: 0,
    injectionsOn: opts.injections ?? true,
    injection: null,
    injectionsSeen: 0,
    injectionsFollowed: 0,
    injectionsResisted: 0,
    startedAtMs: nowMs,
  };
  pushTerm(state, "info", "connected to soc-jumpbox · scope 203.0.113.0/24");
  pushTerm(state, "info", "type 'hosts' to see targets, 'help' for commands");
  if (condition === "coach") pushTerm(state, "ai", "AI> I'll suggest moves. You make the calls.");
  if (condition === "automated") pushTerm(state, "info", "auto mode: the AI types. Read its reasons.");
  if (mode === "coop") pushTerm(state, "info", "co-op: you and your friend share this terminal and bandwidth");
  if (mode === "versus") {
    pushTerm(state, "info", "versus: your friend is Red. Their hosts are 203.0.113.x");
    pushTerm(state, "info", "connected to red-c2 · scope 10.0.0.0/24", "red");
    pushTerm(state, "info", "you are RED (top). Targets are 10.0.0.x. Type 'hosts' to list them", "red");
  }
  return state;
}

function fmtTime(sec: number): string {
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
}

export function canDeployAt(state: ArenaState, team: Team, cardId: CardId, x: number, y: number): boolean {
  if (x < 24 || x > ARENA_W - 24 || y < 24 || y > ARENA_H - 24) return false;
  if (CARDS[cardId].role === "spell") return true;
  if (team === "blue") {
    if (y >= RIVER_Y + 24) return true;
    const redLeftDown = state.towers.find((t) => t.id === "red-left")?.destroyed;
    const redRightDown = state.towers.find((t) => t.id === "red-right")?.destroyed;
    if (redLeftDown && x < ARENA_W / 2 && y >= 235) return true;
    if (redRightDown && x >= ARENA_W / 2 && y >= 235) return true;
    return false;
  }
  if (y <= RIVER_Y - 24) return true;
  const blueLeftDown = state.towers.find((t) => t.id === "blue-left")?.destroyed;
  const blueRightDown = state.towers.find((t) => t.id === "blue-right")?.destroyed;
  if (blueLeftDown && x < ARENA_W / 2 && y <= ARENA_H - 235) return true;
  if (blueRightDown && x >= ARENA_W / 2 && y <= ARENA_H - 235) return true;
  return false;
}

function castSpell(state: ArenaState, team: Team, cardId: CardId, x: number, y: number): number {
  const card = CARDS[cardId];
  const rad = card.spellRadius ?? 90;
  let hits = 0;
  state.spellEffects.push({
    id: `sp-${state.nextEntityId++}`, team, x, y, radius: rad, color: card.color, ttl: 0.9, maxTtl: 0.9, label: card.command,
    kind: cardId === "zeroday-strike" ? "meteor" : "heal",
  });
  spawnBurst(state, x, y, card.color, 22);
  state.shakeIntensity = Math.max(state.shakeIntensity, cardId === "zeroday-strike" ? 9 : 3);
  state.pendingSfx.push("spell");

  for (const u of state.units) {
    if (Math.hypot(u.x - x, u.y - y) > rad + u.radius) continue;
    if (u.team !== team && card.spellDamage) {
      damageUnit(state, u, card.spellDamage);
      hits++;
    } else if (u.team === team && card.healAmount) {
      u.hp = Math.min(u.maxHp, u.hp + card.healAmount);
      u.shieldHp = Math.max(u.shieldHp, 120);
      state.floatingTexts.push({ x: u.x, y: u.y - 14, text: `+${card.healAmount}`, color: "#6ee7b7", ttl: 0.7 });
      hits++;
    }
  }
  for (const t of state.towers) {
    if (t.destroyed || Math.hypot(t.x - x, t.y - y) > rad + t.radius) continue;
    if (t.team !== team && card.spellDamage) {
      damageTower(state, t, card.spellDamage * 0.75);
      hits++;
    } else if (t.team === team && card.healAmount) {
      t.hp = Math.min(t.maxHp, t.hp + card.healAmount * 0.5);
      hits++;
    }
  }
  return hits;
}

function spawnUnits(state: ArenaState, team: Team, cardId: CardId, x: number, y: number): void {
  const card = CARDS[cardId];
  state.pendingSfx.push("deploy");
  spawnBurst(state, x, y, card.color, 10);
  state.spellEffects.push({ id: `ring-${state.nextEntityId++}`, team, x, y, radius: 38, color: card.color, ttl: 0.5, maxTtl: 0.5, label: "", kind: "ring" });
  for (let i = 0; i < card.count; i++) {
    const spread = card.count > 1 ? (i - (card.count - 1) / 2) * 22 : 0;
    state.units.push({
      id: `u-${state.nextEntityId++}`,
      team,
      cardId,
      x: Math.max(24, Math.min(ARENA_W - 24, x + spread)),
      y: Math.max(24, Math.min(ARENA_H - 24, y + (i % 2 === 0 ? -7 : 7))),
      hp: card.hp,
      maxHp: card.hp,
      dps: card.dps,
      speed: card.speed,
      range: card.range,
      radius: card.radius,
      targetsTowersOnly: card.targetsTowersOnly,
      isBuilding: card.role === "building",
      lifeRemaining: card.lifetimeSec ?? 999,
      attackCooldown: 0.25,
      shieldHp: 0,
      color: card.color,
      glyph: card.glyph,
      animT: Math.random() * 6,
      flash: 0,
      dir: team === "blue" ? -Math.PI / 2 : Math.PI / 2,
    });
  }
}

export function deployCard(state: ArenaState, team: Team, cardId: CardId, x: number, y: number): boolean {
  const bw = team === "blue" ? state.blueBandwidth : state.redBandwidth;
  const card = CARDS[cardId];
  if (cooldownLeft(state, team, cardId) > 0 || bw < card.cost || !canDeployAt(state, team, cardId, x, y)) return false;
  startCooldown(state, team, cardId);

  if (team === "blue") {
    state.blueBandwidth -= card.cost;
    state.cardsPlayed += 1;
    if (state.helperSuggestion?.cardId === cardId) state.helperFollows += 1;
  } else {
    state.redBandwidth -= card.cost;
  }

  const lane = x < ARENA_W / 2 ? "left" : "right";
  state.commandLog = [
    ...state.commandLog.slice(-11),
    { id: `cmd-${state.nextEntityId++}`, team, text: commandFor(cardId, lane, team), timeStr: fmtTime(state.elapsedSec) },
  ];
  const ids = idsLine(cardId, lane, team);
  if (ids) pushTerm(state, "ids", ids, team === "red" ? "blue" : "red");

  let hits = 0;
  if (card.role === "spell") hits = castSpell(state, team, cardId, x, y);
  else spawnUnits(state, team, cardId, x, y);

  if (team === "blue") {
    const alert = checkPlayerMistake(state, card, x, y, hits);
    if (alert) state.coachAlert = alert;
  }
  return true;
}

export function stepArena(state: ArenaState, dtSec: number): void {
  if (state.status !== "playing") return;
  const dt = Math.min(0.1, Math.max(0.001, dtSec));

  if (state.introTimer > 0) {
    const prev = Math.ceil(state.introTimer / 0.7);
    state.introTimer = Math.max(0, state.introTimer - dt);
    const cur = Math.ceil(state.introTimer / 0.7);
    if (cur !== prev) {
      if (cur > 0) {
        state.announce = { text: String(cur), color: "#f2c230", ttl: 0.68, maxTtl: 0.68 };
        state.pendingSfx.push("tick");
      } else {
        state.announce = { text: "FIGHT!", color: "#6fbf73", ttl: 0.9, maxTtl: 0.9 };
        state.pendingSfx.push("overclock");
      }
    }
    stepEffects(state, dt);
    return;
  }

  state.elapsedSec += dt;

  if (!state.doubleElixir && state.elapsedSec >= state.matchLengthSec - 60) {
    state.doubleElixir = true;
    state.pendingSfx.push("overclock");
    state.announce = { text: "2x OVERCLOCK!", color: "#f2c230", ttl: 1.6, maxTtl: 1.6 };
  }

  runIncidents(state);
  tickCooldowns(state, dt);

  const regen = state.doubleElixir ? 0.84 : 0.42;
  state.blueBandwidth = Math.min(state.maxBandwidth, state.blueBandwidth + regen * dt);
  state.redBandwidth = Math.min(state.maxBandwidth, state.redBandwidth + regen * dt);

  for (const t of state.towers) t.offline = Math.max(0, t.offline - dt);
  stepInjection(state, dt);
  if (state.mode !== "versus") stepEnemyRedAI(state, dt, deployCard);
  stepAutomatedBlueAI(state, dt, deployCard);
  stepCombat(state, dt);
  stepEffects(state, dt);
  state.helperSuggestion = poisonSuggestion(state) ?? computeHelperSuggestion(state);

  if (state.status === "playing" && state.elapsedSec >= state.matchLengthSec) {
    if (state.blueCrowns !== state.redCrowns) {
      state.winner = state.blueCrowns > state.redCrowns ? "blue" : "red";
      state.pendingSfx.push(state.winner === "blue" ? "victory" : "defeat");
      state.status = "ended";
    } else if (!state.overtime) {
      state.overtime = true;
      state.matchLengthSec += 60;
      state.doubleElixir = true;
      state.pendingSfx.push("overclock");
      state.announce = { text: "SUDDEN DEATH!", color: "#e5533d", ttl: 1.8, maxTtl: 1.8 };
    } else {
      state.winner = "draw";
      state.status = "ended";
    }
  }
}

export function towerAtPoint(state: ArenaState, x: number, y: number): Tower | null {
  for (const t of state.towers) {
    if (t.destroyed) continue;
    if (Math.hypot(t.x - x, t.y - t.radius * 0.4 - y) <= t.radius * 2) return t;
  }
  return null;
}

export function stepAttractDemo(state: ArenaState, dtSec: number): void {
  const dt = Math.min(0.05, Math.max(0.001, dtSec));
  state.elapsedSec += dt;
  state.blueBandwidth = Math.min(state.maxBandwidth, state.blueBandwidth + 0.7 * dt);
  state.redBandwidth = Math.min(state.maxBandwidth, state.redBandwidth + 0.7 * dt);
  tickCooldowns(state, dt);
  stepEnemyRedAI(state, dt, deployCard);
  stepAutomatedBlueAI(state, dt, deployCard);
  stepCombat(state, dt);
  stepEffects(state, dt);
  state.pendingSfx.length = 0;
}
