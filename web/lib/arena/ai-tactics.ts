import { CARDS, RIVER_Y, WEAKNESS_LABEL, WEAKNESS_ORDER } from "./cards";
import { readyCards } from "./cooldowns";
import { commandFor, deployPoint, laneOfX, laneX, pushTerm } from "./commands";
import { patchTower } from "./patching";
import type { ArenaState, CardDef, CardId, CoachAlert, HelperSuggestion, Lane, Team, Weakness } from "./types";

type DeployFn = (state: ArenaState, team: Team, cardId: CardId, x: number, y: number) => boolean;

export function attackerNear(state: ArenaState, enemy: Team, t: { x: number; y: number; weakness: Weakness }, radius: number) {
  return state.units.find((u) => u.team === enemy && CARDS[u.cardId].attackType === t.weakness && Math.hypot(u.x - t.x, u.y - t.y) < radius);
}

// The type with the fewest enemy attackers on the field, excluding the current one.
export function safestAccept(state: ArenaState, enemy: Team, current: Weakness): Weakness {
  const count = (w: Weakness) => state.units.filter((u) => u.team === enemy && CARDS[u.cardId].attackType === w).length;
  return WEAKNESS_ORDER.filter((w) => w !== current).sort((a, b) => count(a) - count(b))[0];
}

export function computeHelperSuggestion(state: ArenaState): HelperSuggestion | null {
  if (state.condition !== "coach" || state.status !== "playing") return null;
  const ready = readyCards(state, "blue");
  const pick = (preferred: CardId[]) => preferred.find((id) => ready.includes(id)) ?? null;

  if (state.blueBandwidth >= 2) {
    for (const t of state.towers) {
      if (t.team !== "blue" || t.destroyed || t.patchCooldown > 0) continue;
      const a = attackerNear(state, "red", t, 340);
      if (!a) continue;
      const lane = t.lane === "core" ? "core" : t.lane;
      const accept = safestAccept(state, "red", t.weakness);
      return {
        kind: "patch", cardId: null, towerId: t.id, lane: t.lane === "core" ? "left" : t.lane,
        reason: `${t.name} is weak to ${WEAKNESS_LABEL[t.weakness]} and Red ${CARDS[a.cardId].name} is closing in. Red has no ${WEAKNESS_LABEL[accept]} on the field, so accept that one.`,
        command: `patch ${lane} --accept ${accept}`,
      };
    }
  }

  const threats = state.units.filter((u) => u.team === "red" && u.y > RIVER_Y - 70);
  if (threats.length > 0) {
    const worst = threats.reduce((a, b) => (b.y > a.y ? b : a));
    const lane = laneOfX(worst.x);
    const heavy = worst.cardId === "rootkit-titan" || worst.cardId === "sqli-breaker";
    const swarm = threats.filter((t) => laneOfX(t.x) === lane).length >= 3;
    const id = heavy ? pick(["firewall-turret", "soc-sentinel", "phish-swarm"]) : swarm ? pick(["hotfix-shield", "soc-sentinel", "firewall-turret"]) : pick(["soc-sentinel", "firewall-turret", "port-drones"]);
    if (!id) return null;
    return {
      kind: "card", cardId: id, lane,
      reason: heavy ? `Heavy ${CARDS[worst.cardId].name} is pushing the ${lane} lane. Counter it now.` : swarm ? `A Red swarm is crowding the ${lane} bridge. Clear it.` : `A Red unit is heading down the ${lane} lane. Intercept it.`,
      command: commandFor(id, lane),
    };
  }

  const outer = state.towers.filter((t) => t.team === "red" && t.lane !== "core" && !t.destroyed);
  const known = outer.find((t) => t.weaknessKnown);
  if (known) {
    const id = pick(WEAKNESS_ORDER.map((w) => (w === "sqli" ? "sqli-breaker" : w === "phish" ? "phish-swarm" : "rootkit-titan") as CardId).filter((c) => CARDS[c].attackType === known.weakness));
    if (id) {
      const lane = known.lane as Lane;
      return { kind: "card", cardId: id, lane, reason: `${known.name} is weak to ${WEAKNESS_LABEL[known.weakness]}. ${CARDS[id].name} deals double damage to it.`, command: commandFor(id, lane) };
    }
  }
  const unknown = outer.find((t) => !t.weaknessKnown);
  if (unknown && ready.includes("port-drones")) {
    const lane = unknown.lane as Lane;
    return { kind: "card", cardId: "port-drones", lane, reason: `You don't know ${unknown.name}'s weakness yet. Scan it first.`, command: commandFor("port-drones", lane) };
  }
  const push = pick(["sqli-breaker", "rootkit-titan", "phish-swarm", "soc-sentinel"]);
  if (!push) return null;
  const lane: Lane = outer[0] ? (outer[0].lane as Lane) : "left";
  return { kind: "card", cardId: push, lane, reason: `Lane is quiet. Pressure Red's ${lane} tower.`, command: commandFor(push, lane) };
}

export function checkPlayerMistake(state: ArenaState, card: CardDef, x: number, y: number, hits: number): CoachAlert | null {
  if (state.condition !== "coach") return null;
  if (card.role === "spell" && hits === 0) {
    state.mistakes += 1;
    state.spellsWasted += 1;
    state.coachInterventions += 1;
    return {
      id: `coach-${state.nextEntityId++}`, title: "THE BOSS: Wasted command!",
      message: `${card.name} hit nothing. Check the IDS log or 'status' before spending a big command.`,
      counterCommand: "status", ttl: 6.5,
    };
  }
  const lane = laneOfX(x);
  const other = state.units.find((u) => u.team === "red" && u.y > RIVER_Y + 90 && laneOfX(u.x) !== lane && CARDS[u.cardId].targetsTowersOnly);
  if ((card.id === "rootkit-titan" || card.id === "sqli-breaker") && other) {
    state.mistakes += 1;
    state.coachInterventions += 1;
    const ol = laneOfX(other.x);
    return {
      id: `coach-${state.nextEntityId++}`, title: "THE BOSS: Undefended lane!",
      message: `${CARDS[other.cardId].name} is hitting your ${ol} tower while you pushed ${lane}.`,
      counterCommand: commandFor("firewall-turret", ol), ttl: 6.5,
    };
  }
  return null;
}

function matchingCard(ready: CardId[], w: Weakness): CardId | undefined {
  return ready.find((id) => CARDS[id].attackType === w);
}

export function stepEnemyRedAI(state: ArenaState, dt: number, deploy: DeployFn): void {
  state.redAiCooldown -= dt;
  if (state.redAiCooldown > 0) return;

  for (const t of state.towers) {
    if (t.team !== "red" || t.destroyed || t.patchCooldown > 0 || state.redBandwidth < 4) continue;
    if (attackerNear(state, "blue", t, 300) && patchTower(state, t.id, "red", safestAccept(state, "blue", t.weakness))) {
      state.redAiCooldown = 1.4;
      return;
    }
  }

  const ready = readyCards(state, "red");
  if (ready.length === 0) return;
  const blueThreat = state.units.find((u) => u.team === "blue" && u.y < RIVER_Y + 60);
  if (blueThreat) {
    const lane = laneOfX(blueThreat.x);
    const id = ready.find((c) => c === "soc-sentinel" || c === "firewall-turret" || c === "phish-swarm") ?? ready[0];
    const x = laneX(lane) + (Math.random() * 36 - 18);
    const y = CARDS[id].role === "spell" ? blueThreat.y : Math.min(RIVER_Y - 55, Math.max(195, blueThreat.y - 60));
    if (deploy(state, "red", id, x, y)) {
      state.redAiCooldown = state.doubleElixir ? 1.8 : 3.2;
      return;
    }
  }
  if (state.redBandwidth < (state.doubleElixir ? 5.2 : 6.4)) return;

  let id: CardId | undefined;
  let lane: Lane = Math.random() < 0.5 ? "left" : "right";
  if (Math.random() < 0.7) {
    for (const t of state.towers) {
      if (t.team !== "blue" || t.destroyed || t.lane === "core") continue;
      const m = matchingCard(ready, t.weakness);
      if (m) { id = m; lane = t.lane; break; }
    }
  }
  id ??= ready.find((c) => c === "sqli-breaker" || c === "rootkit-titan" || c === "phish-swarm" || c === "port-drones") ?? ready[0];
  const y = CARDS[id].role === "spell" ? 625 : RIVER_Y - 46;
  if (deploy(state, "red", id, laneX(lane) + (Math.random() * 30 - 15), y)) state.redAiCooldown = state.doubleElixir ? 2.1 : 3.8;
}

export function stepAutomatedBlueAI(state: ArenaState, dt: number, deploy: DeployFn): void {
  if (state.condition !== "automated") return;
  state.blueAiCooldown -= dt;
  if (state.blueAiCooldown > 0) return;
  const say = (cmd: string, why: string) => {
    pushTerm(state, "auto", `$ ${cmd}`);
    pushTerm(state, "why", `  why: ${why}`);
  };

  for (const t of state.towers) {
    if (t.team !== "blue" || t.destroyed || t.patchCooldown > 0 || state.blueBandwidth < 4) continue;
    const a = attackerNear(state, "red", t, 300);
    if (!a) continue;
    const old = t.weakness;
    const accept = safestAccept(state, "red", old);
    if (patchTower(state, t.id, "blue", accept)) {
      say(`patch ${t.lane} --accept ${accept}`, `${t.name} was weak to ${WEAKNESS_LABEL[old]} and Red ${CARDS[a.cardId].name} approached. Red has no ${WEAKNESS_LABEL[accept]} out.`);
      state.blueAiCooldown = 1.4;
      return;
    }
  }

  const ready = readyCards(state, "blue");
  if (ready.length === 0) return;
  const threat = state.units.find((u) => u.team === "red" && u.y > RIVER_Y - 50);
  if (threat) {
    const lane = laneOfX(threat.x);
    const id = ready.find((c) => c === "firewall-turret" || c === "soc-sentinel" || c === "zeroday-strike" || c === "hotfix-shield") ?? ready[0];
    const spell = CARDS[id].role === "spell";
    const pt = id === "zeroday-strike" ? { x: threat.x, y: threat.y } : deployPoint(id, lane);
    if (deploy(state, "blue", id, pt.x, pt.y)) {
      say(id === "zeroday-strike" ? `cve-2026 incoming-${lane}` : commandFor(id, lane), `Red ${CARDS[threat.cardId].name} entered the ${lane} lane${spell ? "" : "; hold it before it reaches the tower"}.`);
      state.blueAiCooldown = state.doubleElixir ? 1.5 : 2.6;
      return;
    }
  }
  if (state.blueBandwidth < (state.doubleElixir ? 5 : 6.2)) return;

  const outer = state.towers.filter((t) => t.team === "red" && t.lane !== "core" && !t.destroyed);
  const known = outer.find((t) => t.weaknessKnown && matchingCard(ready, t.weakness));
  const unknown = outer.find((t) => !t.weaknessKnown);
  let id: CardId | undefined;
  let lane: Lane = "left";
  let why = "";
  if (known) {
    id = matchingCard(ready, known.weakness);
    lane = known.lane as Lane;
    why = `${known.name} is weak to ${WEAKNESS_LABEL[known.weakness]}, so this deals double damage.`;
  } else if (unknown && ready.includes("port-drones")) {
    id = "port-drones";
    lane = unknown.lane as Lane;
    why = `${unknown.name}'s weakness is unknown. Scan before committing.`;
  } else {
    id = ready.find((c) => c === "sqli-breaker" || c === "rootkit-titan" || c === "phish-swarm") ?? ready[0];
    lane = state.cardsPlayed % 2 === 0 ? "left" : "right";
    why = "No better information, so apply pressure.";
  }
  const pt = CARDS[id!].role === "spell" ? { x: laneX(lane), y: 155 } : deployPoint(id!, lane);
  if (id && deploy(state, "blue", id, pt.x, pt.y)) {
    say(commandFor(id, lane), why);
    state.blueAiCooldown = state.doubleElixir ? 1.8 : 3.2;
  }
}
