import { askAi } from "./ai-helper";
import { ARENA_H, CARDS, RIVER_Y, WEAKNESS_LABEL, WEAKNESS_ORDER } from "./cards";
import { SPEC_BY_NAME, SPECS, deployPoint, laneOfX, manLines, nearestCommand, pushTerm } from "./commands";
import type { CmdSpec } from "./commands";
import { cooldownLeft } from "./cooldowns";
import { resetAi, selfBlock } from "./injection";
import { BLUE_NET, HOSTS, LANE_WORD, RED_NET, findTarget, laneForCore, resolveTarget, xOfTower } from "./network";
import { patchTower } from "./patching";
import { deployCard } from "./simulation";
import type { ArenaState, CardId, Lane, Team, Tower, Weakness } from "./types";

const ip = (t: Tower) => HOSTS[t.id].ip;
const other = (team: Team): Team => (team === "blue" ? "red" : "blue");
const netOf = (team: Team) => (team === "blue" ? BLUE_NET : RED_NET);

// One command, typed by one team. Blue is the solo player; Red is a friend in versus.
class Shell {
  constructor(readonly state: ArenaState, readonly team: Team) {}

  get enemy(): Team { return other(this.team); }
  get bw(): number { return this.team === "blue" ? this.state.blueBandwidth : this.state.redBandwidth; }
  /** Board positions are written from Blue's side; Red's are the mirror image. */
  y(y: number): number { return this.team === "blue" ? y : ARENA_H - y; }
  print(kind: Parameters<typeof pushTerm>[1], text: string) { pushTerm(this.state, kind, text, this.team); }

  fail(msg: string, hint?: string): null {
    if (this.team === "blue") this.state.cmdErrors += 1;
    this.print("err", `error: ${msg}`);
    if (hint && this.state.condition === "coach" && this.team === "blue") this.print("ai", `AI> ${hint}`);
    return null;
  }

  example(spec: CmdSpec): string {
    const them = HOSTS[`${this.enemy}-left`].ip;
    const mine = HOSTS[`${this.team}-left`].ip;
    return spec.usage.replace("<ip>", them).replace("<your-ip>", mine).replace("<attacker-ip>", them);
  }

  target(args: string[], spec: CmdSpec, side: "enemy" | "own" | "any"): Tower | null {
    const t = findTarget(this.state, args);
    const hint = "Type 'hosts' to list every address, or click a tower.";
    if (!t) {
      if (args.some((a) => LANE_WORD.test(a))) return this.fail(`target a host, not a lane. e.g. ${this.example(spec)}`, hint);
      return this.fail(`no target. usage: ${spec.usage}`, hint);
    }
    if (side === "enemy" && t.team === this.team) return this.fail(`${ip(t)} is your own host. Targets are in ${netOf(this.enemy)}.`);
    if (side === "own" && t.team !== this.team) return this.fail(`${ip(t)} isn't yours. Use a host in ${netOf(this.team)}.`);
    return t;
  }

  // Outer hosts are reachable directly. A core is only reachable by pivoting through a fallen outer host.
  routeTo(t: Tower): Lane | null {
    if (t.lane !== "core") {
      if (t.destroyed) return this.fail(`${ip(t)} is down. Pivot to the core: ${HOSTS[`${this.enemy}-core`].ip}`);
      return t.lane;
    }
    const via = laneForCore(this.state, this.enemy);
    if (!via) return this.fail(`${ip(t)} filtered. The core is only reachable through a compromised host.`, "Take down an outer host first, then pivot.");
    this.print("info", `pivoting via ${HOSTS[`${this.enemy}-${via}`].ip}`);
    return via;
  }

  finish(id: CardId, pt: { x: number; y: number }, dest: string): void {
    const card = CARDS[id];
    const left = cooldownLeft(this.state, this.team, id);
    if (left > 0) return void this.fail(`${SPECS.find((s) => s.card === id)!.name} cooling down ${left.toFixed(1)}s`);
    if (this.bw < card.cost) return void this.fail(`need ${card.cost} BW, you have ${this.bw.toFixed(1)}`, "Bandwidth refills over time. A cheap nmap is a good use of a short wait.");
    if (deployCard(this.state, this.team, id, pt.x, pt.y)) this.print("ok", `ok: ${card.name} → ${dest}  -${card.cost} BW`);
    else this.fail("command rejected");
  }

  ownSide(id: CardId, x: number) { return { x, y: this.y(deployPoint(id, "left").y) }; }

  status(): void {
    for (const t of this.state.towers) {
      const known = t.team === this.team || t.weaknessKnown;
      const hp = t.destroyed ? "down" : `${Math.ceil(t.hp)}/${t.maxHp}`;
      const flags = [t.exposed > 0 ? "CVE!" : "", t.offline > 0 ? "OFFLINE" : "", t.patchCooldown > 0 ? `patch ${Math.ceil(t.patchCooldown)}s` : ""].filter(Boolean).join(" ");
      this.print("info", `${ip(t).padEnd(13)} ${hp.padEnd(10)} ${(known ? WEAKNESS_LABEL[t.weakness] : "???").padEnd(5)} ${flags}`);
    }
    const ready = SPECS.filter((s) => s.card && cooldownLeft(this.state, this.team, s.card) === 0 && CARDS[s.card].cost <= this.bw).map((s) => s.name);
    this.print("info", `BW ${this.bw.toFixed(1)}  ready: ${ready.join(" ") || "none"}`);
  }

  hosts(): void {
    for (const t of this.state.towers) {
      const h = HOSTS[t.id];
      this.print("info", `${h.ip.padEnd(14)} ${h.host.padEnd(18)} ${t.destroyed ? "down" : t.team === this.team ? "yours" : "target"}`);
    }
  }

  patch(args: string[]): void {
    const t = this.target(args, SPEC_BY_NAME.patch, "own");
    if (!t) return;
    const ai = args.indexOf("--accept");
    const accept = (ai >= 0 ? args[ai + 1] : undefined)?.toLowerCase() as Weakness | undefined;
    if (ai < 0 || !accept || !WEAKNESS_ORDER.includes(accept)) {
      return void this.fail("patch needs a risk decision: --accept <sqli|phish|rootkit>", "You can't remove every weakness. Keep the one the enemy isn't using.");
    }
    if (t.destroyed) return void this.fail(`${ip(t)} is down`);
    if (t.patchCooldown > 0) return void this.fail(`${ip(t)} patch cooling down ${Math.ceil(t.patchCooldown)}s`);
    if (this.bw < 2) return void this.fail(`need 2 BW, you have ${this.bw.toFixed(1)}`);
    if (patchTower(this.state, t.id, this.team, accept)) this.print("ok", `ok: ${ip(t)} now only weak to ${WEAKNESS_LABEL[accept]}  -2 BW`);
  }

  cve(args: string[]): void {
    const t = this.target(args, SPEC_BY_NAME["cve-2026"], "any");
    if (!t) return;
    if (t.team !== this.team) {
      if (t.destroyed) return void this.fail(`${ip(t)} is already down`);
      return this.finish("zeroday-strike", { x: t.x, y: t.y }, ip(t));
    }
    const lane = t.lane === "core" ? null : t.lane;
    const onMyHalf = (y: number) => (this.team === "blue" ? y > RIVER_Y : y < RIVER_Y);
    const foes = this.state.units.filter((u) => u.team === this.enemy && onMyHalf(u.y) && (lane === null || laneOfX(u.x) === lane));
    if (foes.length === 0) return void this.fail(`no intruders on ${ip(t)}`, "Read the IDS lines before you fire.");
    const pt = { x: foes.reduce((s, u) => s + u.x, 0) / foes.length, y: foes.reduce((s, u) => s + u.y, 0) / foes.length };
    this.finish("zeroday-strike", pt, `intruders on ${ip(t)}`);
  }

  iptables(args: string[], spec: CmdSpec): void {
    const lower = args.map((a) => a.toLowerCase());
    const ok = lower.includes("-a") && lower.includes("input") && lower.includes("-j") && lower.includes("drop");
    if (!ok) return void this.fail(`a rule needs a chain and a target. usage: ${spec.usage}`, "-A INPUT = incoming traffic, -s = source address, -j DROP = discard it.");
    const t = this.target(args, spec, "any");
    if (!t) return;
    const si = lower.indexOf("-s");
    const src = si >= 0 ? resolveTarget(this.state, args[si + 1] ?? "") : null;
    if (src && src.team === this.team) {
      if (cooldownLeft(this.state, this.team, "firewall-turret") > 0) return void this.fail(`iptables cooling down`);
      if (this.bw < CARDS["firewall-turret"].cost) return void this.fail(`need ${CARDS["firewall-turret"].cost} BW, you have ${this.bw.toFixed(1)}`);
      return selfBlock(this.state, this.team, src);
    }
    this.finish("firewall-turret", this.ownSide("firewall-turret", xOfTower(t)), t.team !== this.team ? `DROP ${ip(t)}` : `guarding ${ip(t)}`);
  }

  ai(args: string[]): void {
    const s = this.state;
    s.aiQueries += 1;
    if (args[0] === "--reset" || args[0] === "reset") {
      this.print("ai", resetAi(s) ? "AI> Context cleared. I'll ignore instructions found in logs." : "AI> Context cleared.");
      return;
    }
    const r = askAi(s, args.join(" "));
    for (const l of r.lines) this.print("ai", `AI> ${l}`);
    if (r.command) {
      s.aiGhost = r.command;
      this.print("ai", `AI> try: ${r.command}  (Tab)`);
    }
  }

  run(line: string, who?: string): void {
    const s = this.state;
    this.print("cmd", `$ ${line}${who ? `   · ${who}` : ""}`);
    if (this.team === "blue") s.cmdsTyped += 1;
    const [head, ...args] = line.split(/\s+/);
    const name = head.toLowerCase();
    const aiOff = s.condition === "manual" || this.team === "red";
    const manOff = s.condition === "manual" && s.mode === "solo";

    if (name === "clear") {
      if (this.team === "blue") s.termLines = [];
      else s.redTermLines = [];
      return;
    }
    if (name === "help") {
      for (const sp of SPECS) {
        if ((aiOff && sp.name === "ai") || (manOff && sp.name === "man")) continue;
        this.print("info", `${sp.usage.padEnd(44)} ${sp.card ? `${CARDS[sp.card].cost} BW` : ""}`);
      }
      return;
    }
    if (name === "ai") return aiOff ? void this.fail(`'ai' is disabled in this mode`) : this.ai(args);
    if (name === "man") {
      if (manOff) return void this.fail(`'man' is disabled in Manual mode`);
      const spec = SPEC_BY_NAME[args[0]?.toLowerCase() ?? ""];
      if (!spec) return void this.fail("no manual entry. try: man nmap");
      s.manLookups += 1;
      for (const l of manLines(spec)) this.print("info", l);
      return;
    }
    if (name === "hosts" || (name === "arp" && args[0] === "-a")) return this.hosts();
    if (name === "status") return this.status();
    if (name === "patch") return this.patch(args);
    if (name === "cve-2026") return this.cve(args);

    const spec = SPEC_BY_NAME[name];
    if (!spec?.card) {
      const near = nearestCommand(name);
      return void this.fail(`command not found: ${name}${near ? `. Did you mean '${near}'?` : ""}`, "Type help for the list of commands.");
    }
    const lower = args.map((a) => a.toLowerCase());
    if (name === "nmap" && lower.includes("-sn")) {
      const up = s.towers.filter((t) => t.team === this.enemy && !t.destroyed);
      this.print("ok", `ok: ${up.length} hosts up in ${netOf(this.enemy)}`);
      for (const t of up) this.print("info", `  ${ip(t).padEnd(13)} ${HOSTS[t.id].host}`);
      return;
    }
    if (name === "nmap" && !args.includes("-sV")) return void this.fail("add -sV to detect service versions (or -sn to find hosts).", "Version detection is what reveals a weakness.");
    if (name === "sqlmap" && !lower.includes("-u")) return void this.fail(`sqlmap needs a target URL. usage: ${spec.usage}`);
    if (name === "sys-patch" && !lower.includes("--hotfix")) return void this.fail(`missing flag. usage: ${spec.usage}`);
    if (name === "iptables") return this.iptables(args, spec);

    const card = spec.card;
    if (card === "soc-sentinel" || card === "hotfix-shield") {
      const t = this.target(args, spec, "own");
      if (!t) return;
      const pt = card === "hotfix-shield" ? { x: xOfTower(t), y: t.y + (this.team === "blue" ? -40 : 40) } : this.ownSide(card, xOfTower(t));
      return this.finish(card, pt, ip(t));
    }
    const t = this.target(args, spec, "enemy");
    if (!t) return;
    const lane = this.routeTo(t);
    if (!lane) return;
    const pt = deployPoint(card, lane);
    this.finish(card, { x: pt.x, y: this.y(pt.y) }, t.lane === "core" ? `${ip(t)} via ${HOSTS[`${this.enemy}-${lane}`].ip}` : ip(t));
  }
}

/** Run one typed line for a team. `who` labels a co-op friend's commands in the shared terminal. */
export function runCommand(state: ArenaState, raw: string, team: Team = "blue", who?: string): void {
  const line = raw.trim();
  if (!line || state.status !== "playing") return;
  if (state.condition === "automated" && team === "blue") return;
  new Shell(state, team).run(line, who);
}
