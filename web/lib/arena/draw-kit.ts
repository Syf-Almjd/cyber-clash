export type Ctx = CanvasRenderingContext2D;

export const INK = "#15171f";
export const TAU = Math.PI * 2;
export const TEAM = {
  blue: { main: "#4a90d9", dark: "#2c5d8f", light: "#9cc7ef" },
  red: { main: "#e5533d", dark: "#9a2f22", light: "#f4a595" },
};

export function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
}

export function fillStroke(ctx: Ctx, fill: string, width = 3) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = width;
  ctx.strokeStyle = INK;
  ctx.lineJoin = "round";
  ctx.stroke();
}

export function hexPath(ctx: Ctx, r: number, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + rot;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
}

export function starburst(ctx: Ctx, r: number, points = 10) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (Math.PI * i) / points;
    const rr = i % 2 ? r * 0.55 : r;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
}

export function hpBar(ctx: Ctx, x: number, y: number, w: number, ratio: number, color: string) {
  ctx.fillStyle = INK;
  ctx.fillRect(x - w / 2 - 2, y - 2, w + 4, 9);
  ctx.fillStyle = "#3b3f4c";
  ctx.fillRect(x - w / 2, y, w, 5);
  ctx.fillStyle = color;
  ctx.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, ratio)), 5);
}

export function outlinedText(ctx: Ctx, text: string, x: number, y: number, fill: string, width = 4) {
  ctx.lineJoin = "round";
  ctx.lineWidth = width;
  ctx.strokeStyle = INK;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}
