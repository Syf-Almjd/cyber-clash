"use client";
import { useEffect, useRef } from "react";
import type { KeyboardEvent } from "react";
import { CardIcon } from "./CardIcon";
import { CharacterPortrait } from "./CharacterPortrait";
import { C, FONT, MONO } from "./theme";
import type { HudSnapshot, TermLine } from "./use-arena";

function clock(sec: number): string {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

export function TopBar({ hud, muted, onPause, onMute, onExit }: { hud: HudSnapshot; muted: boolean; onPause: () => void; onMute: () => void; onExit: () => void }) {
  const filled = Math.floor(hud.blueBandwidth);
  return (
    <div style={{ maxWidth: 1120, width: "100%", margin: "0 auto", padding: "8px 12px 6px", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, background: C.panel, border: `3px solid ${C.ink}`, borderRadius: 10, padding: "4px 10px", boxShadow: `3px 3px 0 ${C.ink}` }}>
        <span style={{ color: C.blue, fontWeight: 900, fontSize: 15 }}>BLUE {"★".repeat(hud.blueCrowns)}{"☆".repeat(3 - hud.blueCrowns)}</span>
        <span style={{ color: C.dim, fontWeight: 900, fontSize: 12 }}>VS</span>
        <span style={{ color: C.red, fontWeight: 900, fontSize: 15 }}>{"★".repeat(hud.redCrowns)}{"☆".repeat(3 - hud.redCrowns)} RED</span>
      </div>

      <div className={hud.doubleElixir ? "cc-pulse" : ""} style={{ background: hud.doubleElixir ? C.yellow : C.panel, color: hud.doubleElixir ? C.ink : C.text, border: `3px solid ${C.ink}`, borderRadius: 10, padding: "4px 14px", fontFamily: MONO, fontWeight: 900, fontSize: 18, boxShadow: `3px 3px 0 ${C.ink}` }}>
        {clock(hud.secondsLeft)}
        {hud.doubleElixir && <span style={{ marginLeft: 8, fontSize: 11 }}>{hud.overtime ? "SUDDEN DEATH" : "2x BW"}</span>}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 6, background: C.panel, border: `3px solid ${C.ink}`, borderRadius: 10, padding: "4px 10px", boxShadow: `3px 3px 0 ${C.ink}` }} aria-label={`bandwidth ${hud.blueBandwidth.toFixed(1)} of ${hud.maxBandwidth}`}>
        <span style={{ fontWeight: 900, fontSize: 12, color: C.yellow }}>BW {filled}</span>
        <div style={{ display: "flex", gap: 2 }}>
          {Array.from({ length: hud.maxBandwidth }, (_, i) => (
            <div key={i} style={{ width: 9, height: 15, border: `2px solid ${C.ink}`, background: i < filled ? C.yellow : i === filled ? "#7d6a2a" : C.bg }} />
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: 6 }}>
        <button type="button" onClick={onMute} className="cc-btn" style={{ background: C.panel2, color: C.text, padding: "4px 9px", fontSize: 12, borderBottomWidth: 4 }} aria-label="Toggle sound">{muted ? "MUTE" : "SFX"}</button>
        <button type="button" onClick={onPause} className="cc-btn" style={{ background: C.panel2, color: C.text, padding: "4px 9px", fontSize: 12, borderBottomWidth: 4 }}>{hud.status === "paused" ? "▶" : "❚❚"}</button>
        <button type="button" onClick={onExit} className="cc-btn" style={{ background: C.red, color: C.text, padding: "4px 9px", fontSize: 12, borderBottomWidth: 4 }} aria-label="Exit to lobby">✕</button>
      </div>
    </div>
  );
}

export function CommandChips({ hud, onPick }: { hud: HudSnapshot; onPick: (name: string) => void }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 4 }}>
      {hud.chips.map((c) => {
        const cooling = c.left > 0;
        const poor = hud.blueBandwidth < c.cost;
        return (
          <button
            key={c.id}
            type="button"
            disabled={hud.condition === "automated"}
            onClick={() => onPick(c.name)}
            className="cc-btn"
            title={`${c.name} (${c.cost} BW)`}
            style={{ position: "relative", overflow: "hidden", background: C.panel, color: C.text, padding: "4px 2px 3px", borderBottomWidth: 4, borderRadius: 9, opacity: cooling || poor ? 0.55 : 1 }}
          >
            <div style={{ display: "flex", justifyContent: "center" }}><CardIcon id={c.id} size={26} /></div>
            <div style={{ fontSize: 9, fontFamily: MONO, fontWeight: 900, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.name}</div>
            <div style={{ fontSize: 9, color: poor ? C.red : C.yellow, fontWeight: 900 }}>{c.cost}</div>
            {cooling && (
              <div style={{ position: "absolute", inset: 0, background: "rgba(18, 20, 27, 0.72)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 900, color: C.yellow }}>
                {Math.ceil(c.left)}s
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

const KIND_COLOR: Record<TermLine["kind"], string> = {
  cmd: C.text, ok: C.green, err: C.red, ai: C.yellow, info: C.dim, why: "#8c96ab", ids: C.orange, auto: C.blue,
};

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

  const auto = hud.condition === "automated";
  const ghost = hud.condition === "manual" ? null : (hud.aiGhost ?? hud.helperSuggestion?.command ?? null);
  const placeholder = auto ? "AI Commander typing..." : ghost ? `Tab → ${ghost}` : "type command (or 'help')";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, height: "100%", minHeight: 0, fontFamily: FONT }}>
      {hud.coachAlert && hud.condition === "coach" && (
        <div key={hud.coachAlert.id} role="alert" className="cc-shake" style={{ display: "flex", gap: 10, alignItems: "center", background: C.red, color: C.text, border: `3px solid ${C.ink}`, borderRadius: 12, padding: "7px 10px", boxShadow: `4px 4px 0 ${C.ink}` }}>
          <CharacterPortrait who="boss" size={44} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 900, fontSize: 12 }}>{hud.coachAlert.title}</div>
            <div style={{ fontSize: 12, lineHeight: 1.3 }}>{hud.coachAlert.message}</div>
            <code style={{ fontFamily: MONO, fontSize: 11, background: C.ink, color: C.yellow, padding: "1px 6px", borderRadius: 4, display: "inline-block", marginTop: 3 }}>
              $ {hud.coachAlert.counterCommand}
            </code>
          </div>
        </div>
      )}

      {hud.helperSuggestion && hud.condition === "coach" && (
        <div role="status" style={{ display: "flex", gap: 10, alignItems: "center", background: C.panel, border: `3px solid ${C.ink}`, borderRadius: 12, padding: "7px 10px", boxShadow: `4px 4px 0 ${C.ink}` }}>
          <CharacterPortrait who="helper" size={42} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 10, fontWeight: 900, color: C.green, letterSpacing: 0.6 }}>PIP · AI HELPER (PRESS TAB)</div>
            <div style={{ fontSize: 12, lineHeight: 1.3 }}>{hud.helperSuggestion.reason}</div>
            <code style={{ fontFamily: MONO, fontSize: 12, color: C.yellow }}>$ {hud.helperSuggestion.command}</code>
          </div>
        </div>
      )}

      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", background: "#0d0f15", border: `4px solid ${C.ink}`, borderRadius: 14, overflow: "hidden", boxShadow: `5px 5px 0 ${C.ink}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 10px", background: C.panel2, borderBottom: `3px solid ${C.ink}`, fontSize: 11, fontWeight: 900, color: C.dim }}>
          <span>OPS TERMINAL · {hud.condition.toUpperCase()}</span>
          <span style={{ color: C.orange }}>CLICK TOWERS TO TARGET</span>
        </div>
        <div ref={logRef} style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "8px 10px", fontFamily: MONO, fontSize: 12.5, lineHeight: 1.48, userSelect: "text" }}>
          {hud.termLines.map((l) => (
            <div key={l.id} style={{ color: KIND_COLOR[l.kind], whiteSpace: "pre-wrap", wordBreak: "break-word", fontStyle: l.kind === "why" ? "italic" : "normal" }}>
              {l.text}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 10px", borderTop: `3px solid ${C.ink}`, background: C.panel }}>
          <span style={{ fontFamily: MONO, fontWeight: 900, color: C.green, fontSize: 15 }}>$</span>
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
            spellCheck={false}
            style={{ flex: 1, minWidth: 0, background: "transparent", border: "none", outline: "none", color: C.text, fontFamily: MONO, fontSize: 14, caretColor: C.yellow }}
          />
          <button type="button" disabled={auto} onClick={onSubmit} className="cc-btn" style={{ background: C.green, color: C.ink, padding: "4px 12px", fontSize: 12, borderBottomWidth: 4 }}>
            RUN
          </button>
        </div>
      </div>
    </div>
  );
}
