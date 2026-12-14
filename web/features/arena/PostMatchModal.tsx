"use client";
import { useState } from "react";
import { C, FONT, MONO } from "./theme";
import type { HudSnapshot } from "./use-arena";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ padding: "12px 6px", background: "#151821", borderRadius: 12 }}>
      <div style={{ fontSize: 22, fontWeight: 800, fontFamily: MONO }}>{value}</div>
      <div style={{ fontSize: 11, color: C.dim, marginTop: 4 }}>{label}</div>
    </div>
  );
}

export function PostMatchModal({ hud, onAgain, onLobby, onDownload }: { hud: HudSnapshot; onAgain: () => void; onLobby: () => void; onDownload: (f: "csv" | "json") => void }) {
  const [details, setDetails] = useState(false);
  const m = hud.metrics;
  const win = hud.winner === hud.team;
  const draw = hud.winner === "draw";
  const accent = win ? C.green : draw ? C.yellow : C.red;
  const accuracy = m.cmdsTyped ? Math.round(((m.cmdsTyped - m.cmdErrors) / m.cmdsTyped) * 100) : 100;

  return (
    <div className="cc-modal-backdrop" style={{ zIndex: 40, fontFamily: FONT }}>
      <div className="cc-modal cc-slam" style={{ maxWidth: 420, textAlign: "center", padding: 28 }}>
        <h2 style={{ margin: 0, fontSize: 40, fontWeight: 900, color: accent, textShadow: `3px 3px 0 ${C.ink}` }}>
          {win ? "Victory" : draw ? "Draw" : "Defeat"}
        </h2>
        <div className="cc-pop" style={{ fontSize: 15, fontWeight: 800, margin: "10px 0 22px", fontFamily: MONO }}>
          <span style={{ color: C.blue }}>BLUE {hud.blueCrowns}</span>
          <span style={{ color: C.dim, margin: "0 10px" }}>—</span>
          <span style={{ color: C.red }}>{hud.redCrowns} RED</span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <Stat label="hosts scanned" value={String(m.scans)} />
          <Stat label="threats countered" value={String(m.threatsCountered)} />
          <Stat label="your integrity" value={`${m.blueTowerHpPercent}%`} />
          <Stat label="command accuracy" value={`${accuracy}%`} />
        </div>

        {details && (
          <div style={{ marginTop: 12, fontFamily: MONO, fontSize: 12, color: C.dim, textAlign: "left", lineHeight: 1.8, padding: "10px 14px", background: "#151821", borderRadius: 12 }}>
            <div>patches {m.patches} · mistakes {m.mistakes} · boss alerts {m.coachInterventions}</div>
            <div>commands {m.cmdsTyped} · errors {m.cmdErrors} · threats/min {m.threatsCounteredPerMin}</div>
            <div>ai asks {m.aiQueries} · man pages {m.manLookups}</div>
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginTop: 22 }}>
          <button type="button" onClick={onAgain} className="cc-play" style={{ fontSize: 16, padding: "12px 16px" }}>▶ Play again</button>
          <button type="button" onClick={onLobby} className="cc-icon-btn" style={{ width: "auto", height: "auto", padding: "0 18px", fontSize: 14, fontWeight: 700 }}>Lobby</button>
        </div>

        <div className="cc-lobby-links" style={{ marginTop: 16 }}>
          <button type="button" onClick={() => setDetails((d) => !d)}>{details ? "Hide details" : "Details"}</button>
          <span>·</span>
          <button type="button" onClick={() => onDownload("csv")}>Export CSV</button>
          <span>·</span>
          <button type="button" onClick={() => onDownload("json")}>JSON</button>
        </div>
      </div>
    </div>
  );
}
