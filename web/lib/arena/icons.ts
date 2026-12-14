import { CARDS, unitFromCard } from "./cards";
import { type Ctx, fillStroke, starburst } from "./draw-kit";
import { drawUnitBody } from "./sprites";
import type { CardId } from "./types";

// Paints a small flat icon for a command into a canvas (used by the HUD and lobby).
export function paintCardIcon(canvas: HTMLCanvasElement, cardId: CardId): void {
  const ctx: Ctx | null = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const c = CARDS[cardId];
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  if (c.role === "spell") {
    const s = canvas.width * 0.36;
    if (cardId === "zeroday-strike") {
      starburst(ctx, s, 9);
      fillStroke(ctx, c.color, 3);
    } else {
      const a = s * 0.38;
      ctx.beginPath();
      ctx.moveTo(-a, -s);
      ctx.lineTo(a, -s);
      ctx.lineTo(a, -a);
      ctx.lineTo(s, -a);
      ctx.lineTo(s, a);
      ctx.lineTo(a, a);
      ctx.lineTo(a, s);
      ctx.lineTo(-a, s);
      ctx.lineTo(-a, a);
      ctx.lineTo(-s, a);
      ctx.lineTo(-s, -a);
      ctx.lineTo(-a, -a);
      ctx.closePath();
      fillStroke(ctx, c.color, 3);
    }
  } else {
    const k = (canvas.width * 0.3) / Math.max(c.radius, 10);
    ctx.scale(k, k);
    const u = unitFromCard(cardId, "blue", 0, 0);
    u.dir = -Math.PI / 2;
    drawUnitBody(ctx, u);
  }
  ctx.restore();
}
