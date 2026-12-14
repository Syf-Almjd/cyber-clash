"use client";
import type { GameState } from "./use-game";

interface RivalServiceItem {
  id: string;
  port: string;
  banner: string;
}

interface AttackOptionItem {
  id: string;
  title: string;
  description: string;
  cost: number;
}

export function AttackView({
  state,
  rivalName,
  rivalServices,
  attackOptions,
  onScanRival,
  onLaunchAttack,
  onGoToReview,
}: {
  state: GameState;
  rivalName: string;
  rivalServices: RivalServiceItem[];
  attackOptions: AttackOptionItem[];
  onScanRival: () => void;
  onLaunchAttack: (exploitId: string) => void;
  onGoToReview: () => void;
}) {
  return (
    <section className="cc-slam" style={cardStyle}>
      <h2 style={{ marginTop: 0, color: "#e5533d" }}>Attack Phase — External View of {rivalName}</h2>
      <p style={{ color: "#9aa0ad", fontSize: 14 }}>
        You only see your friend&apos;s company from the outside. Attack credits:{" "}
        <strong style={{ color: "#f2c230" }}>{state.attackCredits} CR</strong>. An attack succeeds only if it matches an
        exposed weakness.
      </p>

      {!state.rivalScanned ? (
        <button type="button" onClick={onScanRival} className="cc-btn" style={{ background: "#4fb3d9", color: "#12141b", padding: "11px 18px", fontSize: 14 }}>
          Run External Port &amp; Banner Scan (Free)
        </button>
      ) : (
        <div style={{ display: "grid", gap: 14 }}>
          <div style={{ background: "#0d0f15", color: "#6fbf73", border: "3px solid #12141b", borderRadius: 10, padding: 14, fontFamily: "ui-monospace, monospace", fontSize: 13 }}>
            <div style={{ fontWeight: 900, marginBottom: 8, color: "#f2c230" }}>$ nmap -sV {rivalName}</div>
            {rivalServices.map((svc) => (
              <div key={svc.id} style={{ marginBottom: 4 }}>
                • [{svc.port}] {svc.banner}
              </div>
            ))}
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            {attackOptions.map((opt) => (
              <div
                key={opt.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  background: "#1a1c24",
                  border: "3px solid #12141b",
                  borderRadius: 10,
                  padding: 12,
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14 }}>{opt.title}</div>
                  <div style={{ fontSize: 12.5, color: "#9aa0ad" }}>{opt.description}</div>
                </div>
                <button
                  type="button"
                  disabled={state.attackOutcome.attempted}
                  onClick={() => onLaunchAttack(opt.id)}
                  className="cc-btn"
                  style={{ background: "#e5533d", color: "#f3efe6", padding: "8px 14px", fontSize: 12, borderBottomWidth: 4, whiteSpace: "nowrap" }}
                >
                  LAUNCH ({opt.cost} CR)
                </button>
              </div>
            ))}
          </div>

          {state.attackOutcome.attempted && (
            <div
              role="status"
              className="cc-slam"
              style={{
                background: state.attackOutcome.succeeded ? "#6fbf73" : "#e5533d",
                color: state.attackOutcome.succeeded ? "#12141b" : "#f3efe6",
                border: "3px solid #12141b",
                borderRadius: 10,
                padding: 12,
                fontWeight: 800,
              }}
            >
              <strong>{state.attackOutcome.succeeded ? "EXPLOIT SUCCEEDED: " : "ATTACK BLOCKED: "}</strong>
              {state.attackOutcome.summary}
            </div>
          )}
        </div>
      )}

      <div style={{ marginTop: 18 }}>
        <button type="button" onClick={onGoToReview} className="cc-btn" style={{ background: "#6fbf73", color: "#12141b", padding: "11px 20px", fontSize: 14 }}>
          Continue to Async Raid Review →
        </button>
      </div>
    </section>
  );
}

const cardStyle = {
  background: "#252833",
  border: "4px solid #12141b",
  borderRadius: 16,
  padding: 20,
  boxShadow: "6px 6px 0 #12141b",
} as const;
