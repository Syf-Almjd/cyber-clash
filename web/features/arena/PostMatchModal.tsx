"use client";
import { C, FONT, MONO } from "./theme";
import type { HudSnapshot } from "./use-arena";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ background: C.bg, border: `3px solid ${C.ink}`, borderRadius: 8, padding: "6px 10px", textAlign: "left" }}>
      <div style={{ fontSize: 11, color: C.dim }}>{label}</div>
      <div style={{ fontSize: 15, fontWeight: 900, fontFamily: MONO }}>{value}</div>
    </div>
  );
}

export function PostMatchModal({ hud, onAgain, onLobby, onDownload }: { hud: HudSnapshot; onAgain: () => void; onLobby: () => void; onDownload: (f: "csv" | "json") => void }) {
  const m = hud.metrics;
  const win = hud.winner === "blue";
  const draw = hud.winner === "draw";
  const accent = win ? C.green : draw ? C.yellow : C.red;

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(14, 16, 22, 0.88)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 40, fontFamily: FONT }}>
      <div className="cc-slam" style={{ background: C.panel, border: `4px solid ${C.ink}`, borderRadius: 18, padding: 22, width: "100%", maxWidth: 460, textAlign: "center", boxShadow: `8px 8px 0 ${C.ink}` }}>
        <div style={{ fontSize: 12, fontWeight: 900, color: C.dim, letterSpacing: 1 }}>{hud.condition.toUpperCase()} MODE</div>
        <h2 style={{ margin: "4px 0", fontSize: 44, color: accent, textShadow: `4px 4px 0 ${C.ink}` }}>
          {win ? "VICTORY!" : draw ? "DRAW!" : "DEFEAT"}
        </h2>
        <div className="cc-pop" style={{ fontSize: 30, letterSpacing: 6, marginBottom: 14 }}>
          <span style={{ color: C.blue }}>{"★".repeat(hud.blueCrowns)}{"☆".repeat(3 - hud.blueCrowns)}</span>
          <span style={{ margin: "0 10px", fontSize: 14, color: C.dim }}>VS</span>
          <span style={{ color: C.red }}>{"★".repeat(hud.redCrowns)}{"☆".repeat(3 - hud.redCrowns)}</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 }}>
          <Stat label="Weaknesses Scanned" value={String(m.scans)} />
          <Stat label="Towers Patched" value={String(m.patches)} />
          <Stat label="Threats Countered" value={`${m.threatsCountered} (${m.threatsCounteredPerMin}/min)`} />
          <Stat label="Tower Integrity" value={`${m.blueTowerHpPercent}%`} />
          <Stat label="Commands / Errors" value={`${m.cmdsTyped} / ${m.cmdErrors}`} />
          <Stat label="AI Asks / Man Pages" value={`${m.aiQueries} / ${m.manLookups}`} />
          <Stat label="Mistakes" value={String(m.mistakes)} />
          <Stat label="Boss Alerts" value={String(m.coachInterventions)} />
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <button type="button" onClick={onAgain} className="cc-btn" style={{ background: C.green, color: C.ink, padding: "10px 22px", fontSize: 15 }}>
            ▶ BATTLE AGAIN
          </button>
          <button type="button" onClick={onLobby} className="cc-btn" style={{ background: C.panel2, color: C.text, padding: "10px 18px", fontSize: 15 }}>
            LOBBY
          </button>
        </div>
        <div style={{ marginTop: 14, paddingTop: 12, borderTop: `3px solid ${C.ink}`, display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
          <button type="button" onClick={() => onDownload("csv")} className="cc-btn" style={{ background: C.bg, color: C.dim, fontSize: 11, padding: "5px 12px", borderBottomWidth: 4 }}>EXPORT CSV</button>
          <button type="button" onClick={() => onDownload("json")} className="cc-btn" style={{ background: C.bg, color: C.dim, fontSize: 11, padding: "5px 12px", borderBottomWidth: 4 }}>EXPORT JSON</button>
        </div>
      </div>
    </div>
  );
}
