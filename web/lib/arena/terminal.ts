import { askAi } from "./ai-helper";
import { CARDS, COOLDOWN, WEAKNESS_LABEL, WEAKNESS_ORDER } from "./cards";
import { LANE_WORDS, SPEC_BY_NAME, SPECS, deployPoint, laneOfX, manLines, nearestCommand, pushTerm } from "./commands";
import { cooldownLeft } from "./cooldowns";
import { patchTower } from "./patching";
import { deployCard } from "./simulation";
import type { ArenaState, Lane, Weakness } from "./types";

function fail(state: ArenaState, msg: string, hint?: string): void {
  state.cmdErrors += 1;
  pushTerm(state, "err", `error: ${msg}`);
  if (hint && state.condition === "coach") pushTerm(state, "ai", `AI> ${hint}`);
}

function statusLines(state: ArenaState): string[] {
  const rows = state.towers.map((t) => {
    const weak = t.team === "blue" || t.weaknessKnown ? WEAKNESS_LABEL[t.weakness] : "???";
    const flags = [t.destroyed ? "DOWN" : "", t.exposed > 0 ? `CVE ${Math.ceil(t.exposed)}s` : "", t.patchCooldown > 0 ? `patch cd ${Math.ceil(t.patchCooldown)}s` : ""].filter(Boolean).join(" ");
    return `${t.name.padEnd(14)} hp ${String(Math.ceil(t.hp)).padStart(4)}/${t.maxHp}  weak: ${weak.padEnd(5)} ${flags}`;
  });
  const ready = SPECS.filter((s) => s.card && cooldownLeft(state, "blue", s.card) === 0 && CARDS[s.card].cost <= state.blueBandwidth).map((s) => s.name);
  return [...rows, `BW ${state.blueBandwidth.toFixed(1)}/${state.maxBandwidth}   ready: ${ready.join(", ") || "none"}`];
}

function parseLane(tokens: string[]): Lane | null {
  for (const tk of tokens) {
    const l = LANE_WORDS[tk.toLowerCase()];
    if (l) return l;
  }
  return null;
}

function runPatch(state: ArenaState, args: string[]): void {
  const target = args.find((a) => ["left", "right", "core"].includes(a.toLowerCase()))?.toLowerCase();
  const ai = args.indexOf("--accept");
  const accept = (ai >= 0 ? args[ai + 1] : undefined)?.toLowerCase() as Weakness | undefined;
  if (!target) return fail(state, "which tower? usage: patch <left|right|core> --accept <sqli|phish|rootkit>");
  if (ai < 0 || !accept || !WEAKNESS_ORDER.includes(accept)) {
    return fail(state, "patch needs a risk decision: --accept <sqli|phish|rootkit>", "You can't remove every weakness. Pick the one Red isn't using. Try: man patch");
  }
  const t = state.towers.find((x) => x.id === `blue-${target}`)!;
  if (t.destroyed) return fail(state, `${t.name} is destroyed`);
  if (t.patchCooldown > 0) return fail(state, `${t.name} patch cooling down ${Math.ceil(t.patchCooldown)}s`);
  if (state.blueBandwidth < 2) return fail(state, `need 2 BW, you have ${state.blueBandwidth.toFixed(1)}`);
  if (patchTower(state, t.id, "blue", accept)) {
    pushTerm(state, "ok", `ok: ${t.name} now keeps only a ${WEAKNESS_LABEL[accept]} weakness (-2 BW)`);
  }
}

function runCve(state: ArenaState, args: string[]): void {
  const word = args[0]?.toLowerCase();
  const spec = SPEC_BY_NAME["cve-2026"];
  if (!word) return fail(state, `target missing. usage: ${spec.usage}`);
  let pt: { x: number; y: number } | null = null;
  if (word === "left" || word === "right" || word === "core") {
    const t = state.towers.find((x) => x.id === `red-${word}`)!;
    if (t.destroyed) return fail(state, `${t.name} is already destroyed`);
    pt = { x: t.x, y: t.y };
  } else if (word === "incoming-left" || word === "incoming-right") {
    const lane = word === "incoming-left" ? "left" : "right";
    const foes = state.units.filter((u) => u.team === "red" && laneOfX(u.x) === lane);
    if (foes.length === 0) return fail(state, `no hostile units in the ${lane} lane`, "Read the [IDS] lines and the board before you fire. Try: status");
    pt = { x: foes.reduce((s, u) => s + u.x, 0) / foes.length, y: foes.reduce((s, u) => s + u.y, 0) / foes.length };
  } else {
    return fail(state, `bad target '${word}'. usage: ${spec.usage}`);
  }
  finish(state, "zeroday-strike", pt, "exploit launched");
}

function finish(state: ArenaState, id: keyof typeof CARDS, pt: { x: number; y: number }, verb: string): void {
  const card = CARDS[id];
  const left = cooldownLeft(state, "blue", id);
  if (left > 0) return fail(state, `${SPECS.find((s) => s.card === id)!.name} cooling down ${left.toFixed(1)}s`);
  if (state.blueBandwidth < card.cost) return fail(state, `need ${card.cost} BW, you have ${state.blueBandwidth.toFixed(1)}`, "Bandwidth refills over time. Cheap scouts like nmap are a good use of a short wait.");
  if (deployCard(state, "blue", id, pt.x, pt.y)) pushTerm(state, "ok", `ok: ${card.name} ${verb} (-${card.cost} BW, cooldown ${COOLDOWN[id]}s)`);
  else fail(state, "command rejected");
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
      pushTerm(state, "info", `${s.usage.padEnd(48)} ${s.card ? `${CARDS[s.card].cost} BW` : ""}`);
    }
    return;
  }
  if (name === "man" || name === "ai") {
    if (helperOff) return fail(state, `'${name}' is disabled in Manual mode`);
    if (name === "ai") {
      state.aiQueries += 1;
      const r = askAi(state, args.join(" "));
      for (const l of r.lines) pushTerm(state, "ai", `AI> ${l}`);
      if (r.command) {
        state.aiGhost = r.command;
        pushTerm(state, "ai", `AI> suggested: ${r.command}   (press Tab on an empty line to load it)`);
      }
      return;
    }
    const spec = SPEC_BY_NAME[args[0]?.toLowerCase() ?? ""];
    if (!spec) return fail(state, `no manual entry. try: man nmap`);
    state.manLookups += 1;
    for (const l of manLines(spec)) pushTerm(state, "info", l);
    return;
  }
  if (name === "status") { for (const l of statusLines(state)) pushTerm(state, "info", l); return; }
  if (name === "patch") return runPatch(state, args);
  if (name === "cve-2026") return runCve(state, args);

  const spec = SPEC_BY_NAME[name];
  if (!spec?.card) {
    const near = nearestCommand(name);
    return fail(state, `command not found: ${name}${near ? `. Did you mean '${near}'?` : ""}`, "Type help for the list of commands.");
  }
  const lower = args.map((a) => a.toLowerCase());
  if (name === "nmap" && !args.includes("-sV")) return fail(state, "nmap without -sV only lists ports. Add -sV to detect service versions.", "Version detection is what reveals a weakness. Try: man nmap");
  if (name === "sys-patch" && !lower.includes("--hotfix")) return fail(state, `missing flag. usage: ${spec.usage}`);
  if (name === "iptables") {
    const ok = lower.includes("-a") && lower.includes("input") && lower.includes("-j") && lower.includes("drop");
    if (!ok) return fail(state, `a rule needs a chain and a target. usage: ${spec.usage}`, "-A appends to a chain (INPUT = incoming traffic), -j picks the action (DROP = discard). Try: man iptables");
  }
  const lane = parseLane(args);
  if (!lane) return fail(state, `which lane? usage: ${spec.usage}`);
  finish(state, spec.card, deployPoint(spec.card, lane), `deployed on ${lane} lane`);
}

