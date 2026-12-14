import { type Ctx, INK, TAU, TEAM, ellipse, fillStroke, hexPath, hpBar } from "./draw-kit";
import type { Unit } from "./types";

export const FLYERS = new Set(["port-drones", "phish-swarm"]);

function drone(ctx: Ctx, u: Unit, r: number, t: number) {
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const rx = Math.cos(a) * r * 1.05;
    const ry = Math.sin(a) * r * 0.85;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(rx, ry);
    ctx.stroke();
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(t * 30 + i);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.55, r * 0.14, 0, 0, TAU);
    fillStroke(ctx, "#d9e3ee", 2);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, TAU);
  fillStroke(ctx, u.color);
  ctx.fillStyle = TEAM[u.team].main;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(r * 0.1, -r * 0.1, r * 0.12, 0, TAU);
  ctx.fill();
}

function phish(ctx: Ctx, u: Unit, r: number, t: number) {
  const flap = Math.sin(t * 22) * 0.5;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.scale(s, 1);
    ctx.rotate(flap * 0.6);
    ctx.beginPath();
    ctx.moveTo(r * 0.5, -r * 0.1);
    ctx.lineTo(r * 1.5, -r * 0.9);
    ctx.lineTo(r * 1.3, r * 0.4);
    ctx.closePath();
    fillStroke(ctx, TEAM[u.team].light, 2);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.rect(-r * 0.8, -r * 0.55, r * 1.6, r * 1.1);
  fillStroke(ctx, "#f6e7d0");
  ctx.beginPath();
  ctx.moveTo(-r * 0.8, -r * 0.55);
  ctx.lineTo(0, r * 0.05);
  ctx.lineTo(r * 0.8, -r * 0.55);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, r * 0.05, r * 0.22, 0, TAU);
  fillStroke(ctx, u.color, 2);
}

function sentinel(ctx: Ctx, u: Unit, r: number, t: number) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(r * 0.6, 0);
  ctx.lineTo(r * 1.3, Math.sin(t * 9) * 3 - r * 0.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-r * 0.75, -r * 0.9, r * 1.5, r * 1.8, r * 0.3);
  fillStroke(ctx, u.color);
  ctx.fillStyle = TEAM[u.team].main;
  ctx.fillRect(-r * 0.72, r * 0.15, r * 1.44, r * 0.32);
  ctx.fillStyle = INK;
  ctx.fillRect(-r * 0.5, -r * 0.55, r, r * 0.3);
  ctx.fillStyle = "#bfeee3";
  ctx.fillRect(-r * 0.4 + (Math.floor(t * 3) % 2) * r * 0.5, -r * 0.48, r * 0.3, r * 0.16);
  ctx.beginPath();
  ctx.arc(-r * 0.95, r * 0.2, r * 0.45, 0, TAU);
  fillStroke(ctx, TEAM[u.team].main);
}

function breaker(ctx: Ctx, u: Unit, r: number, t: number) {
  ctx.rotate(u.dir + Math.PI / 2);
  ctx.beginPath();
  ctx.moveTo(-r * 0.35, r);
  ctx.lineTo(0, r * 1.8 + Math.sin(t * 40) * 3);
  ctx.lineTo(r * 0.35, r);
  ctx.closePath();
  fillStroke(ctx, Math.floor(t * 14) % 2 ? "#f7d154" : "#e5533d", 2);
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.3);
  ctx.lineTo(r * 0.8, r * 0.2);
  ctx.lineTo(r * 0.55, r);
  ctx.lineTo(-r * 0.55, r);
  ctx.lineTo(-r * 0.8, r * 0.2);
  ctx.closePath();
  fillStroke(ctx, u.color);
  ctx.fillStyle = TEAM[u.team].main;
  ctx.fillRect(-r * 0.62, r * 0.3, r * 1.24, r * 0.3);
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.9);
  ctx.lineTo(r * 0.18, -r * 1.2);
  ctx.lineTo(-r * 0.18, -r * 1.2);
  ctx.closePath();
  fillStroke(ctx, "#f6e7d0", 2);
}

function turret(ctx: Ctx, u: Unit, r: number, t: number) {
  hexPath(ctx, r * 1.05);
  fillStroke(ctx, "#7b8696");
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, TAU);
  fillStroke(ctx, "#3d4452");
  ctx.save();
  ctx.rotate(u.dir);
  ctx.beginPath();
  ctx.rect(0, -3.5, r * 1.3, 7);
  fillStroke(ctx, "#d6dde6", 2);
  ctx.restore();
  ctx.fillStyle = Math.floor(t * 4) % 2 ? TEAM[u.team].main : TEAM[u.team].light;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.25, 0, TAU);
  ctx.fill();
  const frac = Math.min(1, u.lifeRemaining / 26);
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 0, r + 8, -Math.PI / 2, -Math.PI / 2 + TAU * frac);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#f2c230";
  ctx.stroke();
}

function titan(ctx: Ctx, u: Unit, r: number, t: number) {
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * r * 1.05, Math.sin(t * 5 + s) * 3, r * 0.38, 0, TAU);
    fillStroke(ctx, "#7c4fb8");
  }
  hexPath(ctx, r * 0.95, Math.PI / 6);
  fillStroke(ctx, u.color);
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * r * 0.4 - 4, -r * 0.85);
    ctx.lineTo(i * r * 0.4, -r * 1.25);
    ctx.lineTo(i * r * 0.4 + 4, -r * 0.85);
    ctx.closePath();
    fillStroke(ctx, "#c9a6f0", 2);
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * (0.34 + 0.04 * Math.sin(t * 4)), 0, TAU);
  fillStroke(ctx, "#f6e7ff");
  ctx.strokeStyle = TEAM[u.team].main;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, TAU);
  ctx.stroke();
}

export function drawUnitBody(ctx: Ctx, u: Unit) {
  const r = u.radius;
  switch (u.cardId) {
    case "port-drones": return drone(ctx, u, r, u.animT);
    case "phish-swarm": return phish(ctx, u, r, u.animT);
    case "soc-sentinel": return sentinel(ctx, u, r, u.animT);
    case "sqli-breaker": return breaker(ctx, u, r, u.animT);
    case "firewall-turret": return turret(ctx, u, r, u.animT);
    default: return titan(ctx, u, r, u.animT);
  }
}

export function drawUnit(ctx: Ctx, u: Unit, ghost = false) {
  const team = TEAM[u.team];
  const r = u.radius;
  const flyer = FLYERS.has(u.cardId);
  const bob = u.isBuilding ? 0 : Math.sin(u.animT * 11) * (flyer ? 2.4 : 1.4);
  const base = ghost ? 0.6 : 1;

  ctx.save();
  ctx.globalAlpha = base;
  ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
  ellipse(ctx, u.x + 3, u.y + r * 0.7, r * 0.95, r * 0.38);
  ctx.fill();
  ctx.fillStyle = team.main;
  ellipse(ctx, u.x, u.y + r * 0.5, r * 1.15, r * 0.5);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  ctx.translate(u.x, u.y + (flyer ? -9 : 0) + bob);
  drawUnitBody(ctx, u);
  if (u.flash > 0) {
    ctx.globalAlpha = Math.min(0.8, u.flash * 8);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, TAU);
    ctx.fill();
  }
  if (u.shieldHp > 0) {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#9be28f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();

  if (!ghost && (u.hp < u.maxHp || u.isBuilding)) {
    hpBar(ctx, u.x, u.y - r - (flyer ? 26 : 16), Math.max(28, r * 2.4), u.hp / u.maxHp, team.main);
  }
}
