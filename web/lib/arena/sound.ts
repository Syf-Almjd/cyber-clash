import type { SfxEvent } from "./types";

let sharedCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!sharedCtx) sharedCtx = new AudioCtor();
  if (sharedCtx.state === "suspended") {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function tone(ctx: AudioContext, freq: number, endFreq: number, dur: number, type: OscillatorType, gainVal: number, delay = 0) {
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + dur);
  gain.gain.setValueAtTime(gainVal, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur);
}

export function playSfx(event: SfxEvent, muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  switch (event) {
    case "deploy":
      tone(ctx, 280, 560, 0.11, "triangle", 0.12);
      break;
    case "hit":
      tone(ctx, 420, 180, 0.05, "square", 0.035);
      break;
    case "spell":
      tone(ctx, 640, 90, 0.28, "sawtooth", 0.14);
      tone(ctx, 220, 70, 0.32, "sine", 0.12, 0.04);
      break;
    case "towerDown":
      tone(ctx, 180, 42, 0.45, "sawtooth", 0.18);
      tone(ctx, 520, 780, 0.22, "triangle", 0.12, 0.12);
      break;
    case "overclock":
      tone(ctx, 440, 880, 0.18, "sawtooth", 0.11);
      tone(ctx, 660, 1100, 0.22, "triangle", 0.11, 0.14);
      break;
    case "victory":
      tone(ctx, 523, 523, 0.14, "triangle", 0.14, 0);
      tone(ctx, 659, 659, 0.14, "triangle", 0.14, 0.12);
      tone(ctx, 784, 1046, 0.34, "triangle", 0.16, 0.24);
      break;
    case "defeat":
      tone(ctx, 360, 260, 0.18, "sawtooth", 0.12, 0);
      tone(ctx, 240, 120, 0.36, "sawtooth", 0.14, 0.16);
      break;
    case "tick":
      tone(ctx, 680, 680, 0.08, "triangle", 0.1);
      break;
    case "scan":
      tone(ctx, 740, 1180, 0.14, "sine", 0.1);
      tone(ctx, 1180, 1480, 0.1, "sine", 0.07, 0.09);
      break;
  }
}

