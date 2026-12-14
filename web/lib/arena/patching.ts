import { CARDS, WEAKNESS_LABEL, WEAKNESS_ORDER } from "./cards";
import type { ArenaState, Team, Weakness } from "./types";

export const PATCH_COST = 2;
const PATCH_COOLDOWN = 6;

export function patchTower(state: ArenaState, towerId: string, team: Team, accept: Weakness): boolean {
  const t = state.towers.find((x) => x.id === towerId);
  if (!t || t.destroyed || t.team !== team || t.patchCooldown > 0 || !WEAKNESS_ORDER.includes(accept)) return false;
  const bw = team === "blue" ? state.blueBandwidth : state.redBandwidth;
  if (bw < PATCH_COST) return false;
  if (team === "blue") state.blueBandwidth -= PATCH_COST;
  else state.redBandwidth -= PATCH_COST;

  const old = t.weakness;
  t.weakness = accept;
  t.patchCooldown = PATCH_COOLDOWN;
  if (team === "red") t.weaknessKnown = false;

  state.spellEffects.push({ id: `patch-${state.nextEntityId++}`, team, x: t.x, y: t.y, radius: 62, color: "#6fbf73", ttl: 0.6, maxTtl: 0.6, label: "", kind: "ring" });
  state.floatingTexts.push({ x: t.x, y: t.y - t.radius * 3, text: `PATCHED > ${WEAKNESS_LABEL[accept]}`, color: "#9be28f", ttl: 1.2 });
  state.pendingSfx.push("deploy");
  state.commandLog = [
    ...state.commandLog.slice(-11),
    { id: `cmd-${state.nextEntityId++}`, team, text: `patch ${t.lane} --accept ${accept} (was ${old})`, timeStr: `${Math.floor(state.elapsedSec)}s` },
  ];

  if (team === "blue") {
    state.patches += 1;
    const attacker = state.units.find((u) => u.team === "red" && CARDS[u.cardId].attackType === accept);
    if (attacker) {
      state.mistakes += 1;
      if (state.condition === "coach") {
        state.coachInterventions += 1;
        state.coachAlert = {
          id: `coach-patch-${state.nextEntityId++}`,
          title: "THE BOSS: Wrong patch!",
          message: `${t.name} now keeps a ${WEAKNESS_LABEL[accept]} weakness, and Red's ${CARDS[attacker.cardId].name} is already on the field.`,
          counterCommand: `patch ${t.lane} --accept <other type> (after ${PATCH_COOLDOWN}s)`,
          ttl: 6.5,
        };
      }
    }
  }
  return true;
}
