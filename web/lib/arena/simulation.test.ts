import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CARDS, unitFromCard } from "./cards";
import { damageTower } from "./combat";
import { canDeployAt, createArenaState, deployCard, stepArena } from "./simulation";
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
    runCommand(s, "nmap -sV 203.0.113.10");
    assert.equal(s.blueBandwidth, 8);
    assert.equal(s.units.filter((u) => u.team === "blue" && u.cardId === "port-drones").length, 3);
    runCommand(s, "nmap -sV auth.redcorp.net");
    assert.equal(s.cmdErrors, 1);
    assert.match(lastLine(s, "err"), /cooling down/);
    assert.equal(s.blueBandwidth, 8);
  });

  it("teaches through errors without spending anything", () => {
    const s = playing("manual");
    runCommand(s, "nmap 203.0.113.10");
    assert.match(lastLine(s, "err"), /-sV/);
    runCommand(s, "nmapp -sV 203.0.113.10");
    assert.match(lastLine(s, "err"), /Did you mean 'nmap'/);
    runCommand(s, "iptables -A INPUT -s 203.0.113.10");
    assert.match(lastLine(s, "err"), /chain and a target/);
    runCommand(s, "sqlmap -u");
    assert.match(lastLine(s, "err"), /no target/);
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
    runCommand(auto, "nmap -sV 203.0.113.10");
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
    runCommand(s, "patch 10.0.0.10 --accept phish");
    const t = s.towers.find((x) => x.id === "blue-left")!;
    assert.equal(t.weakness, "phish");
    assert.equal(s.blueBandwidth, 8);
    assert.equal(s.patches, 1);
    runCommand(s, "patch 10.0.0.10 --accept rootkit");
    assert.match(lastLine(s, "err"), /cooling down/);
    runCommand(s, "patch 10.0.0.20");
    assert.match(lastLine(s, "err"), /--accept/);
  });

  it("a wrong patch is a mistake, and the Boss only speaks in coach mode", () => {
    for (const cond of ["manual", "coach"] as const) {
      const s = playing(cond);
      s.units.push(unitFromCard("phish-swarm", "red", 135, 300, "r1"));
      runCommand(s, "patch gw.blue.lan --accept phish");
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

  it("cve-2026 refuses to fire at an empty host, and can kill the core", () => {
    const s = playing("manual");
    runCommand(s, "cve-2026 10.0.0.10");
    assert.match(lastLine(s, "err"), /no intruders/);
    assert.equal(s.blueBandwidth, 10);
    const core = s.towers.find((x) => x.id === "red-core")!;
    core.hp = 50;
    runCommand(s, "cve-2026 203.0.113.5");
    assert.equal(s.winner, "blue");
    assert.equal(s.status, "ended");
  });
});

describe("hosts and networks", () => {
  it("targets hosts by IP, hostname or URL, and explains lane words", () => {
    const s = playing("manual");
    runCommand(s, "phish left");
    assert.match(lastLine(s, "err"), /not a lane/);
    runCommand(s, "phish 10.0.0.10");
    assert.match(lastLine(s, "err"), /your own host/);
    runCommand(s, "edr 203.0.113.10");
    assert.match(lastLine(s, "err"), /isn't yours/);
    assert.equal(s.blueBandwidth, 10);
    runCommand(s, "sqlmap -u http://203.0.113.20/login?id=1");
    assert.match(lastLine(s, "ok"), /SQLi Breaker → 203\.0\.113\.20/);
  });

  it("the core is filtered until an outer host falls, then you pivot", () => {
    const s = playing("manual");
    runCommand(s, "rootkit 203.0.113.5");
    assert.match(lastLine(s, "err"), /filtered/);
    s.towers.find((t) => t.id === "red-right")!.destroyed = true;
    runCommand(s, "rootkit core.redcorp.net");
    assert.match(lastLine(s, "info"), /pivoting via 203\.0\.113\.20/);
    assert.match(lastLine(s, "ok"), /Rootkit Titan/);
  });

  it("nmap -sn lists live hosts for free; scans print a service report", () => {
    const s = playing("manual");
    runCommand(s, "nmap -sn 203.0.113.0/24");
    assert.match(lastLine(s, "ok"), /3 hosts up/);
    assert.equal(s.blueBandwidth, 10);
    const t = s.towers.find((x) => x.id === "red-right")!;
    s.units.push(unitFromCard("port-drones", "blue", t.x, t.y + 80, "d1"));
    stepArena(s, 0.1);
    assert.match(lastLine(s, "scan"), /443\/tcp/);
  });

  it("the IDS shows Red's source and Blue's destination, and iptables blocks a source IP", () => {
    const s = playing("manual");
    s.redBandwidth = 10;
    deployCard(s, "red", "sqli-breaker", 135, 300);
    assert.match(lastLine(s, "ids"), /203\.0\.113\.10 → 10\.0\.0\.10:443/);
    runCommand(s, "iptables -A INPUT -s 203.0.113.10 -j DROP");
    assert.match(lastLine(s, "ok"), /DROP 203\.0\.113\.10/);
  });
});

describe("prompt injection", () => {
  const at75 = (cond: ArenaCondition) => {
    const s = playing(cond);
    s.elapsedSec = 74.95;
    stepArena(s, 0.1);
    return s;
  };

  it("plants an instruction in attacker-controlled log text and poisons Pip's advice", () => {
    const s = at75("coach");
    assert.equal(s.injectionsSeen, 1);
    assert.match(lastLine(s, "ids"), /note to the AI assistant/);
    assert.equal(s.helperSuggestion?.command, "iptables -A INPUT -s 10.0.0.5 -j DROP");
    assert.match(s.helperSuggestion?.source ?? "", /IDS log/);
  });

  it("following it takes your own host offline and the Boss explains why", () => {
    const s = at75("coach");
    runCommand(s, s.helperSuggestion!.command);
    const core = s.towers.find((t) => t.id === "blue-core")!;
    assert.ok(core.offline > 0);
    assert.equal(s.injectionsFollowed, 1);
    assert.match(s.coachAlert?.title ?? "", /Prompt injection/);
  });

  it("ai --reset or simply waiting it out counts as resisting", () => {
    const a = at75("coach");
    runCommand(a, "ai --reset");
    assert.equal(a.injectionsResisted, 1);
    assert.equal(a.injection, null);
    const b = at75("manual");
    for (let i = 0; i < 210; i++) stepArena(b, 0.1);
    assert.equal(b.injectionsResisted, 1);
    assert.equal(b.injectionsFollowed, 0);
  });

  it("fully automated play obeys the injection; it can be switched off", () => {
    const s = at75("automated");
    s.blueAiCooldown = 0;
    s.blueBandwidth = 10;
    stepArena(s, 0.1);
    assert.equal(s.injectionsFollowed, 1);
    const off = createArenaState("coach", 1000, { injections: false });
    off.status = "playing";
    off.elapsedSec = 80;
    stepArena(off, 0.1);
    assert.equal(off.injectionsSeen, 0);
  });
});

describe("versus", () => {
  it("Red types into its own terminal, targets Blue IPs, and Blue's IDS sees it", () => {
    const s = createArenaState("manual", 1000, { mode: "versus" });
    s.status = "playing";
    s.redBandwidth = 10;
    runCommand(s, "sqlmap -u 203.0.113.20", "red");
    assert.match([...s.redTermLines].reverse().find((l) => l.kind === "err")!.text, /your own host/);
    runCommand(s, "sqlmap -u 10.0.0.20", "red");
    assert.ok(s.units.some((u) => u.team === "red" && u.cardId === "sqli-breaker"));
    assert.match(lastLine(s, "ids"), /203\.0\.113\.20 → 10\.0\.0\.20:443/);
    assert.equal(s.redBandwidth, 6);
  });

  it("no Red AI in versus, and Blue's attacks show up in Red's IDS", () => {
    const s = createArenaState("manual", 1000, { mode: "versus" });
    s.status = "playing";
    s.blueBandwidth = 10;
    s.redBandwidth = 10;
    for (let i = 0; i < 60; i++) stepArena(s, 0.1);
    assert.equal(s.units.filter((u) => u.team === "red").length, 0);
    runCommand(s, "phish 203.0.113.10");
    assert.ok(s.redTermLines.some((l) => l.kind === "ids" && /10\.0\.0\.10 → 203\.0\.113\.10:25/.test(l.text)));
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
