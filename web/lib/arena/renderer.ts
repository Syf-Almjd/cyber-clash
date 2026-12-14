import { ARENA_H, ARENA_W, LEFT_BRIDGE_X, RIGHT_BRIDGE_X, RIVER_Y } from "./cards";
import { type Ctx, INK } from "./draw-kit";
import { drawAnnounce, drawEffects } from "./effects";
import { FLYERS, drawUnit } from "./sprites";
import { drawTower } from "./tower-sprite";
import type { ArenaState } from "./types";

const BRIDGES = [LEFT_BRIDGE_X, RIGHT_BRIDGE_X];
let terrain: HTMLCanvasElement | null = null;

function buildTerrain(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = ARENA_W;
  c.height = ARENA_H;
  const ctx = c.getContext("2d")!;
  for (let ty = 0; ty < Math.ceil(ARENA_H / 36); ty++) {
    for (let tx = 0; tx < Math.ceil(ARENA_W / 36); tx++) {
      const red = ty * 36 < RIVER_Y;
      const alt = (tx + ty) % 2 === 0;
      ctx.fillStyle = red ? (alt ? "#5b3a3c" : "#633f41") : alt ? "#2d4d60" : "#335669";
      ctx.fillRect(tx * 36, ty * 36, 36, 36);
    }
  }
  for (const bx of BRIDGES) {
    ctx.fillStyle = "rgba(243, 239, 230, 0.08)";
    ctx.fillRect(bx - 42, 110, 84, ARENA_H - 220);
    ctx.setLineDash([10, 12]);
    ctx.strokeStyle = "rgba(243, 239, 230, 0.3)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx, 120);
    ctx.lineTo(bx, ARENA_H - 120);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // lane names: these are the words players type
  ctx.font = "900 20px ui-monospace, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(243, 239, 230, 0.35)";
  for (const [bx, name] of [[LEFT_BRIDGE_X, "LEFT"], [RIGHT_BRIDGE_X, "RIGHT"]] as const) {
    ctx.fillText(name, bx, RIVER_Y - 48);
    ctx.fillText(name, bx, RIVER_Y + 70);
  }
  // props: crates and cable runs so the floor is not empty
  for (const [x, y, red] of [[22, 300, true], [498, 270, true], [22, 500, false], [498, 520, false], [270, 250, true], [270, 540, false]] as const) {
    ctx.fillStyle = red ? "#7a4a47" : "#3d6a82";
    ctx.fillRect(x - 12, y - 14, 24, 28);
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.strokeRect(x - 12, y - 14, 24, 28);
    ctx.fillStyle = INK;
    ctx.fillRect(x - 8, y - 6, 16, 4);
    ctx.fillRect(x - 8, y + 2, 16, 4);
  }
  ctx.fillStyle = "#1f6e9c";
  ctx.fillRect(0, RIVER_Y - 22, ARENA_W, 44);
  ctx.fillStyle = "#17536f";
  ctx.fillRect(0, RIVER_Y - 22, ARENA_W, 5);
  ctx.fillRect(0, RIVER_Y + 17, ARENA_W, 5);
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.strokeRect(2, 2, ARENA_W - 4, ARENA_H - 4);
  return c;
}

function drawRiverAndBridges(ctx: Ctx, time: number) {
  const span = ARENA_W + 60;
  ctx.fillStyle = "#8fd0ee";
  for (let i = 0; i < 18; i++) {
    const dir = i % 2 ? 1 : -1;
    const x = ((((i * 71 + time * 70 * dir) % span) + span) % span) - 30;
    ctx.fillRect(x, RIVER_Y - 13 + (i % 5) * 6, 18 + (i % 3) * 8, 3);
  }
  ctx.strokeStyle = "#a9dcf3";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= ARENA_W; x += 12) {
    const y = RIVER_Y + Math.sin(x * 0.05 + time * 3) * 4;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  for (const bx of BRIDGES) {
    ctx.fillStyle = "#c9a96e";
    ctx.fillRect(bx - 38, RIVER_Y - 25, 76, 50);
    ctx.strokeStyle = "#a98c52";
    ctx.lineWidth = 3;
    for (let k = -15; k <= 15; k += 10) {
      ctx.beginPath();
      ctx.moveTo(bx - 38, RIVER_Y + k);
      ctx.lineTo(bx + 38, RIVER_Y + k);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.strokeRect(bx - 38, RIVER_Y - 25, 76, 50);
    ctx.fillStyle = INK;
    for (const [px, py] of [[-38, -25], [38, -25], [-38, 25], [38, 25]]) ctx.fillRect(bx + px - 4, RIVER_Y + py - 4, 8, 8);
  }
}

export function renderArena(ctx: Ctx, state: ArenaState): void {
  if (!terrain) terrain = buildTerrain();
  const time = state.elapsedSec;
  ctx.save();
  if (state.shakeIntensity > 0.2) {
    ctx.translate((Math.random() - 0.5) * state.shakeIntensity, (Math.random() - 0.5) * state.shakeIntensity);
  }
  ctx.drawImage(terrain, 0, 0);
  drawRiverAndBridges(ctx, time);
  for (const t of [...state.towers].sort((a, b) => a.y - b.y)) drawTower(ctx, t, time);
  for (const u of state.units.filter((x) => !FLYERS.has(x.cardId)).sort((a, b) => a.y - b.y)) drawUnit(ctx, u);
  for (const u of state.units.filter((x) => FLYERS.has(x.cardId))) drawUnit(ctx, u);
  drawEffects(ctx, state);
  drawAnnounce(ctx, state);
  ctx.restore();
}
