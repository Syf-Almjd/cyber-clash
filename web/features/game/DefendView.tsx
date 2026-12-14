"use client";
import { CharacterPortrait } from "../arena/CharacterPortrait";
import type { GameState } from "./use-game";

interface ActionItem {
  id: string;
  assetId: string;
  title: string;
  description: string;
  cost: number;
}

interface TipItem {
  id: string;
  topic: string;
  explanation: string;
  suggestion: string;
}

export function DefendView({
  state,
  secondsLeft,
  helperOpen,
  actions,
  helperTips,
  onChooseDefence,
  onStepAutomated,
  onToggleHelper,
  onFinishDefend,
}: {
  state: GameState;
  secondsLeft: number;
  helperOpen: boolean;
  actions: ActionItem[];
  helperTips: TipItem[];
  onChooseDefence: (actionId: string) => void;
  onStepAutomated: () => void;
  onToggleHelper: () => void;
  onFinishDefend: () => void;
}) {
  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const isAuto = state.condition === "automated";
  const isCoach = state.condition === "coach";
  const fixedCount = state.assets.filter((a) => a.fixed).length;

  return (
    <section style={{ display: "grid", gap: 14 }}>
      <div style={hudStyle}>
        <span>BUDGET <strong style={{ color: "#f2c230" }}>{state.budget} CR</strong></span>
        <span>UPTIME <strong style={{ color: state.uptimePercent < 100 ? "#e5533d" : "#6fbf73" }}>{state.uptimePercent}%</strong></span>
        <span>FIXED <strong style={{ color: "#4fb3d9" }}>{fixedCount}/{state.assets.length}</strong></span>
        <span>TIMER <strong style={{ color: "#f2c230" }}>{mins}:{secs}</strong></span>
      </div>

      {state.a2uiDemoEnabled && (
        <div role="status" style={{ background: "#252833", border: "3px solid #12141b", borderLeft: "8px solid #4a90d9", borderRadius: 12, padding: 12, fontSize: 13 }}>
          <strong>A2UI Demo Active (outside study):</strong> Adaptive safe-component layout showing{" "}
          {fixedCount < 3 ? "Beginner Priority Cards" : "Compact Ops View"}.
        </div>
      )}

      {state.advisoryTriggered && (
        <div role="status" className="cc-slam" style={{ background: "#f2c230", color: "#12141b", border: "3px solid #12141b", borderRadius: 12, padding: 12, fontWeight: 800, fontSize: 13, boxShadow: "4px 4px 0 #12141b" }}>
          ⚠ BREAKING ADVISORY: Critical CVE announced for Web Framework v2.1 + active invoice phishing wave targeting finance staff!
        </div>
      )}

      {isCoach && state.coachMessages.length > 0 && (
        <div role="alert" className="cc-shake" style={{ display: "flex", gap: 12, alignItems: "center", background: "#e5533d", color: "#f3efe6", border: "4px solid #12141b", borderRadius: 14, padding: 14, boxShadow: "5px 5px 0 #12141b" }}>
          <CharacterPortrait who="boss" size={50} />
          <div>
            <div style={{ fontWeight: 900, fontSize: 15 }}>{state.coachMessages[state.coachMessages.length - 1].title}</div>
            <p style={{ margin: "4px 0", fontSize: 14 }}>{state.coachMessages[state.coachMessages.length - 1].body}</p>
            <p style={{ margin: 0, fontSize: 13, color: "#f2c230", fontWeight: 800 }}>
              How to fix: {state.coachMessages[state.coachMessages.length - 1].howToFix}
            </p>
          </div>
        </div>
      )}

      <div style={cardStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <h2 style={{ margin: 0, color: "#f2c230" }}>Company IT Systems</h2>
          {isCoach && (
            <button type="button" onClick={onToggleHelper} className="cc-btn" style={{ background: "#6fbf73", color: "#12141b", padding: "7px 14px", fontSize: 12, borderBottomWidth: 4 }}>
              {helperOpen ? "Hide Pip (AI Helper)" : "Ask Pip (Hints & Terms)"}
            </button>
          )}
        </div>

        {isCoach && helperOpen && (
          <div className="cc-slam" style={{ display: "flex", gap: 12, alignItems: "flex-start", background: "#1a1c24", border: "3px solid #12141b", borderLeft: "8px solid #6fbf73", borderRadius: 12, padding: 12, marginTop: 12 }}>
            <CharacterPortrait who="helper" size={44} />
            <div style={{ display: "grid", gap: 8 }}>
              <strong style={{ color: "#6fbf73", fontSize: 13 }}>PIP · AI HELPER (Suggests options, never clicks for you)</strong>
              {helperTips.map((tip) => (
                <div key={tip.id} style={{ fontSize: 13, lineHeight: 1.4 }}>
                  <strong style={{ color: "#f2c230" }}>{tip.topic}:</strong> {tip.explanation} <em style={{ color: "#9aa0ad" }}>Tip: {tip.suggestion}</em>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10, marginTop: 12 }}>
          {state.assets.map((asset) => (
            <div
              key={asset.id}
              style={{
                border: "3px solid #12141b",
                borderTop: `6px solid ${asset.fixed ? "#6fbf73" : asset.disrupted ? "#e5533d" : "#f2994a"}`,
                background: "#1a1c24",
                borderRadius: 10,
                padding: 10,
              }}
            >
              <div style={{ fontWeight: 900, fontSize: 14 }}>{asset.name}</div>
              <div style={{ fontSize: 12, color: "#9aa0ad", margin: "4px 0 6px" }}>{asset.externalHint}</div>
              <span style={{ display: "inline-block", fontSize: 11, fontWeight: 900, padding: "2px 8px", borderRadius: 5, border: "2px solid #12141b", background: asset.fixed ? "#6fbf73" : asset.disrupted ? "#e5533d" : "#f2994a", color: "#12141b" }}>
                {asset.fixed ? "SECURED" : asset.disrupted ? "DISRUPTED!" : "VULNERABLE"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {isAuto ? (
        <div style={cardStyle}>
          <h2 style={{ marginTop: 0, color: "#4fb3d9" }}>Automated AI Defence Controller</h2>
          <p style={{ color: "#9aa0ad", fontSize: 14 }}>
            In Condition B, the automated AI selects and executes defence actions while you observe its log.
          </p>
          <button type="button" onClick={onStepAutomated} disabled={fixedCount === state.assets.length} className="cc-btn" style={{ background: "#4a90d9", color: "#12141b", padding: "10px 18px", fontSize: 14 }}>
            {fixedCount === state.assets.length ? "All Automated Defences Applied" : "▶ Run Next Automated Defence Step"}
          </button>
          <ul style={{ marginTop: 12, paddingLeft: 18, fontFamily: "ui-monospace, monospace", fontSize: 13, color: "#6fbf73" }}>
            {state.automatedLog.map((line) => (
              <li key={line} style={{ marginBottom: 6 }}>{line}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div style={cardStyle}>
          <h2 style={{ marginTop: 0, color: "#f2c230" }}>Available Defence Actions</h2>
          <div style={{ display: "grid", gap: 8 }}>
            {actions.map((action) => {
              const applied = state.appliedActionIds.includes(action.id);
              const disabled = applied || state.budget < action.cost;
              return (
                <div
                  key={action.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    border: "3px solid #12141b",
                    background: "#1a1c24",
                    borderRadius: 10,
                    padding: 12,
                    opacity: applied ? 0.55 : 1,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 14 }}>{action.title}</div>
                    <div style={{ fontSize: 12.5, color: "#9aa0ad" }}>{action.description}</div>
                  </div>
                  <button type="button" disabled={disabled} onClick={() => onChooseDefence(action.id)} className="cc-btn" style={{ background: applied ? "#303442" : "#f2c230", color: applied ? "#9aa0ad" : "#12141b", padding: "8px 14px", fontSize: 12, borderBottomWidth: 4, whiteSpace: "nowrap" }}>
                    {applied ? "APPLIED" : `APPLY (${action.cost} CR)`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <button type="button" onClick={onFinishDefend} className="cc-btn" style={{ background: "#6fbf73", color: "#12141b", padding: "12px 22px", fontSize: 15 }}>
          Finish Defend Phase → Go to Attack Phase
        </button>
      </div>
    </section>
  );
}

const hudStyle = {
  display: "flex",
  justifyContent: "space-between",
  flexWrap: "wrap",
  gap: 12,
  background: "#252833",
  border: "4px solid #12141b",
  borderRadius: 12,
  padding: "10px 16px",
  fontSize: 14,
  fontWeight: 800,
  boxShadow: "5px 5px 0 #12141b",
} as const;

const cardStyle = {
  background: "#252833",
  border: "4px solid #12141b",
  borderRadius: 16,
  padding: 18,
  boxShadow: "6px 6px 0 #12141b",
} as const;
