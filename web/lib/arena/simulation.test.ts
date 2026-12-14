import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CARDS, unitFromCard } from "./cards";
import { damageTower } from "./combat";
import { canDeployAt, createArenaState, stepArena } from "./simulation";
import { runCommand } from "./terminal";
import { exportArenaCsv } from "./telemetry";
import type { ArenaCondition } from "./types";

function playing(condition: ArenaCondition) {
  const s = createArenaState(condition, 1000);
  s.status = "playing";
  s.blueBandwidth = 10;
  return s;
}
const lastLine = (s: ReturnType<typeof playing>, kind: string) => [...s.termLines].reverse().find((l) => l.kind === kind)?.text ?? "";

describe("typed commands", () => {
  it("runs a command: spends BW, spawns units, starts a cooldown, blocks a repeat", () => {
    const s = playing("manual");
    runCommand(s, "nmap -sV left");
    assert.equal(s.blueBandwidth, 8);
    assert.equal(s.units.filter((u) => u.team === "blue" && u.cardId === "port-drones").length, 3);
    runCommand(s, "nmap -sV right");
    assert.equal(s.cmdErrors, 1);
    assert.match(lastLine(s, "err"), /cooling down/);
    assert.equal(s.blueBandwidth, 8);
  });

  it("teaches through errors without spending anything", () => {
    const s = playing("manual");
    runCommand(s, "nmap left");
    assert.match(lastLine(s, "err"), /-sV/);
    runCommand(s, "nmapp -sV left");
    assert.match(lastLine(s, "err"), /Did you mean 'nmap'/);
    runCommand(s, "iptables -A INPUT left");
    assert.match(lastLine(s, "err"), /chain and a target/);
    runCommand(s, "sqlmap");
    assert.match(lastLine(s, "err"), /which lane/);
    assert.equal(s.blueBandwidth, 10);
    assert.equal(s.cmdErrors, 4);
  });

  it("gates AI help by mode", () => {
    const manual = playing("manual");
    runCommand(manual, "ai what should I do");
    runCommand(manual, "man nmap");
    assert.equal(manual.aiQueries, 0);
    assert.equal(manual.cmdErrors, 2);

    const coach = playing("coach");
    runCommand(coach, "ai what is sqli");
    assert.equal(coach.aiQueries, 1);
    assert.match(lastLine(coach, "ai"), /AI>/);
    runCommand(coach, "man nmap");
    assert.equal(coach.manLookups, 1);
    assert.ok(coach.termLines.some((l) => /REAL LIFE/.test(l.text)));

    const auto = playing("automated");
    const before = auto.termLines.length;
    runCommand(auto, "nmap -sV left");
    assert.equal(auto.termLines.length, before);
  });

  it("ai suggests a runnable command and remembers it for Tab", () => {
    const s = playing("coach");
    runCommand(s, "ai what should I do");
    assert.ok(s.aiGhost);
    runCommand(s, s.aiGhost!);
    assert.equal(s.cmdErrors, 0);
  });
});

describe("weaknesses, scanning, patching, incidents", () => {
  it("matching attack type deals 1.75x, CVE exposure 1.5x, and reveals the weakness", () => {
    const s = playing("manual");
    const t = s.towers.find((x) => x.id === "red-right")!;
    assert.equal(t.weakness, "sqli");
    assert.equal(t.weaknessKnown, false);
    damageTower(s, t, 100, "phish");
    assert.equal(t.hp, 1300);
    damageTower(s, t, 100, "sqli");
    assert.equal(t.hp, 1300 - 175);
    assert.equal(t.weaknessKnown, true);
    t.exposed = 5;
    damageTower(s, t, 100);
    assert.equal(t.hp, 1300 - 175 - 150);
  });

  it("drones near a red tower scan it", () => {
    const s = playing("manual");
    const t = s.towers.find((x) => x.id === "red-left")!;
    const d = unitFromCard("port-drones", "blue", t.x, t.y + 80, "d1");
    s.units.push(d);
    stepArena(s, 0.1);
    assert.equal(t.weaknessKnown, true);
    assert.equal(s.scans, 1);
  });

  it("patch command picks the accepted weakness, costs 2 BW, has a cooldown", () => {
    const s = playing("manual");
    runCommand(s, "patch left --accept phish");
    const t = s.towers.find((x) => x.id === "blue-left")!;
    assert.equal(t.weakness, "phish");
    assert.equal(s.blueBandwidth, 8);
    assert.equal(s.patches, 1);
    runCommand(s, "patch left --accept rootkit");
    assert.match(lastLine(s, "err"), /cooling down/);
    runCommand(s, "patch right");
    assert.match(lastLine(s, "err"), /--accept/);
  });

  it("a wrong patch is a mistake, and the Boss only speaks in coach mode", () => {
    for (const cond of ["manual", "coach"] as const) {
      const s = playing(cond);
      s.units.push(unitFromCard("phish-swarm", "red", 135, 300, "r1"));
      runCommand(s, "patch left --accept phish");
      assert.equal(s.mistakes, 1);
      assert.equal(s.coachAlert !== null, cond === "coach");
    }
  });

  it("scripted CVE incident exposes a tower at 40s", () => {
    const s = playing("manual");
    s.elapsedSec = 39.95;
    stepArena(s, 0.1);
    assert.equal(s.eventsFired, 1);
    assert.ok(s.towers.find((x) => x.id === "blue-left")!.exposed > 0);
  });

  it("cve-2026 refuses to fire at an empty lane, and can kill the core", () => {
    const s = playing("manual");
    runCommand(s, "cve-2026 incoming-left");
    assert.match(lastLine(s, "err"), /no hostile units/);
    assert.equal(s.blueBandwidth, 10);
    const core = s.towers.find((x) => x.id === "red-core")!;
    core.hp = 50;
    runCommand(s, "cve-2026 core");
    assert.equal(s.winner, "blue");
    assert.equal(s.status, "ended");
  });
});

describe("arena rules", () => {
  it("troops cannot deploy across the river until the outer tower falls", () => {
    const s = createArenaState("manual", 1000);
    assert.equal(canDeployAt(s, "blue", "soc-sentinel", 135, 260), false);
    assert.equal(canDeployAt(s, "blue", "zeroday-strike", 135, 155), true);
    s.towers.find((t) => t.id === "red-left")!.destroyed = true;
    assert.equal(canDeployAt(s, "blue", "soc-sentinel", 135, 260), true);
  });

  it("automated mode types its own commands and explains why; CSV exports", () => {
    const s = playing("automated");
    for (let i = 0; i < 150; i++) stepArena(s, 0.1);
    assert.ok(s.cardsPlayed >= 1);
    assert.ok(s.termLines.some((l) => l.kind === "auto"));
    assert.ok(s.termLines.some((l) => l.kind === "why"));
    const csv = exportArenaCsv(s, "P12");
    assert.match(csv, /^participantId,condition,winner,durationSec/);
    assert.match(csv, /cmdsTyped,cmdErrors,aiQueries,manLookups/);
    assert.ok(CARDS["port-drones"].cost === 2);
  });
});
