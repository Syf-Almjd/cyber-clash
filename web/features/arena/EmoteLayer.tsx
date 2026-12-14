"use client";
import { useEffect, useRef, useState } from "react";
import type { Emote, Emotes } from "./use-arena";
import { EMOTES } from "./use-arena";

function BubbleView({ e, side, who, shift }: { e: Emote; side: "top" | "bottom"; who: string; shift: number }) {
  const text = e.length > 2;
  // Teammates share a base, so their bubbles sit side by side.
  return (
    <div className={`cc-bubble cc-bubble-${side}`} role="status" aria-label={`${who}: ${e}`} style={{ left: `${50 + shift * 18}%` }}>
      <span className={text ? "cc-bubble-text" : "cc-bubble-emoji"}>{e}</span>
    </div>
  );
}

/** Clash-style reactions: a picker in the board's corner and a bubble per player. */
export function EmoteLayer({ emotes, onSend, onToggleMute, opponent, mySide, theirSide }: {
  emotes: Emotes;
  /** Which edge of the board each player's base sits on, as this viewer sees it. */
  mySide: "top" | "bottom";
  theirSide: "top" | "bottom";
  onSend: (e: Emote) => void;
  onToggleMute: () => void;
  opponent: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (ev: PointerEvent) => { if (!ref.current?.contains(ev.target as Node)) setOpen(false); };
    const esc = (ev: KeyboardEvent) => { if (ev.key === "Escape") setOpen(false); };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("pointerdown", close); window.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <>
      {emotes.theirs && <BubbleView key={emotes.theirs.key} e={emotes.theirs.e} side={theirSide} who={opponent} shift={mySide === theirSide ? 1 : 0} />}
      {emotes.mine && <BubbleView key={emotes.mine.key} e={emotes.mine.e} side={mySide} who="You" shift={mySide === theirSide ? -1 : 0} />}

      <div ref={ref} className="cc-emote-anchor">
        {open && (
          <div className="cc-emote-pop cc-slam" role="menu" aria-label="Reactions">
            <div className="cc-emote-grid">
              {EMOTES.map((e) => (
                <button
                  key={e}
                  type="button"
                  role="menuitem"
                  className={e.length > 2 ? "cc-emote-btn wide" : "cc-emote-btn"}
                  onClick={() => { onSend(e); setOpen(false); }}
                >
                  {e}
                </button>
              ))}
            </div>
            <button type="button" className="cc-emote-mute" onClick={onToggleMute}>
              {emotes.muted ? `Unmute ${opponent.toLowerCase()}` : `Mute ${opponent.toLowerCase()}`}
            </button>
          </div>
        )}
        <button
          type="button"
          className={`cc-emote-toggle ${open ? "on" : ""}`}
          aria-label="Send a reaction"
          aria-expanded={open}
          title="Send a reaction"
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
            <path d="M4 4h12a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 16 14h-6l-4 3v-3H4a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 4 4z" />
            <circle cx="7.5" cy="8.5" r=".6" fill="currentColor" />
            <circle cx="12.5" cy="8.5" r=".6" fill="currentColor" />
            <path d="M7.5 11c1.4 1.1 3.6 1.1 5 0" />
          </svg>
        </button>
      </div>
    </>
  );
}
