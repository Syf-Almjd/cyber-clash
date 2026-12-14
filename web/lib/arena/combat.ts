import { ARENA_H, ARENA_W, CARDS, LEFT_BRIDGE_X, RIGHT_BRIDGE_X, RIVER_Y, WEAKNESS_LABEL } from "./cards";
import { pushTerm } from "./commands";
import { ipOf, scanReport } from "./network";
import type { ArenaState, Tower, Unit, Weakness } from "./types";

export function spawnBurst(state: ArenaState, x: number, y: number, color: string, count: number): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 35 + Math.random() * 110;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      ttl: 0.45 + Math.random() * 0.3,
      maxTtl: 0.75,
      size: 2.5 + Math.random() * 3.5,
    });
  }
}

function revealTower(state: ArenaState, tower: Tower): void {
  if (tower.weaknessKnown) return;
  tower.weaknessKnown = true;
  const by = tower.team === "red" ? "blue" : "red";
  if (by === "blue") state.scans += 1;
  const [head, row] = scanReport(tower);
  pushTerm(state, "scan", head, by);
  pushTerm(state, "scan", row, by);
  state.floatingTexts.push({ x: tower.x, y: tower.y - tower.radius * 3, text: `SCANNED: ${WEAKNESS_LABEL[tower.weakness]}`, color: "#9cc7ef", ttl: 1.4 });
  state.spellEffects.push({ id: `scan-${state.nextEntityId++}`, team: "blue", x: tower.x, y: tower.y, radius: 74, color: "#4fb3d9", ttl: 0.65, maxTtl: 0.65, label: "", kind: "ring" });
  state.pendingSfx.push("scan");
}

function scanNearbyTowers(state: ArenaState, u: Unit): void {
  for (const t of state.towers) {
    if (t.team !== u.team && !t.destroyed && !t.weaknessKnown && Math.hypot(t.x - u.x, t.y - u.y) < 150) revealTower(state, t);
  }
}

function coachWeakTower(state: ArenaState, tower: Tower): void {
  if (state.condition !== "coach" || state.coachCooldown > 0 || state.coachAlert) return;
  state.coachCooldown = 14;
  state.mistakes += 1;
  state.coachInterventions += 1;
  state.coachAlert = {
    id: `coach-weak-${state.nextEntityId++}`,
    title: "THE BOSS: Your tower is weak!",
    message: `${tower.name} is weak to ${WEAKNESS_LABEL[tower.weakness]} and Red just hit it for bonus damage.`,
    counterCommand: `patch ${ipOf(tower.id)} --accept <type>`,
    ttl: 6.5,
  };
}

export function damageTower(state: ArenaState, tower: Tower, rawAmount: number, attackType?: Weakness): void {
  if (tower.destroyed) return;
  const matched = attackType !== undefined && attackType === tower.weakness;
  const amount = rawAmount * (matched ? 1.75 : 1) * (tower.exposed > 0 ? 1.5 : 1);
  tower.hp = Math.max(0, tower.hp - amount);
  tower.flash = 0.12;
  state.floatingTexts.push({
    x: tower.x, y: tower.y - tower.radius * 2, text: matched ? `WEAK! -${Math.round(amount)}` : `-${Math.round(amount)}`,
    color: matched ? "#f2c230" : "#ffd0c8", ttl: matched ? 1 : 0.7,
  });
  if (matched) {
    revealTower(state, tower);
    if (tower.team === "blue") coachWeakTower(state, tower);
  }
  if (tower.hp > 0) return;

  tower.destroyed = true;
  state.shakeIntensity = 14;
  state.pendingSfx.push("towerDown");
  spawnBurst(state, tower.x, tower.y, tower.team === "blue" ? "#4a90d9" : "#e5533d", 30);
  state.announce = {
    text: `${tower.name.toUpperCase()} DESTROYED!`,
    color: tower.team === "red" ? "#9cc7ef" : "#f4a595",
    ttl: 1.7,
    maxTtl: 1.7,
  };

  if (tower.lane === "core") {
    state.winner = tower.team === "red" ? "blue" : "red";
    if (tower.team === "red") state.blueCrowns = 3;
    else state.redCrowns = 3;
    state.pendingSfx.push(tower.team === "red" ? "victory" : "defeat");
    state.status = "ended";
  } else if (tower.team === "red") {
    state.blueCrowns = Math.min(3, state.blueCrowns + 1);
  } else {
    state.redCrowns = Math.min(3, state.redCrowns + 1);
    if (state.condition === "coach") {
      state.coachInterventions += 1;
      state.coachAlert = {
        id: `coach-tower-${state.nextEntityId++}`,
        title: "THE BOSS: Server Tower Breached!",
        message: `${tower.name} fell! Drop Firewall Turret or SOC Sentinel earlier to block lane pushes.`,
        counterCommand: `iptables -A DROP --lane=${tower.lane}`,
        ttl: 7,
      };
    }
  }
}

export function damageUnit(state: ArenaState, unit: Unit, amount: number): void {
  if (unit.hp <= 0) return;
  let rem = amount;
  if (unit.shieldHp > 0) {
    const absorbed = Math.min(unit.shieldHp, rem);
    unit.shieldHp -= absorbed;
    rem -= absorbed;
  }
  unit.hp -= rem;
  unit.flash = 0.1;
  if (unit.hp <= 0) {
    spawnBurst(state, unit.x, unit.y, unit.color, 12);
    if (unit.radius > 18) state.shakeIntensity = Math.max(state.shakeIntensity, 7);
    if (unit.team === "red") state.threatsCountered += 1;
  }
}

function moveToward(u: Unit, tx: number, ty: number, dt: number): void {
  const crossing = (u.y > RIVER_Y + 12 && ty < RIVER_Y - 12) || (u.y < RIVER_Y - 12 && ty > RIVER_Y + 12);
  let gx = tx;
  let gy = ty;
  if (crossing) {
    gx = Math.abs(u.x - LEFT_BRIDGE_X) <= Math.abs(u.x - RIGHT_BRIDGE_X) ? LEFT_BRIDGE_X : RIGHT_BRIDGE_X;
    gy = RIVER_Y;
  }
  const dx = gx - u.x;
  const dy = gy - u.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 1) {
    const step = Math.min(dist, u.speed * dt);
    u.x += (dx / dist) * step;
    u.y += (dy / dist) * step;
  }
}

function separate(state: ArenaState, dt: number): void {
  const us = state.units;
  const k = Math.min(1, dt * 12);
  for (let i = 0; i < us.length; i++) {
    const a = us[i];
    if (a.isBuilding) continue;
    for (let j = i + 1; j < us.length; j++) {
      const b = us[j];
      const minD = a.radius + b.radius;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.01;
      if (d >= minD) continue;
      const push = (minD - d) * 0.5 * k;
      const nx = dx / d;
      const ny = dy / d;
      const share = b.isBuilding ? 2 : 1;
      a.x -= nx * push * share;
      a.y -= ny * push * share;
      if (!b.isBuilding) {
        b.x += nx * push;
        b.y += ny * push;
      }
    }
    a.x = Math.max(20, Math.min(ARENA_W - 20, a.x));
    a.y = Math.max(20, Math.min(ARENA_H - 20, a.y));
    const onBridge = Math.abs(a.x - LEFT_BRIDGE_X) < 40 || Math.abs(a.x - RIGHT_BRIDGE_X) < 40;
    if (!onBridge && Math.abs(a.y - RIVER_Y) < 13) a.y = a.y < RIVER_Y ? RIVER_Y - 13 : RIVER_Y + 13;
  }
}

export function stepCombat(state: ArenaState, dt: number): void {
  for (const u of state.units) {
    if (u.hp <= 0) continue;
    u.animT += dt;
    u.flash = Math.max(0, u.flash - dt);
    if (u.cardId === "port-drones") scanNearbyTowers(state, u);
    if (u.isBuilding) {
      u.lifeRemaining -= dt;
      if (u.lifeRemaining <= 0) {
        u.hp = 0;
        continue;
      }
    }
    u.attackCooldown = Math.max(0, u.attackCooldown - dt);

    let bestUnit: Unit | null = null;
    let bestUnitDist = 170;
    if (!u.targetsTowersOnly) {
      for (const other of state.units) {
        if (other.team === u.team || other.hp <= 0) continue;
        const d = Math.hypot(other.x - u.x, other.y - u.y) - other.radius;
        if (d < bestUnitDist) {
          bestUnitDist = d;
          bestUnit = other;
        }
      }
    }

    let bestTower: Tower | null = null;
    let bestTowerDist = Infinity;
    for (const t of state.towers) {
      if (t.team === u.team || t.destroyed) continue;
      const d = Math.hypot(t.x - u.x, t.y - u.y) - t.radius;
      if (d < bestTowerDist) {
        bestTowerDist = d;
        bestTower = t;
      }
    }

    const useUnit = bestUnit !== null && bestUnitDist <= bestTowerDist + 40;
    const tx = useUnit ? bestUnit!.x : (bestTower?.x ?? u.x);
    const ty = useUnit ? bestUnit!.y : (bestTower?.y ?? u.y);
    const dist = useUnit ? bestUnitDist : bestTowerDist;
    if (bestUnit || bestTower) u.dir = Math.atan2(ty - u.y, tx - u.x);

    if (dist <= u.range) {
      if (u.attackCooldown <= 0) {
        u.attackCooldown = 0.75;
        const dmg = u.dps * 0.75;
        state.projectiles.push({ id: `p-${state.nextEntityId++}`, team: u.team, x: u.x, y: u.y, targetX: tx, targetY: ty, speed: 440, damage: dmg, color: u.color, radius: 4 });
        if (useUnit && bestUnit) damageUnit(state, bestUnit, dmg);
        else if (bestTower) damageTower(state, bestTower, dmg, CARDS[u.cardId].attackType);
      }
    } else if (!u.isBuilding && (bestUnit || bestTower)) {
      moveToward(u, tx, ty, dt);
    }
  }

  separate(state, dt);

  for (const t of state.towers) {
    if (t.destroyed || t.offline > 0) continue;
    t.attackCooldown = Math.max(0, t.attackCooldown - dt);
    if (t.attackCooldown > 0) continue;
    let target: Unit | null = null;
    let bestD = t.range;
    for (const u of state.units) {
      if (u.team === t.team || u.hp <= 0) continue;
      const d = Math.hypot(u.x - t.x, u.y - t.y);
      if (d < bestD) {
        bestD = d;
        target = u;
      }
    }
    if (target) {
      t.attackCooldown = 0.7;
      const dmg = t.dps * 0.7;
      state.projectiles.push({ id: `tp-${state.nextEntityId++}`, team: t.team, x: t.x, y: t.y - t.radius, targetX: target.x, targetY: target.y, speed: 520, damage: dmg, color: t.team === "blue" ? "#9cc7ef" : "#f4a595", radius: 4.5 });
      damageUnit(state, target, dmg);
    }
  }
}

export function stepEffects(state: ArenaState, dt: number): void {
  state.units = state.units.filter((u) => u.hp > 0);
  state.projectiles = state.projectiles.filter((p) => {
    const dx = p.targetX - p.x;
    const dy = p.targetY - p.y;
    const d = Math.hypot(dx, dy);
    if (d <= p.speed * dt + 6) return false;
    p.x += (dx / d) * p.speed * dt;
    p.y += (dy / d) * p.speed * dt;
    return true;
  });
  state.spellEffects = state.spellEffects.filter((s) => ((s.ttl -= dt), s.ttl > 0));
  state.particles = state.particles.filter((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.ttl -= dt;
    return p.ttl > 0;
  });
  state.floatingTexts = state.floatingTexts.filter((f) => ((f.y -= 28 * dt), (f.ttl -= dt), f.ttl > 0));
  for (const t of state.towers) {
    t.flash = Math.max(0, t.flash - dt);
    t.patchCooldown = Math.max(0, t.patchCooldown - dt);
    t.exposed = Math.max(0, t.exposed - dt);
  }
  state.coachCooldown = Math.max(0, state.coachCooldown - dt);
  state.shakeIntensity = Math.max(0, state.shakeIntensity - 26 * dt);
  if (state.coachAlert) {
    state.coachAlert.ttl -= dt;
    if (state.coachAlert.ttl <= 0) state.coachAlert = null;
  }
  if (state.announce) {
    state.announce.ttl -= dt;
    if (state.announce.ttl <= 0) state.announce = null;
  }
}

