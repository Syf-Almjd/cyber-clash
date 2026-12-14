import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  applyDefenceAction,
  computeMetrics,
  createInitialGameState,
  resolveIncomingRaid,
  resolveRivalAttack,
  runNextAutomatedAction,
} from "./engine";
import { exportSessionCsv } from "./study-data";

describe("Red vs Blue Friends simulation engine", () => {
  it("triggers AI Coach ONLY in coach condition when a wrong/harmful fix is applied", () => {
    const manual = applyDefenceAction(createInitialGameState("P01", "manual", 1000), "harm-close-443", 2000);
    assert.equal(manual.wrongOrHarmfulActionIds.length, 1);
    assert.equal(manual.coachMessages.length, 0);
    assert.equal(manual.uptimePercent, 40);

    const coach = applyDefenceAction(createInitialGameState("P02", "coach", 1000), "harm-close-443", 2000);
    assert.equal(coach.wrongOrHarmfulActionIds.length, 1);
    assert.equal(coach.coachMessages.length, 1);
    assert.equal(coach.coachMessages[0].trigger, "mistake");
  });

  it("does not trigger AI Coach on a correct fix", () => {
    const coach = applyDefenceAction(createInitialGameState("P03", "coach", 1000), "fix-ssh", 2000);
    assert.equal(coach.budget, 80);
    assert.equal(coach.coachMessages.length, 0);
    assert.equal(coach.assets.find((a) => a.id === "firewall")?.fixed, true);
  });

  it("automated condition fixes all 5 weaknesses within 100 credits with 0 mistakes", () => {
    let state = createInitialGameState("P04", "automated", 1000);
    state.defendStartedAtMs = 1000;
    for (let i = 0; i < 6; i++) {
      state = runNextAutomatedAction(state, 1000 + (i + 1) * 10_000);
    }
    state.defendEndedAtMs = 61_000;
    state = resolveIncomingRaid(state, 62_000);

    const metrics = computeMetrics(state);
    assert.equal(metrics.weaknessesFixed, 5);
    assert.equal(metrics.wrongOrHarmfulCount, 0);
    assert.equal(metrics.breachesSuffered, 0);
    assert.equal(state.budget, 0);
    assert.equal(state.automatedLog.length, 5);
  });

  it("resolves rival attack only when exploit matches an exposed weakness and activates shield", () => {
    const failed = resolveRivalAttack(createInitialGameState("P05", "manual", 1000), "exp-tls", 2000);
    assert.equal(failed.attackOutcome.succeeded, false);
    assert.equal(failed.attackOutcome.shieldActive, false);

    const won = resolveRivalAttack(createInitialGameState("P06", "manual", 1000), "exp-legacy-api", 2000);
    assert.equal(won.attackOutcome.succeeded, true);
    assert.equal(won.attackOutcome.shieldActive, true);
    assert.equal(won.attackOutcome.lootCredits, 30);
  });

  it("exports valid CSV with participant metrics", () => {
    let state = createInitialGameState("P07", "coach", 1000);
    state.defendStartedAtMs = 1000;
    state = applyDefenceAction(state, "fix-ssh", 31_000);
    state.defendEndedAtMs = 61_000;
    state.fixExplanationText = "Restricting SSH to VPN stopped brute-force logins.";
    const csv = exportSessionCsv(state);
    assert.match(csv, /^participantId,condition,defendDurationSec/);
    assert.match(csv, /P07,coach,60,1,5,1,0/);
  });
});
