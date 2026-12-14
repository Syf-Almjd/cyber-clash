import type { ArenaState } from "./types";

const EXPOSE_SECONDS = 12;

function expose(state: ArenaState, towerId: string, text: string): void {
  const t = state.towers.find((x) => x.id === towerId);
  if (!t || t.destroyed) return;
  t.exposed = EXPOSE_SECONDS;
  state.announce = { text, color: "#e5533d", ttl: 2.2, maxTtl: 2.2 };
  state.pendingSfx.push("overclock");
}

// Scripted (not random) so every participant in the study faces the same incidents.
export function runIncidents(state: ArenaState): void {
  const t = state.elapsedSec;
  if (state.eventsFired === 0 && t >= 40) {
    state.eventsFired = 1;
    expose(state, "blue-left", "CVE: BLUE FIREWALL EXPOSED!");
  } else if (state.eventsFired === 1 && t >= 95) {
    state.eventsFired = 2;
    expose(state, "red-right", "CVE: RED AUTH EXPOSED!");
  } else if (state.eventsFired === 2 && t >= 140) {
    state.eventsFired = 3;
    state.blueBandwidth = Math.min(state.maxBandwidth, state.blueBandwidth + 3);
    state.redBandwidth = Math.min(state.maxBandwidth, state.redBandwidth + 3);
    state.announce = { text: "BANDWIDTH SURGE +3", color: "#f2c230", ttl: 2, maxTtl: 2 };
    state.pendingSfx.push("overclock");
  }
}

