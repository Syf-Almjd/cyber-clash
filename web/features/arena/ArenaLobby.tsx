"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CardIcon } from "./CardIcon";
import { CharacterPortrait } from "./CharacterPortrait";
import { FriendsPanel, SearchPanel } from "./FriendsPanel";
import { OnboardingGuide } from "./OnboardingGuide";
import { C, FONT, MONO } from "./theme";
import { CARDS, COOLDOWN, DECK_ORDER, SPECS, WEAKNESS_COLOR, WEAKNESS_LABEL, type ArenaCondition, type MatchMode, type NetState } from "./use-arena";

const MODES: { id: ArenaCondition; title: string; study: string; desc: string }[] = [
  { id: "coach", title: "Co-op Coach", study: "C", desc: "You type. Pip suggests moves, The Boss calls out mistakes." },
  { id: "manual", title: "Manual", study: "A", desc: "Just you and the terminal. No AI help." },
  { id: "automated", title: "Auto AI", study: "B", desc: "Watch the AI play and explain every command." },
];

export function ArenaLobby({
  participantId,
  onParticipantChange,
  onStart,
  net,
  onHost,
  onJoin,
  onFindMatch,
  onCancelRoom,
  injections,
  onInjections,
}: {
  participantId: string;
  onParticipantChange: (v: string) => void;
  onStart: (c: ArenaCondition) => void;
  net: NetState;
  onHost: (m: MatchMode) => void;
  onJoin: (pin: string) => void;
  onFindMatch: () => void;
  onCancelRoom: () => void;
  injections: boolean;
  onInjections: (on: boolean) => void;
}) {
  const [condition, setCondition] = useState<ArenaCondition>("coach");
  const [showManual, setShowManual] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [research, setResearch] = useState(false);
  const [friends, setFriends] = useState(false);
  const searching = net.phase === "searching";
  const friendsOpen = !searching && (friends || net.phase !== "idle");
  const busy = net.phase === "hosting" || net.phase === "joining";

  // Escape closes whatever is on top.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (showGuide) setShowGuide(false);
      else if (showManual) setShowManual(false);
      else if (searching || busy) onCancelRoom();
      else if (friendsOpen) { setFriends(false); if (net.phase === "error") onCancelRoom(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showGuide, showManual, searching, busy, friendsOpen, net.phase, onCancelRoom]);

  return (
    <div className="cc-lobby-backdrop" style={{ fontFamily: FONT }}>
      <div className="cc-lobby cc-slam">
        <div style={{ display: "flex", justifyContent: "center", gap: 10, marginBottom: 14 }}>
          <CharacterPortrait who="helper" size={38} />
          <CharacterPortrait who="boss" size={38} />
        </div>
        <h1 className="cc-logo">CYBER CLASH</h1>
        <p style={{ margin: "10px 0 24px", color: "#c9ccd4", fontSize: 15, lineHeight: 1.5 }}>
          Hack their hosts. Defend yours.<br />Every move is a real command.
        </p>

        <div className="cc-segment" role="radiogroup" aria-label="Mode">
          {MODES.map((m) => (
            <button key={m.id} type="button" role="radio" aria-checked={condition === m.id} onClick={() => setCondition(m.id)} className={condition === m.id ? "on" : ""}>
              {m.title}
              {research && <span style={{ opacity: 0.6, marginLeft: 4 }}>· {m.study}</span>}
            </button>
          ))}
        </div>
        <p style={{ margin: "10px 0 20px", fontSize: 13, color: C.dim, minHeight: 20 }}>{MODES.find((m) => m.id === condition)!.desc}</p>

        <button type="button" onClick={() => onStart(condition)} className="cc-play">
          ▶&nbsp; Play
        </button>
        <div className="cc-online">
          <button type="button" onClick={onFindMatch} className="cc-friends-btn">
            <span className="cc-dot" /> Find opponent
          </button>
          <button type="button" onClick={() => setFriends(true)} className="cc-friends-btn">
            Play a friend
          </button>
        </div>
        {net.notice && <p className="cc-toast" role="status">{net.notice}</p>}

        <div className="cc-lobby-links">
          <button type="button" onClick={() => setShowGuide(true)}>How to play</button>
          <span>·</span>
          <button type="button" onClick={() => setShowManual(true)}>Commands</button>
          <span>·</span>
          <button type="button" onClick={() => setResearch((r) => !r)} aria-expanded={research}>Research mode</button>
        </div>

        {research && (
          <div className="cc-research">
            <label>
              Participant ID
              <input value={participantId} onChange={(e) => onParticipantChange(e.target.value)} style={{ fontFamily: MONO }} />
            </label>
            <Link href="/study">Open study flow →</Link>
          </div>
        )}
        {research && (
          <div className="cc-research" style={{ borderTop: "none", paddingTop: 0, marginTop: 10 }}>
            <label className="cc-check">
              <input type="checkbox" checked={injections} onChange={(e) => onInjections(e.target.checked)} style={{ width: "auto" }} />
              Prompt-injection incidents
            </label>
          </div>
        )}
      </div>

      {searching && <SearchPanel onCancel={onCancelRoom} />}

      {friendsOpen && (
        <FriendsPanel net={net} onHost={onHost} onJoin={onJoin} onCancel={onCancelRoom} onClose={() => setFriends(false)} />
      )}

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
        <div className="cc-modal-backdrop" onClick={() => setShowManual(false)}>
          <div className="cc-modal cc-slam" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Commands</h2>
              <button type="button" onClick={() => setShowManual(false)} className="cc-icon-btn" aria-label="Close">✕</button>
            </div>
            <p style={{ margin: "0 0 14px", fontSize: 13, color: C.dim }}>
              Red hosts live in <code style={{ fontFamily: MONO, color: C.red }}>203.0.113.0/24</code>, yours in{" "}
              <code style={{ fontFamily: MONO, color: C.blue }}>10.0.0.0/24</code>. Type <code style={{ fontFamily: MONO, color: C.text }}>hosts</code> in-game to list them.
            </p>
            <div style={{ display: "grid", gap: 8 }}>
              {DECK_ORDER.map((id) => {
                const c = CARDS[id];
                const spec = SPECS.find((s) => s.card === id)!;
                return (
                  <div key={id} className="cc-cmd-row">
                    <CardIcon id={id} size={36} />
                    <div style={{ minWidth: 0, textAlign: "left", flex: 1 }}>
                      <code style={{ fontFamily: MONO, fontSize: 13, color: C.green }}>{spec.usage}</code>
                      <div style={{ fontSize: 12.5, color: "#c9ccd4", marginTop: 2 }}>{spec.what}</div>
                    </div>
                    <div style={{ textAlign: "right", fontSize: 11, color: C.dim, whiteSpace: "nowrap" }}>
                      <div style={{ color: C.yellow, fontWeight: 800 }}>{c.cost} BW</div>
                      <div>{COOLDOWN[id]}s</div>
                      {c.attackType && <div style={{ color: WEAKNESS_COLOR[c.attackType], fontWeight: 800 }}>{WEAKNESS_LABEL[c.attackType]}</div>}
                    </div>
                  </div>
                );
              })}
              <div className="cc-cmd-row" style={{ display: "block", textAlign: "left" }}>
                <code style={{ fontFamily: MONO, fontSize: 13, color: C.green }}>{SPECS.find((s) => s.name === "patch")!.usage}</code>
                <div style={{ fontSize: 12.5, color: "#c9ccd4", marginTop: 2 }}>{SPECS.find((s) => s.name === "patch")!.what}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
