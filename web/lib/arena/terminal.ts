import { askAi } from "./ai-helper";
import { CARDS, RIVER_Y, WEAKNESS_LABEL, WEAKNESS_ORDER } from "./cards";
import { SPEC_BY_NAME, SPECS, deployPoint, laneOfX, manLines, nearestCommand, pushTerm } from "./commands";
import type { CmdSpec } from "./commands";
import { cooldownLeft } from "./cooldowns";
import { HOSTS, LANE_WORD, RED_NET, findTarget, hostsTable, laneForCore, xOfTower } from "./network";
import { patchTower } from "./patching";
import { deployCard } from "./simulation";
import type { ArenaState, CardId, Lane, Team, Tower, Weakness } from "./types";

function fail(state: ArenaState, msg: string, hint?: string): null {
  state.cmdErrors += 1;
  pushTerm(state, "err", `error: ${msg}`);
  if (hint && state.condition === "coach") pushTerm(state, "ai", `AI> ${hint}`);
  return null;
}

const ip = (t: Tower) => HOSTS[t.id].ip;

function statusLines(state: ArenaState): string[] {
  const rows = state.towers.map((t) => {
    const weak = t.team === "blue" || t.weaknessKnown ? WEAKNESS_LABEL[t.weakness] : "???";
    const hp = t.destroyed ? "down" : `${Math.ceil(t.hp)}/${t.maxHp}`;
    const flags = [t.exposed > 0 ? "CVE!" : "", t.patchCooldown > 0 ? `patch ${Math.ceil(t.patchCooldown)}s` : ""].filter(Boolean).join(" ");
    return `${ip(t).padEnd(13)} ${hp.padEnd(10)} ${weak.padEnd(5)} ${flags}`;
  });
  const ready = SPECS.filter((s) => s.card && cooldownLeft(state, "blue", s.card) === 0 && CARDS[s.card].cost <= state.blueBandwidth).map((s) => s.name);
  return [...rows, `BW ${state.blueBandwidth.toFixed(1)}  ready: ${ready.join(" ") || "none"}`];
}

function example(spec: CmdSpec): string {
  return spec.usage.replace("<ip>", "203.0.113.10").replace("<your-ip>", "10.0.0.10").replace("<attacker-ip>", "203.0.113.10");
}

// Finds the host a command aims at, and checks it is on the expected side.
function target(state: ArenaState, args: string[], spec: CmdSpec, side: Team | "any"): Tower | null {
  const t = findTarget(state, args);
  if (!t) {
    const hint = "Type 'hosts' to list every address, or click a tower.";
    if (args.some((a) => LANE_WORD.test(a))) return fail(state, `target a host, not a lane. e.g. ${example(spec)}`, hint);
    return fail(state, `no target. usage: ${spec.usage}`, hint);
  }
  if (side === "red" && t.team === "blue") return fail(state, `${ip(t)} is your own host. Targets are in ${RED_NET}.`);
  if (side === "blue" && t.team === "red") return fail(state, `${ip(t)} isn't yours. Use one of your 10.0.0.x hosts.`);
  return t;
}

// Red outer hosts are reachable directly. The core is only reachable by pivoting through a fallen outer host.
function routeTo(state: ArenaState, t: Tower): Lane | null {
  if (t.lane !== "core") {
    if (t.destroyed) return fail(state, `${ip(t)} is down. Pivot to the core: ${HOSTS["red-core"].ip}`);
    return t.lane;
  }
  const via = laneForCore(state, "red");
  if (!via) return fail(state, `${ip(t)} filtered. The core is only reachable through a compromised host.`, "Take down 203.0.113.10 or .20 first, then pivot.");
  pushTerm(state, "info", `pivoting via ${HOSTS[`red-${via}`].ip}`);
  return via;
}

function finish(state: ArenaState, id: CardId, pt: { x: number; y: number }, dest: string): void {
  const card = CARDS[id];
  const left = cooldownLeft(state, "blue", id);
  if (left > 0) return void fail(state, `${SPECS.find((s) => s.card === id)!.name} cooling down ${left.toFixed(1)}s`);
  if (state.blueBandwidth < card.cost) return void fail(state, `need ${card.cost} BW, you have ${state.blueBandwidth.toFixed(1)}`, "Bandwidth refills over time. A cheap nmap is a good use of a short wait.");
  if (deployCard(state, "blue", id, pt.x, pt.y)) pushTerm(state, "ok", `ok: ${card.name} → ${dest}  -${card.cost} BW`);
  else fail(state, "command rejected");
}

const onOwnSide = (id: CardId, x: number) => ({ x, y: deployPoint(id, "left").y });

function runPatch(state: ArenaState, args: string[]): void {
  const t = target(state, args, SPEC_BY_NAME.patch, "blue");
  if (!t) return;
  const ai = args.indexOf("--accept");
  const accept = (ai >= 0 ? args[ai + 1] : undefined)?.toLowerCase() as Weakness | undefined;
  if (ai < 0 || !accept || !WEAKNESS_ORDER.includes(accept)) {
    return void fail(state, "patch needs a risk decision: --accept <sqli|phish|rootkit>", "You can't remove every weakness. Keep the one Red isn't using.");
  }
  if (t.destroyed) return void fail(state, `${ip(t)} is down`);
  if (t.patchCooldown > 0) return void fail(state, `${ip(t)} patch cooling down ${Math.ceil(t.patchCooldown)}s`);
  if (state.blueBandwidth < 2) return void fail(state, `need 2 BW, you have ${state.blueBandwidth.toFixed(1)}`);
  if (patchTower(state, t.id, "blue", accept)) pushTerm(state, "ok", `ok: ${ip(t)} now only weak to ${WEAKNESS_LABEL[accept]}  -2 BW`);
}

function runCve(state: ArenaState, args: string[]): void {
  const t = target(state, args, SPEC_BY_NAME["cve-2026"], "any");
  if (!t) return;
  if (t.team === "red") {
    if (t.destroyed) return void fail(state, `${ip(t)} is already down`);
    return finish(state, "zeroday-strike", { x: t.x, y: t.y }, ip(t));
  }
  const lane = t.lane === "core" ? null : t.lane;
  const foes = state.units.filter((u) => u.team === "red" && u.y > RIVER_Y && (lane === null || laneOfX(u.x) === lane));
  if (foes.length === 0) return void fail(state, `no intruders on ${ip(t)}`, "Read the IDS lines before you fire.");
  const pt = { x: foes.reduce((s, u) => s + u.x, 0) / foes.length, y: foes.reduce((s, u) => s + u.y, 0) / foes.length };
  finish(state, "zeroday-strike", pt, `intruders on ${ip(t)}`);
}

function runIptables(state: ArenaState, args: string[], spec: CmdSpec): void {
  const lower = args.map((a) => a.toLowerCase());
  const ok = lower.includes("-a") && lower.includes("input") && lower.includes("-j") && lower.includes("drop");
  if (!ok) return void fail(state, `a rule needs a chain and a target. usage: ${spec.usage}`, "-A INPUT = incoming traffic, -s = source address, -j DROP = discard it.");
  const t = target(state, args, spec, "any");
  if (!t) return;
  finish(state, "firewall-turret", onOwnSide("firewall-turret", xOfTower(t)), t.team === "red" ? `DROP ${ip(t)}` : `guarding ${ip(t)}`);
}

export function runCommand(state: ArenaState, raw: string): void {
  const line = raw.trim();
  if (!line || state.condition === "automated" || state.status !== "playing") return;
  pushTerm(state, "cmd", `$ ${line}`);
  state.cmdsTyped += 1;
  const [head, ...args] = line.split(/\s+/);
  const name = head.toLowerCase();
  const helperOff = state.condition === "manual";

  if (name === "clear") { state.termLines = []; return; }
  if (name === "help") {
    for (const s of SPECS) {
      if (helperOff && (s.name === "man" || s.name === "ai")) continue;
      pushTerm(state, "info", `${s.usage.padEnd(44)} ${s.card ? `${CARDS[s.card].cost} BW` : ""}`);
    }
    return;
  }
  if (name === "man" || name === "ai") {
    if (helperOff) return void fail(state, `'${name}' is disabled in Manual mode`);
    if (name === "ai") {
      state.aiQueries += 1;
      const r = askAi(state, args.join(" "));
      for (const l of r.lines) pushTerm(state, "ai", `AI> ${l}`);
      if (r.command) {
        state.aiGhost = r.command;
        pushTerm(state, "ai", `AI> try: ${r.command}  (Tab)`);
      }
      return;
    }
    const spec = SPEC_BY_NAME[args[0]?.toLowerCase() ?? ""];
    if (!spec) return void fail(state, "no manual entry. try: man nmap");
    state.manLookups += 1;
    for (const l of manLines(spec)) pushTerm(state, "info", l);
    return;
  }
  if (name === "hosts" || (name === "arp" && args[0] === "-a")) { for (const l of hostsTable(state)) pushTerm(state, "info", l); return; }
  if (name === "status") { for (const l of statusLines(state)) pushTerm(state, "info", l); return; }
  if (name === "patch") return runPatch(state, args);
  if (name === "cve-2026") return runCve(state, args);

  const spec = SPEC_BY_NAME[name];
  if (!spec?.card) {
    const near = nearestCommand(name);
    return void fail(state, `command not found: ${name}${near ? `. Did you mean '${near}'?` : ""}`, "Type help for the list of commands.");
  }
  const lower = args.map((a) => a.toLowerCase());

  if (name === "nmap" && lower.includes("-sn")) {
    const up = state.towers.filter((t) => t.team === "red" && !t.destroyed);
    pushTerm(state, "ok", `ok: ${up.length} hosts up in ${RED_NET}`);
    for (const t of up) pushTerm(state, "info", `  ${ip(t).padEnd(13)} ${HOSTS[t.id].host}`);
    return;
  }
  if (name === "nmap" && !args.includes("-sV")) return void fail(state, "add -sV to detect service versions (or -sn to find hosts).", "Version detection is what reveals a weakness.");
  if (name === "sqlmap" && !lower.includes("-u")) return void fail(state, `sqlmap needs a target URL. usage: ${spec.usage}`);
  if (name === "sys-patch" && !lower.includes("--hotfix")) return void fail(state, `missing flag. usage: ${spec.usage}`);
  if (name === "iptables") return runIptables(state, args, spec);

  const card = spec.card;
  if (card === "soc-sentinel" || card === "hotfix-shield") {
    const t = target(state, args, spec, "blue");
    if (!t) return;
    const pt = card === "hotfix-shield" ? { x: xOfTower(t), y: t.y - 40 } : onOwnSide(card, xOfTower(t));
    return finish(state, card, pt, ip(t));
  }
  const t = target(state, args, spec, "red");
  if (!t) return;
  const lane = routeTo(state, t);
  if (!lane) return;
  finish(state, card, deployPoint(card, lane), t.lane === "core" ? `${ip(t)} via ${HOSTS[`red-${lane}`].ip}` : ip(t));
}
