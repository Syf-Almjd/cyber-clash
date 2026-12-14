"use client";
import { useEffect, useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { CardIcon } from "./CardIcon";
import { CharacterPortrait } from "./CharacterPortrait";
import { C, MONO } from "./theme";
import type { HudSnapshot, TermLine } from "./use-arena";

function clock(sec: number): string {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

function Stars({ n, color }: { n: number; color: string }) {
  return (
    <span style={{ display: "inline-flex", gap: 2 }} aria-label={`${n} of 3 crowns`}>
      {[0, 1, 2].map((i) => (
        <span key={i} style={{ width: 8, height: 8, borderRadius: 2, background: i < n ? color : "transparent", border: `1.5px solid ${i < n ? color : C.line}` }} />
      ))}
    </span>
  );
}

const ICONS = {
  sound: "M3 6h3l4-3v10l-4-3H3z M12 5.5a3.5 3.5 0 0 1 0 5",
  muted: "M3 6h3l4-3v10l-4-3H3z M12 6l3 4 M15 6l-3 4",
  pause: "M5 3v10 M11 3v10",
  play: "M5 3l8 5-8 5z",
  close: "M4 4l8 8 M12 4l-8 8",
};

function Icon({ d }: { d: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function IconBtn({ label, onClick, children, danger, className = "" }: { label: string; onClick: () => void; children: ReactNode; danger?: boolean; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className={`cc-icon-btn ${className}`} style={danger ? { color: C.red } : undefined}>
      {children}
    </button>
  );
}

export function TopBar({ hud, muted, onPause, onMute, onExit }: { hud: HudSnapshot; muted: boolean; onPause: () => void; onMute: () => void; onExit: () => void }) {
  const bw = hud.bandwidth;
  const you = (team: "blue" | "red") => (hud.role !== "solo" && hud.team === team ? <span className="cc-you">YOU</span> : null);
  const hot = hud.doubleElixir;
  return (
    <header className="cc-topbar">
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <span className="cc-team" style={{ color: C.blue }}>{you("blue")}BLUE <Stars n={hud.blueCrowns} color={C.blue} /></span>
        <span className="cc-team" style={{ color: C.red }}><Stars n={hud.redCrowns} color={C.red} /> RED{you("red")}</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", lineHeight: 1 }}>
        <span className={`cc-clock ${hot ? "cc-pulse" : ""}`} style={{ fontFamily: MONO, fontWeight: 800, fontSize: 22, color: hot ? C.yellow : C.text, letterSpacing: 1 }}>
          {clock(hud.secondsLeft)}
        </span>
        {hot && <span style={{ fontSize: 10, fontWeight: 800, color: C.yellow, letterSpacing: 1, marginTop: 3 }}>{hud.overtime ? "SUDDEN DEATH" : "2× BANDWIDTH"}</span>}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }} aria-label={`bandwidth ${bw.toFixed(1)} of ${hud.maxBandwidth}`}>
          <span className="cc-bw-label" style={{ fontSize: 11, fontWeight: 800, color: C.dim, letterSpacing: 1 }}>BW</span>
          <div className="cc-bw">
            <div style={{ width: `${(bw / hud.maxBandwidth) * 100}%` }} />
          </div>
          <span style={{ fontFamily: MONO, fontWeight: 800, fontSize: 14, color: C.yellow, minWidth: 18 }}>{Math.floor(bw)}</span>
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          <IconBtn label={muted ? "Unmute" : "Mute"} onClick={onMute} className="cc-hide-sm"><Icon d={muted ? ICONS.muted : ICONS.sound} /></IconBtn>
          <IconBtn label={hud.status === "paused" ? "Resume" : "Pause"} onClick={onPause}><Icon d={hud.status === "paused" ? ICONS.play : ICONS.pause} /></IconBtn>
          <IconBtn label="Exit to lobby" onClick={onExit} danger><Icon d={ICONS.close} /></IconBtn>
        </div>
      </div>
    </header>
  );
}

export function CommandChips({ hud, onPick }: { hud: HudSnapshot; onPick: (name: string) => void }) {
  return (
    <div className="cc-chips">
      {hud.chips.map((c) => {
        const cooling = c.left > 0;
        const poor = hud.bandwidth < c.cost;
        return (
          <button
            key={c.id}
            type="button"
            disabled={hud.condition === "automated" && hud.role === "solo"}
            onClick={() => onPick(c.name)}
            className="cc-chip"
            title={`${c.name} · ${c.cost} BW`}
            style={{ opacity: cooling || poor ? 0.45 : 1 }}
          >
            <CardIcon id={c.id} size={22} />
            <span className="cc-chip-name">{c.name}</span>
            <span className="cc-chip-cost" style={{ color: poor ? C.red : C.yellow }}>{c.cost}</span>
            {cooling && <span className="cc-chip-cd" style={{ width: `${(c.left / c.total) * 100}%` }} />}
          </button>
        );
      })}
    </div>
  );
}

// Prefixes the engine writes are shown as small coloured tags instead.
const TAGS: { kind: TermLine["kind"]; strip: RegExp; tag: string; color: string }[] = [
  { kind: "ok", strip: /^ok: /, tag: "✓", color: C.green },
  { kind: "err", strip: /^error: /, tag: "✗", color: C.red },
  { kind: "ai", strip: /^AI> /, tag: "AI", color: C.yellow },
  { kind: "ids", strip: /^\[IDS\] /, tag: "IDS", color: C.orange },
  { kind: "scan", strip: /^$/, tag: "", color: C.cyan },
];

const TEXT_COLOR: Record<TermLine["kind"], string> = {
  cmd: C.text, ok: "#b9e3bb", err: "#f2a497", ai: "#f5dc8a", info: C.dim, why: C.dim, ids: "#f6c08f", auto: "#9cc7ef", scan: C.cyan,
};

function Line({ l }: { l: TermLine }) {
  const t = TAGS.find((x) => x.kind === l.kind);
  let text = t ? l.text.replace(t.strip, "") : l.text;
  let prompt: string | null = null;
  if ((l.kind === "cmd" || l.kind === "auto") && text.startsWith("$ ")) {
    prompt = "$";
    text = text.slice(2);
  }
  return (
    <div className="cc-line" style={{ color: TEXT_COLOR[l.kind], fontStyle: l.kind === "why" ? "italic" : "normal", marginTop: l.kind === "cmd" || l.kind === "auto" ? 8 : 0 }}>
      <span className="cc-gutter">
        {prompt && <span style={{ color: l.kind === "auto" ? C.blue : C.green, fontWeight: 800 }}>{prompt}</span>}
        {t?.tag && (t.tag.length > 1 ? <span className="cc-tag" style={{ color: t.color, borderColor: t.color }}>{t.tag}</span> : <span style={{ color: t.color, fontWeight: 800 }}>{t.tag}</span>)}
      </span>
      <span style={{ minWidth: 0 }}>{l.kind === "why" ? text.replace(/^\s*why: /, "↳ ") : text}</span>
    </div>
  );
}

export function TerminalPanel({
  hud, input, onInput, onKeyDown, onSubmit, inputRef,
}: {
  hud: HudSnapshot;
  input: string;
  onInput: (v: string) => void;
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
  onSubmit: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const logRef = useRef<HTMLDivElement>(null);
  const last = hud.termLines[hud.termLines.length - 1]?.id;
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [last]);

  const auto = hud.condition === "automated" && hud.role === "solo";
  const coach = hud.condition === "coach" && hud.team === "blue";
  const ghost = hud.condition === "manual" || hud.team === "red" ? null : (hud.aiGhost ?? hud.helperSuggestion?.command ?? null);
  const placeholder = auto ? "AI is typing…" : ghost ? ghost : "type a command, or 'hosts'";
  const alert = coach ? hud.coachAlert : null;
  const tip = coach ? hud.helperSuggestion : null;

  return (
    <section className="cc-term" aria-label="Ops terminal">
      <div className="cc-term-head">
        <span style={{ display: "flex", gap: 6 }}>
          <i style={{ background: C.red }} /><i style={{ background: C.yellow }} /><i style={{ background: C.green }} />
        </span>
        <span style={{ fontFamily: MONO, fontSize: 12, color: C.dim }}>{hud.team === "red" ? "red@c2-server" : "blue@soc-jumpbox"}</span>
        <span className="cc-mode">{hud.mode === "versus" ? (hud.random ? "VS PLAYER" : "VS FRIEND") : hud.mode === "coop" ? "CO-OP · FRIEND" : auto ? "AUTO AI" : coach ? "CO-OP COACH" : "MANUAL"}</span>
      </div>

      <div ref={logRef} className="cc-term-log">
        {hud.termLines.map((l) => <Line key={l.id} l={l} />)}
      </div>

      {alert && (
        <div key={alert.id} role="alert" className="cc-callout cc-shake" style={{ borderColor: C.red }}>
          <CharacterPortrait who="boss" size={30} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 12.5, color: C.red }}>{alert.title.replace(/^THE BOSS: /, "")}</div>
            <div className="cc-callout-text">{alert.message}</div>
          </div>
        </div>
      )}
      {!alert && tip && (
        <div role="status" className="cc-callout" style={{ borderColor: C.line }}>
          <CharacterPortrait who="helper" size={30} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="cc-callout-text">{tip.reason}</div>
            <code style={{ fontFamily: MONO, fontSize: 12.5, color: C.yellow }}>{tip.command}</code>
            <div style={{ fontSize: 10.5, color: C.dim, marginTop: 2 }}>source: {tip.source ?? "board state"}</div>
          </div>
          <kbd className="cc-kbd">Tab</kbd>
        </div>
      )}

      <form className="cc-term-input" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
        <span style={{ fontFamily: MONO, fontWeight: 800, color: C.green, fontSize: 15 }}>$</span>
        <input
          ref={inputRef}
          value={input}
          disabled={auto || hud.status !== "playing"}
          onChange={(e) => onInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          aria-label="terminal input"
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
        />
        {!auto && <button type="submit" className="cc-run">Run ↵</button>}
      </form>
    </section>
  );
}
