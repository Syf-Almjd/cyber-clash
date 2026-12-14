"use client";
import Link from "next/link";
import { useState } from "react";
import { CardIcon } from "./CardIcon";
import { CharacterPortrait } from "./CharacterPortrait";
import { OnboardingGuide } from "./OnboardingGuide";
import { C, FONT, MONO } from "./theme";
import { CARDS, COOLDOWN, DECK_ORDER, SPECS, WEAKNESS_COLOR, WEAKNESS_LABEL, type ArenaCondition } from "./use-arena";

const MODES: { id: ArenaCondition; title: string; tag: string; desc: string }[] = [
  { id: "coach", title: "CO-OP COACH", tag: "Condition C", desc: "You type commands. Pip suggests, The Boss calls out mistakes." },
  { id: "manual", title: "MANUAL", tag: "Condition A", desc: "Pure terminal skill. No AI helper or man pages." },
  { id: "automated", title: "AUTO AI", tag: "Condition B", desc: "Watch the AI commander type and explain every move." },
];

export function ArenaLobby({
  participantId,
  onParticipantChange,
  onStart,
}: {
  participantId: string;
  onParticipantChange: (v: string) => void;
  onStart: (c: ArenaCondition) => void;
}) {
  const [condition, setCondition] = useState<ArenaCondition>("coach");
  const [showManual, setShowManual] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, background: "rgba(14, 16, 22, 0.72)", fontFamily: FONT }}>
      <div className="cc-slam" style={{ width: "100%", maxWidth: 520, background: C.panel, border: `4px solid ${C.ink}`, borderRadius: 20, padding: "22px 20px", boxShadow: `8px 8px 0 ${C.ink}`, textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <CharacterPortrait who="helper" size={44} />
          <div>
            <div style={{ display: "inline-block", background: C.red, color: C.text, border: `3px solid ${C.ink}`, borderRadius: 6, padding: "2px 10px", fontSize: 11, fontWeight: 900, letterSpacing: 1 }}>
              RED VS BLUE ARENA
            </div>
            <h1 style={{ margin: "4px 0 0", fontSize: 44, lineHeight: 0.95, color: C.yellow, textShadow: `4px 4px 0 ${C.ink}` }}>
              CYBER CLASH
            </h1>
          </div>
          <CharacterPortrait who="boss" size={44} />
        </div>

        <p style={{ margin: "8px 0 16px", color: C.text, fontSize: 14, fontWeight: 700 }}>
          Type real security commands. Scan weaknesses. Patch towers. Smash the Mainframe!
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 14 }}>
          {MODES.map((m) => {
            const active = condition === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setCondition(m.id)}
                className="cc-btn"
                style={{
                  background: active ? C.yellow : C.bg,
                  color: active ? C.ink : C.text,
                  padding: "10px 6px",
                  fontSize: 12,
                  borderBottomWidth: active ? 4 : 6,
                }}
              >
                <div>{m.title}</div>
                <div style={{ fontSize: 10, opacity: 0.75, marginTop: 2 }}>{m.tag}</div>
              </button>
            );
          })}
        </div>

        <div style={{ background: C.bg, border: `3px solid ${C.ink}`, borderRadius: 10, padding: "8px 12px", fontSize: 13, color: C.dim, marginBottom: 16 }}>
          {MODES.find((m) => m.id === condition)!.desc}
        </div>

        <button
          type="button"
          onClick={() => onStart(condition)}
          className="cc-btn"
          style={{ width: "100%", background: C.green, color: C.ink, fontSize: 24, padding: "14px 24px", boxShadow: `4px 4px 0 ${C.ink}` }}
        >
          ▶ BATTLE NOW
        </button>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="cc-btn"
              style={{ background: C.yellow, color: C.ink, fontSize: 12, padding: "7px 12px", borderBottomWidth: 4 }}
            >
              HOW TO PLAY
            </button>
            <button
              type="button"
              onClick={() => setShowManual(true)}
              className="cc-btn"
              style={{ background: C.blue, color: C.ink, fontSize: 12, padding: "7px 12px", borderBottomWidth: 4 }}
            >
              MANUAL
            </button>
          </div>

          <label style={{ fontSize: 12, color: C.dim, fontWeight: 800 }}>
            ID{" "}
            <input
              value={participantId}
              onChange={(e) => onParticipantChange(e.target.value)}
              style={{ width: 62, background: C.bg, color: C.text, border: `3px solid ${C.ink}`, borderRadius: 6, padding: "3px 7px", fontFamily: MONO, fontWeight: 700 }}
            />
          </label>

          <Link href="/study" style={{ fontSize: 12, fontWeight: 800, color: C.dim, textDecoration: "underline" }}>
            Study Quiz
          </Link>
        </div>
      </div>

      {showGuide && (
        <OnboardingGuide
          onClose={() => setShowGuide(false)}
          onPlayNow={() => {
            setShowGuide(false);
            onStart(condition);
          }}
        />
      )}

      {showManual && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(14, 16, 22, 0.88)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 50 }}>
          <div className="cc-slam" style={{ background: C.panel, border: `4px solid ${C.ink}`, borderRadius: 16, padding: 18, width: "100%", maxWidth: 640, maxHeight: "86dvh", overflowY: "auto", boxShadow: `8px 8px 0 ${C.ink}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 20, color: C.yellow }}>COMMAND MANUAL</h2>
              <button type="button" onClick={() => setShowManual(false)} className="cc-btn" style={{ background: C.red, color: C.text, padding: "4px 12px", fontSize: 12, borderBottomWidth: 4 }}>
                CLOSE
              </button>
            </div>
            <div style={{ display: "grid", gap: 8 }}>
              {DECK_ORDER.map((id) => {
                const c = CARDS[id];
                const spec = SPECS.find((s) => s.card === id)!;
                return (
                  <div key={id} style={{ display: "flex", gap: 10, alignItems: "center", background: C.bg, border: `3px solid ${C.ink}`, borderRadius: 10, padding: 8 }}>
                    <CardIcon id={id} size={42} />
                    <div style={{ minWidth: 0, textAlign: "left" }}>
                      <div style={{ fontWeight: 900, fontSize: 13 }}>
                        {c.name} <span style={{ color: C.yellow }}>{c.cost} BW / {COOLDOWN[id]}s</span>
                        {c.attackType && (
                          <span style={{ marginLeft: 6, background: WEAKNESS_COLOR[c.attackType], color: C.ink, fontSize: 10, padding: "1px 5px", borderRadius: 3 }}>
                            {WEAKNESS_LABEL[c.attackType]} 1.75x
                          </span>
                        )}
                      </div>
                      <code style={{ fontFamily: MONO, fontSize: 12, color: C.green }}>$ {spec.usage}</code>
                      <div style={{ fontSize: 12, color: C.dim }}>{spec.real}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
