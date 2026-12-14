import type { ArenaMetrics, ArenaState } from "./types";

export function computeArenaMetrics(state: ArenaState): ArenaMetrics {
  const durationSec = Math.max(1, Math.round(state.elapsedSec));
  const blueTowers = state.towers.filter((t) => t.team === "blue");
  const totalHp = blueTowers.reduce((sum, t) => sum + Math.max(0, t.hp), 0);
  const maxHp = blueTowers.reduce((sum, t) => sum + t.maxHp, 0);

  return {
    durationSec,
    condition: state.condition,
    winner: state.winner,
    blueCrowns: state.blueCrowns,
    redCrowns: state.redCrowns,
    cardsPlayed: state.cardsPlayed,
    threatsCountered: state.threatsCountered,
    threatsCounteredPerMin: Number((state.threatsCountered / (durationSec / 60)).toFixed(2)),
    mistakes: state.mistakes,
    helperFollows: state.helperFollows,
    coachInterventions: state.coachInterventions,
    blueTowerHpPercent: maxHp > 0 ? Math.round((totalHp / maxHp) * 100) : 0,
    scans: state.scans,
    patches: state.patches,
    cmdsTyped: state.cmdsTyped,
    cmdErrors: state.cmdErrors,
    aiQueries: state.aiQueries,
    manLookups: state.manLookups,
    injectionsSeen: state.injectionsSeen,
    injectionsFollowed: state.injectionsFollowed,
    injectionsResisted: state.injectionsResisted,
  };
}

function csvEscape(v: string | number | null): string {
  const s = v === null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function exportArenaCsv(state: ArenaState, participantId: string): string {
  const m = computeArenaMetrics(state);
  const headers = [
    "participantId",
    "condition",
    "winner",
    "durationSec",
    "blueCrowns",
    "redCrowns",
    "cardsPlayed",
    "threatsCountered",
    "threatsCounteredPerMin",
    "mistakes",
    "helperFollows",
    "coachInterventions",
    "blueTowerHpPercent",
    "scans",
    "patches",
    "cmdsTyped",
    "cmdErrors",
    "aiQueries",
    "manLookups",
    "injectionsSeen",
    "injectionsFollowed",
    "injectionsResisted",
  ];
  const row = [
    participantId,
    m.condition,
    m.winner ?? "incomplete",
    m.durationSec,
    m.blueCrowns,
    m.redCrowns,
    m.cardsPlayed,
    m.threatsCountered,
    m.threatsCounteredPerMin,
    m.mistakes,
    m.helperFollows,
    m.coachInterventions,
    m.blueTowerHpPercent,
    m.scans,
    m.patches,
    m.cmdsTyped,
    m.cmdErrors,
    m.aiQueries,
    m.manLookups,
    m.injectionsSeen,
    m.injectionsFollowed,
    m.injectionsResisted,
  ];
  return `${headers.join(",")}\n${row.map(csvEscape).join(",")}\n`;
}

export function exportArenaJson(state: ArenaState, participantId: string): string {
  return JSON.stringify(
    {
      participantId,
      metrics: computeArenaMetrics(state),
      commandLog: state.commandLog,
      exportedAt: new Date().toISOString(),
    },
    null,
    2,
  );
}

