import { HOSTS } from "./network";
import { WEAKNESS_COLOR, WEAKNESS_LABEL } from "./cards";
import { type Ctx, INK, TAU, TEAM, ellipse, fillStroke, hpBar } from "./draw-kit";
import type { Team, Tower } from "./types";

function rubble(ctx: Ctx, t: Tower, time: number) {
  const r = t.radius;
  ctx.fillStyle = "#2b2f3a";
  ellipse(ctx, t.x, t.y + r * 0.5, r * 1.2, r * 0.5);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.rect(t.x - r * 0.9 + i * r * 0.42, t.y + r * 0.1 - (i % 2) * 6, 10, 8);
    fillStroke(ctx, "#4a5060", 2);
  }
  for (let i = 0; i < 3; i++) {
    const p = (time * 0.5 + i / 3) % 1;
    ctx.fillStyle = `rgba(160, 168, 182, ${0.5 * (1 - p)})`;
    ctx.beginPath();
    ctx.arc(t.x + Math.sin(i * 2 + time) * 6, t.y - p * 38, 6 + p * 10, 0, TAU);
    ctx.fill();
  }
}

function badge(ctx: Ctx, t: Tower, cx: number, cy: number, viewer: Team) {
  const known = t.team === viewer || t.weaknessKnown;
  const w = 46;
  ctx.save();
  ctx.globalAlpha = t.patchCooldown > 0 ? 0.55 : 1;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - 9, w, 18, 4);
  fillStroke(ctx, known ? WEAKNESS_COLOR[t.weakness] : "#8b93a1", 2.5);
  ctx.fillStyle = INK;
  ctx.font = "900 11px ui-rounded, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(known ? WEAKNESS_LABEL[t.weakness] : "???", cx, cy + 1);
  ctx.restore();
  ctx.textBaseline = "alphabetic";
}

export function drawTower(ctx: Ctx, t: Tower, time: number, viewer: Team = "blue") {
  if (t.destroyed) {
    rubble(ctx, t, time);
    return ipTag(ctx, t, t.y + t.radius * 1.0 + 18, "");
  }
  const team = TEAM[t.team];
  const r = t.radius;
  const core = t.lane === "core";

  ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
  ellipse(ctx, t.x + 4, t.y + r * 0.85, r * 1.4, r * 0.6);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(t.x - r * 1.25, t.y + r * 0.1, r * 2.5, r * 0.75, 6);
  fillStroke(ctx, team.dark);

  const w = r * 1.7;
  const h = r * (core ? 2.5 : 2.0);
  const x0 = t.x - w / 2;
  const y0 = t.y + r * 0.2 - h;
  ctx.beginPath();
  ctx.roundRect(x0, y0, w, h, 5);
  fillStroke(ctx, team.main);
  const rows = core ? 6 : 4;
  const rowH = (h - 16) / rows;
  for (let i = 0; i < rows; i++) {
    const yy = y0 + 8 + i * rowH;
    ctx.fillStyle = INK;
    ctx.fillRect(x0 + 6, yy, w - 12, rowH - 4);
    ctx.fillStyle = Math.sin(time * 3 + i * 1.7 + t.x) > -0.3 ? "#f7d154" : "#5b4a1a";
    ctx.fillRect(x0 + 9, yy + 3, 6, rowH - 10);
    ctx.fillStyle = team.light;
    ctx.fillRect(x0 + 20, yy + 3, (w - 32) * (0.35 + 0.5 * Math.abs(Math.sin(time * 2 + i))), rowH - 10);
  }
  ctx.beginPath();
  ctx.roundRect(x0 - 4, y0 - r * 0.3, w + 8, r * 0.36, 4);
  fillStroke(ctx, team.dark);

  if (core) {
    ctx.beginPath();
    ctx.moveTo(t.x - 15, y0 - 8);
    ctx.lineTo(t.x - 15, y0 - 22);
    ctx.lineTo(t.x - 7, y0 - 14);
    ctx.lineTo(t.x, y0 - 25);
    ctx.lineTo(t.x + 7, y0 - 14);
    ctx.lineTo(t.x + 15, y0 - 22);
    ctx.lineTo(t.x + 15, y0 - 8);
    ctx.closePath();
    fillStroke(ctx, "#f2c230");
  } else {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(t.x, y0 - r * 0.3);
    ctx.lineTo(t.x, y0 - r * 1.0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(t.x, y0 - r * 1.0);
    ctx.lineTo(t.x + 16 + Math.sin(time * 5) * 2, y0 - r * 0.8);
    ctx.lineTo(t.x, y0 - r * 0.6);
    ctx.closePath();
    fillStroke(ctx, team.light, 2);
  }

  if (t.flash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.7, t.flash * 6)})`;
    ctx.beginPath();
    ctx.roundRect(x0, y0, w, h, 5);
    ctx.fill();
  }

  badge(ctx, t, t.x, y0 + h * 0.5, viewer);
  if (t.offline > 0) {
    ctx.fillStyle = "rgba(18, 20, 27, 0.6)";
    ctx.beginPath();
    ctx.roundRect(x0, y0, w, h, 5);
    ctx.fill();
    ctx.font = "900 11px ui-rounded, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.beginPath();
    ctx.roundRect(t.x - 30, y0 + h * 0.5 - 30, 60, 18, 4);
    fillStroke(ctx, "#6b7180", 2);
    ctx.fillStyle = "#fff";
    ctx.fillText("OFFLINE", t.x, y0 + h * 0.5 - 17);
  }
  if (t.patchCooldown > 0) {
    ctx.fillStyle = INK;
    ctx.fillRect(t.x - 23, y0 + h * 0.5 + 11, 46, 5);
    ctx.fillStyle = "#6fbf73";
    ctx.fillRect(t.x - 23, y0 + h * 0.5 + 11, 46 * (1 - t.patchCooldown / 6), 5);
  }

  if (t.exposed > 0 && Math.floor(time * 3) % 2 === 0) {
    ctx.font = "900 13px ui-rounded, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.beginPath();
    ctx.roundRect(t.x - 24, y0 - r * 0.3 - 40, 48, 20, 4);
    fillStroke(ctx, "#e5533d");
    ctx.fillStyle = "#fff";
    ctx.fillText("CVE!", t.x, y0 - r * 0.3 - 25);
  }

  hpBar(ctx, t.x, t.y + r * 1.0, r * 2.4, t.hp / t.maxHp, team.main);
  ipTag(ctx, t, t.y + r * 1.0 + 18, team.light);
}

// The host's address under it: what you type to target it.
function ipTag(ctx: Ctx, t: Tower, y: number, color: string) {
  const text = HOSTS[t.id].ip;
  ctx.font = "700 11px ui-monospace, 'SF Mono', Menlo, monospace";
  const w = ctx.measureText(text).width + 12;
  ctx.fillStyle = "rgba(18, 20, 27, 0.85)";
  ctx.beginPath();
  ctx.roundRect(t.x - w / 2, y - 8, w, 16, 8);
  ctx.fill();
  ctx.fillStyle = t.destroyed ? "#6b7180" : color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, t.x, y + 0.5);
  ctx.textBaseline = "alphabetic";
}
