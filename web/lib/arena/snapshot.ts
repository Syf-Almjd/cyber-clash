import type { ArenaState, SfxEvent, Team, TermLine } from "./types";

// The host runs the only simulation. Several times a second it sends the friend
// everything needed to draw the board and HUD. Particles stay local (cosmetic).
const SHARED = [
  "status", "condition", "mode", "elapsedSec", "matchLengthSec", "overtime", "doubleElixir",
  "blueBandwidth", "redBandwidth", "maxBandwidth", "cooldowns", "towers", "units", "projectiles",
  "spellEffects", "floatingTexts", "shakeIntensity", "blueCrowns", "redCrowns", "winner",
  "helperSuggestion", "coachAlert", "announce", "introTimer", "injection",
  "cmdsTyped", "cmdErrors", "aiQueries", "manLookups", "scans", "patches", "mistakes",
  "threatsCountered", "coachInterventions", "helperFollows", "cardsPlayed",
  "injectionsSeen", "injectionsFollowed", "injectionsResisted",
] as const satisfies readonly (keyof ArenaState)[];

type Shared = Pick<ArenaState, (typeof SHARED)[number]>;

export interface Snapshot {
  s: Shared;
  /** The friend's terminal, only when it changed since the last snapshot. */
  term?: TermLine[];
  sfx: SfxEvent[];
}

export function termFor(state: ArenaState, team: Team): TermLine[] {
  return team === "red" ? state.redTermLines : state.termLines;
}

export function makeSnapshot(state: ArenaState, friend: Team, sendTerm: boolean, sfx: SfxEvent[]): Snapshot {
  const s = {} as Record<string, unknown>;
  for (const k of SHARED) s[k] = state[k];
  return { s: s as Shared, term: sendTerm ? termFor(state, friend).slice(-60) : undefined, sfx };
}

/** Applies a snapshot, keeping unit positions so the friend's view can glide between updates. */
export function applySnapshot(local: ArenaState, snap: Snapshot, me: Team): void {
  const prev = new Map(local.units.map((u) => [u.id, u]));
  Object.assign(local, snap.s);
  for (const u of local.units) {
    const old = prev.get(u.id) as (typeof u & { tx?: number; ty?: number }) | undefined;
    const target = u as typeof u & { tx?: number; ty?: number };
    target.tx = u.x;
    target.ty = u.y;
    if (old) {
      u.x = old.x;
      u.y = old.y;
    }
  }
  if (snap.term) {
    if (me === "red") local.redTermLines = snap.term;
    else local.termLines = snap.term;
  }
}

/** Moves each unit a little toward its latest known position. */
export function glideUnits(local: ArenaState, dt: number): void {
  const k = Math.min(1, dt * 14);
  for (const u of local.units as (ArenaState["units"][number] & { tx?: number; ty?: number })[]) {
    if (u.tx === undefined || u.ty === undefined) continue;
    u.x += (u.tx - u.x) * k;
    u.y += (u.ty - u.y) * k;
  }
}
