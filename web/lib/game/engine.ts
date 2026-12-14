import {
  ATTACK_OPTIONS,
  DEFENCE_ACTIONS,
  INITIAL_ASSETS,
  INITIAL_ATTACK_CREDITS,
  INITIAL_BUDGET,
  RIVAL_SERVICES,
} from "./scenario";
import { QUIZ_QUESTIONS } from "./study-data";
import type {
  GameState,
  RaidVectorResult,
  StudyCondition,
  StudyMetrics,
} from "./types";

export function createInitialGameState(
  participantId: string,
  condition: StudyCondition,
  nowMs = Date.now(),
): GameState {
  return {
    participantId,
    condition,
    a2uiDemoEnabled: false,
    phase: "setup",
    startedAtMs: nowMs,
    defendStartedAtMs: null,
    defendEndedAtMs: null,
    budget: INITIAL_BUDGET,
    attackCredits: INITIAL_ATTACK_CREDITS,
    uptimePercent: 100,
    advisoryTriggered: false,
    assets: INITIAL_ASSETS.map((a) => ({ ...a })),
    appliedActionIds: [],
    wrongOrHarmfulActionIds: [],
    helperHintsOpened: 0,
    coachMessages: [],
    automatedLog: [],
    rivalScanned: false,
    attackOutcome: {
      attempted: false,
      exploitId: null,
      succeeded: false,
      lootCredits: 0,
      shieldActive: false,
      summary: "",
    },
    raidReport: [],
    preQuizAnswers: {},
    postQuizAnswers: {},
    fixExplanationTarget: "Restrict SSH (port 22) to Admin VPN",
    fixExplanationText: "",
    questionnaire: {},
    actionLog: [
      {
        timestampMs: nowMs,
        elapsedSec: 0,
        phase: "setup",
        event: "session_created",
        detail: `participant=${participantId} condition=${condition}`,
      },
    ],
  };
}

function appendLog(state: GameState, event: string, detail: string, nowMs: number) {
  const elapsedSec = Math.max(0, Math.round((nowMs - state.startedAtMs) / 1000));
  return [...state.actionLog, { timestampMs: nowMs, elapsedSec, phase: state.phase, event, detail }];
}

export function applyDefenceAction(state: GameState, actionId: string, nowMs = Date.now()): GameState {
  const action = DEFENCE_ACTIONS.find((a) => a.id === actionId);
  if (!action) return state;
  if (state.appliedActionIds.includes(actionId)) return state;
  if (state.budget < action.cost) return state;

  const nextBudget = state.budget - action.cost;
  const nextApplied = [...state.appliedActionIds, actionId];
  const nextAssets = state.assets.map((asset) => {
    if (asset.id !== action.assetId) return asset;
    if (action.kind === "correct") return { ...asset, fixed: true };
    if (action.kind === "harmful") return { ...asset, disrupted: true };
    return asset;
  });

  const isMistake = action.kind !== "correct";
  const nextWrong = isMistake ? [...state.wrongOrHarmfulActionIds, actionId] : state.wrongOrHarmfulActionIds;
  const nextUptime = action.id === "harm-close-443" ? Math.max(20, state.uptimePercent - 60) : state.uptimePercent;

  const nextCoach = [...state.coachMessages];
  if (state.condition === "coach" && isMistake) {
    nextCoach.push({
      id: `coach-${actionId}-${nowMs}`,
      trigger: "mistake",
      title: `The Boss: Mistake on "${action.title}"`,
      body: action.coachFeedback,
      howToFix: "Review the asset weakness note and choose a defence that fixes the root cause without breaking uptime.",
    });
  }

  return {
    ...state,
    budget: nextBudget,
    uptimePercent: nextUptime,
    advisoryTriggered: true,
    assets: nextAssets,
    appliedActionIds: nextApplied,
    wrongOrHarmfulActionIds: nextWrong,
    coachMessages: nextCoach,
    actionLog: appendLog(
      state,
      isMistake ? "defence_mistake" : "defence_fixed",
      `${action.id} (${action.kind}, cost=${action.cost})`,
      nowMs,
    ),
  };
}

export function runNextAutomatedAction(state: GameState, nowMs = Date.now()): GameState {
  if (state.condition !== "automated") return state;
  const nextCorrect = DEFENCE_ACTIONS.find(
    (a) => a.kind === "correct" && !state.appliedActionIds.includes(a.id) && state.budget >= a.cost,
  );
  if (!nextCorrect) return state;

  const updated = applyDefenceAction(state, nextCorrect.id, nowMs);
  return {
    ...updated,
    automatedLog: [
      ...updated.automatedLog,
      `[Auto-AI] Applied "${nextCorrect.title}" (-${nextCorrect.cost} cr): ${nextCorrect.automatedReason}`,
    ],
  };
}

export function resolveRivalAttack(state: GameState, exploitId: string, nowMs = Date.now()): GameState {
  if (state.attackOutcome.attempted) return state;
  const option = ATTACK_OPTIONS.find((o) => o.id === exploitId);
  if (!option || state.attackCredits < option.cost) return state;

  const service = RIVAL_SERVICES.find((s) => s.id === option.targetServiceId);
  const succeeded = Boolean(service?.vulnerable && service.matchingExploitId === option.id);

  return {
    ...state,
    attackCredits: state.attackCredits - option.cost + (succeeded ? 30 : 0),
    attackOutcome: {
      attempted: true,
      exploitId,
      succeeded,
      lootCredits: succeeded ? 30 : 0,
      shieldActive: succeeded,
      summary: succeeded
        ? "Simulated exploit matched NovaTech's exposed Legacy Admin API on port 8080. You gained +30 credits, and a 24-hour cooldown shield now protects NovaTech from repeat raids."
        : "Attack blocked! The target service did not have a matching weakness. You spent 20 attack credits.",
    },
    actionLog: appendLog(state, "attack_resolved", `${exploitId} succeeded=${succeeded}`, nowMs),
  };
}

export function resolveIncomingRaid(state: GameState, nowMs = Date.now()): GameState {
  const vectorNames: Record<string, { attack: string; impact: string }> = {
    firewall: { attack: "External SSH Brute-Force Scan", impact: "Attacker gained shell access via open port 22." },
    webserver: { attack: "Remote CVE Exploit on Web Server", impact: "Attacker ran remote code on unpatched framework v2.1." },
    database: { attack: "Default Credential Database Login", impact: "Attacker extracted customer records using admin123." },
    accounts: { attack: "Credential Stuffing on Staff Accounts", impact: "Reused password opened admin portal without MFA." },
    staff: { attack: "Fake Invoice Phishing Wave", impact: "Finance staff clicked spoofed link and leaked login." },
  };

  const report: RaidVectorResult[] = state.assets.map((asset) => {
    const meta = vectorNames[asset.id];
    return {
      assetId: asset.id,
      assetName: asset.name,
      attackName: meta.attack,
      blocked: asset.fixed,
      reason: asset.fixed
        ? `Blocked: "${asset.weaknessLabel}" was remediated before the raid arrived.`
        : `Breached: "${asset.weaknessLabel}" remained unfixed when the offline raid resolved.`,
      impact: asset.fixed ? "No loss." : meta.impact,
    };
  });

  const breaches = report.filter((r) => !r.blocked);
  const nextCoach = [...state.coachMessages];
  if (state.condition === "coach" && breaches.length > 0) {
    nextCoach.push({
      id: `coach-breach-${nowMs}`,
      trigger: "breach",
      title: `The Boss: ${breaches.length} Breach${breaches.length > 1 ? "es" : ""} in Async Raid`,
      body: `Rival attackers exploited: ${breaches.map((b) => b.assetName).join(", ")}.`,
      howToFix: "In the next round, match every open weakness to its specific defence before ending the Defend phase.",
    });
  }

  return {
    ...state,
    raidReport: report,
    coachMessages: nextCoach,
    actionLog: appendLog(state, "raid_resolved", `breaches=${breaches.length}`, nowMs),
  };
}

export function scoreQuiz(answers: Record<string, number>): number {
  return QUIZ_QUESTIONS.reduce((sum, q) => sum + (answers[q.id] === q.correctIndex ? 1 : 0), 0);
}

export function computeMetrics(state: GameState): StudyMetrics {
  const defendMs =
    state.defendStartedAtMs && state.defendEndedAtMs
      ? Math.max(1000, state.defendEndedAtMs - state.defendStartedAtMs)
      : 60_000;
  const defendDurationSec = Math.round(defendMs / 1000);
  const weaknessesFixed = state.assets.filter((a) => a.fixed).length;
  const fixesPerMinute = Number((weaknessesFixed / (defendDurationSec / 60)).toFixed(2));
  const preQuizScore = scoreQuiz(state.preQuizAnswers);
  const postQuizScore = scoreQuiz(state.postQuizAnswers);

  return {
    defendDurationSec,
    weaknessesTotal: state.assets.length,
    weaknessesFixed,
    fixesPerMinute,
    wrongOrHarmfulCount: state.wrongOrHarmfulActionIds.length,
    breachesSuffered: state.raidReport.filter((r) => !r.blocked).length,
    attackSuccess: state.attackOutcome.succeeded,
    preQuizScore,
    postQuizScore,
    quizGain: postQuizScore - preQuizScore,
    helperHintsOpened: state.helperHintsOpened,
    coachInterventions: state.coachMessages.length,
  };
}
