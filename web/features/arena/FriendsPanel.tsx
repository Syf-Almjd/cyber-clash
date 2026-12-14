"use client";
import { useEffect, useState } from "react";
import { inviteLink } from "./room";
import { C, MONO } from "./theme";
import type { MatchMode, NetState } from "./use-arena";

const MODES: { id: MatchMode; title: string; desc: string }[] = [
  { id: "versus", title: "Versus", desc: "You're Blue, your friend is Red. Hack each other." },
  { id: "coop", title: "Co-op", desc: "Team up as Blue against the Red AI." },
];

export function FriendsPanel({ net, onHost, onJoin, onCancel, onClose }: {
  net: NetState;
  onHost: (m: MatchMode) => void;
  onJoin: (pin: string) => void;
  onCancel: () => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"create" | "join">(net.pin && net.phase !== "hosting" ? "join" : "create");
  const [mode, setMode] = useState<MatchMode>("versus");
  const [pin, setPin] = useState(net.phase !== "hosting" ? (net.pin ?? "") : "");
  const [copied, setCopied] = useState(false);

  const hosting = net.phase === "hosting";
  const joining = net.phase === "joining";

  const copy = async () => {
    if (!net.pin) return;
    await navigator.clipboard?.writeText(inviteLink(net.pin)).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="cc-modal-backdrop" onClick={hosting || joining ? undefined : onClose}>
      <div className="cc-modal cc-slam" style={{ maxWidth: 420, textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Play with a friend</h2>
          <button type="button" className="cc-icon-btn" aria-label="Close" onClick={() => { onCancel(); onClose(); }}>✕</button>
        </div>

        {hosting ? (
          <div>
            <p style={{ margin: "0 0 12px", color: C.dim, fontSize: 13 }}>Your room PIN</p>
            {net.pin ? (
              <div className="cc-pin" aria-live="polite">{net.pin.slice(0, 3)}<span style={{ opacity: 0.35 }}> </span>{net.pin.slice(3)}</div>
            ) : (
              <div className="cc-pin" style={{ color: C.dim }}>··· ···</div>
            )}
            <button type="button" className="cc-icon-btn" style={{ width: "auto", height: "auto", padding: "8px 14px", margin: "16px auto 0", fontSize: 13 }} onClick={copy} disabled={!net.pin}>
              {copied ? "✓ Link copied" : "Copy invite link"}
            </button>
            <p style={{ margin: "18px 0 0", fontSize: 13, color: C.dim }}>
              <span className="cc-dot" /> Waiting for your friend · {net.mode === "versus" ? "Versus" : "Co-op"}
            </p>
            <button type="button" className="cc-link-btn" onClick={onCancel}>Cancel</button>
          </div>
        ) : (
          <>
            <div className="cc-segment" style={{ gridTemplateColumns: "1fr 1fr", marginBottom: 18 }}>
              <button type="button" className={tab === "create" ? "on" : ""} onClick={() => setTab("create")}>Create room</button>
              <button type="button" className={tab === "join" ? "on" : ""} onClick={() => setTab("join")}>Join with PIN</button>
            </div>

            {tab === "create" ? (
              <>
                <div style={{ display: "grid", gap: 8, marginBottom: 18 }}>
                  {MODES.map((m) => (
                    <button key={m.id} type="button" onClick={() => setMode(m.id)} className={`cc-option ${mode === m.id ? "on" : ""}`}>
                      <div style={{ fontWeight: 800, fontSize: 15 }}>{m.title}</div>
                      <div style={{ fontSize: 12.5, color: C.dim, marginTop: 2 }}>{m.desc}</div>
                    </button>
                  ))}
                </div>
                <button type="button" className="cc-play" style={{ fontSize: 17 }} onClick={() => onHost(mode)}>Create room</button>
              </>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); if (/^\d{6}$/.test(pin)) onJoin(pin); }}>
                <input
                  className="cc-pin-input"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  aria-label="6-digit room PIN"
                  autoFocus
                  style={{ fontFamily: MONO }}
                />
                <button type="submit" className="cc-play" style={{ fontSize: 17, marginTop: 14 }} disabled={pin.length !== 6 || joining}>
                  {joining ? "Connecting…" : "Join"}
                </button>
              </form>
            )}
          </>
        )}

        {net.phase === "error" && <p role="alert" style={{ margin: "14px 0 0", color: C.red, fontSize: 13 }}>{net.error}</p>}
        <p style={{ margin: "18px 0 0", fontSize: 11.5, color: "#5d6372" }}>Peer-to-peer over WebRTC. Nothing is stored.</p>
      </div>
    </div>
  );
}

/** Shown while the random-match queue looks for an opponent. */
export function SearchPanel({ onCancel }: { onCancel: () => void }) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSecs((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="cc-modal-backdrop">
      <div className="cc-modal cc-slam" style={{ maxWidth: 380, textAlign: "center" }} role="status" aria-live="polite">
        <div className="cc-radar" aria-hidden="true"><span /></div>
        <h2 style={{ margin: "18px 0 6px", fontSize: 20, fontWeight: 800 }}>Finding an opponent</h2>
        <p style={{ margin: 0, color: C.dim, fontSize: 13 }}>
          1v1 · you&apos;ll be Blue or Red · <span style={{ fontFamily: MONO }}>{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</span>
        </p>
        {secs >= 25 && (
          <p style={{ margin: "14px 0 0", color: C.dim, fontSize: 12.5 }}>Quiet right now. Share the game with a friend, or keep waiting.</p>
        )}
        <button type="button" className="cc-link-btn" style={{ marginTop: 18 }} onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
