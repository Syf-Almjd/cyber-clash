import { CARDS, COOLDOWN, DECK_ORDER } from "./cards";
import type { ArenaState, CardId, Team } from "./types";

export function cooldownLeft(state: ArenaState, team: Team, id: CardId): number {
  return state.cooldowns[team][id] ?? 0;
}

export function startCooldown(state: ArenaState, team: Team, id: CardId): void {
  state.cooldowns[team][id] = COOLDOWN[id];
}

export function tickCooldowns(state: ArenaState, dt: number): void {
  for (const team of ["blue", "red"] as const) {
    const map = state.cooldowns[team];
    for (const id of DECK_ORDER) {
      const v = map[id];
      if (v !== undefined && v > 0) map[id] = Math.max(0, v - dt);
    }
  }
}

export function readyCards(state: ArenaState, team: Team): CardId[] {
  const bw = team === "blue" ? state.blueBandwidth : state.redBandwidth;
  return DECK_ORDER.filter((id) => cooldownLeft(state, team, id) === 0 && CARDS[id].cost <= bw);
}

