import { ARENA_H, ARENA_W } from "./cards";
import { type Ctx, INK, TAU, fillStroke, outlinedText, starburst } from "./draw-kit";
import type { ArenaState } from "./types";

function drawSpell(ctx: Ctx, s: ArenaState["spellEffects"][number]) {
  const p = 1 - s.ttl / s.maxTtl;
  ctx.save();
  if (s.kind === "ring") {
    ctx.globalAlpha = 1 - p;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 5;
    const rr = s.radius * (0.3 + 0.7 * p);
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 4, rr, rr * 0.55, 0, 0, TAU);
    ctx.stroke();
  } else if (s.kind === "meteor") {
    if (p < 0.3) {
      const k = p / 0.3;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(s.x - 12, s.y);
      ctx.lineTo(s.x + 12, s.y);
      ctx.moveTo(s.x, s.y - 12);
      ctx.lineTo(s.x, s.y + 12);
      ctx.stroke();
      const hx = s.x + 60 * (1 - k);
      const hy = s.y - 420 * (1 - k);
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.moveTo(hx - 9, hy);
      ctx.lineTo(hx + 9, hy);
      ctx.lineTo(hx + 50, hy - 240);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.translate(hx, hy);
      ctx.rotate(p * 18);
      ctx.beginPath();
      ctx.rect(-12, -12, 24, 24);
      fillStroke(ctx, s.color);
    } else {
      const q = (p - 0.3) / 0.7;
      ctx.globalAlpha = 0.55 * (1 - q);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * (0.4 + 0.6 * q), 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1 - q;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * (0.4 + 0.6 * q), 0, TAU);
      ctx.stroke();
      if (q < 0.6) {
        ctx.globalAlpha = 1;
        ctx.translate(s.x, s.y);
        ctx.rotate(q * 2);
        starburst(ctx, s.radius * 0.7 * (1 - q * 0.6));
        fillStroke(ctx, "#f7d154");
      }
    }
  } else {
    ctx.globalAlpha = 1 - p;
    ctx.fillStyle = "rgba(111, 191, 115, 0.22)";
    ctx.strokeStyle = "#6fbf73";
    ctx.lineWidth = 4;
    const rr = s.radius * (0.5 + 0.5 * p);
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, rr, rr * 0.7, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.font = "900 22px ui-rounded, system-ui, sans-serif";
    ctx.textAlign = "center";
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6 + p;
      outlinedText(ctx, "+", s.x + Math.cos(a) * s.radius * 0.7, s.y + Math.sin(a) * s.radius * 0.45 - p * 46, "#9be28f", 4);
    }
  }
  ctx.restore();
}

export function drawEffects(ctx: Ctx, state: ArenaState): void {
  for (const s of state.spellEffects) drawSpell(ctx, s);

  for (const p of state.projectiles) {
    const dx = p.targetX - p.x;
    const dy = p.targetY - p.y;
    const d = Math.hypot(dx, dy) || 1;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.radius;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p.x - (dx / d) * 14, p.y - (dy / d) * 14);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.9, 0, TAU);
    fillStroke(ctx, "#f6e7d0", 2);
  }

  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.ttl / pt.maxTtl);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  ctx.font = "900 16px ui-rounded, system-ui, sans-serif";
  ctx.textAlign = "center";
  for (const f of state.floatingTexts) {
    ctx.globalAlpha = Math.min(1, f.ttl * 2.5);
    outlinedText(ctx, f.text, f.x, f.y, f.color, 4);
  }
  ctx.globalAlpha = 1;
}

export function drawAnnounce(ctx: Ctx, state: ArenaState): void {
  const a = state.announce;
  if (!a) return;
  const p = a.ttl / a.maxTtl;
  const pop = 1 + 0.25 * Math.max(0, (p - 0.85) / 0.15);
  ctx.save();
  ctx.globalAlpha = Math.min(1, p * 4);
  ctx.translate(ARENA_W / 2, ARENA_H / 2 - 30);
  ctx.font = "900 34px ui-rounded, system-ui, sans-serif";
  ctx.textAlign = "center";
  const fit = Math.min(1, (ARENA_W - 60) / Math.max(1, ctx.measureText(a.text).width));
  ctx.scale(pop * fit, pop * fit);
  const half = ctx.measureText(a.text).width / 2 + 20;
  ctx.beginPath();
  ctx.rect(-half, -34, half * 2, 52);
  fillStroke(ctx, a.color, 4);
  outlinedText(ctx, a.text, 0, 3, "#f3efe6", 5);
  ctx.restore();
}
