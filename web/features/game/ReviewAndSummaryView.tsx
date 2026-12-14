"use client";
import { CharacterPortrait } from "../arena/CharacterPortrait";
import type { GameState, StudyMetrics } from "./use-game";

interface QuestionnaireItem {
  id: string;
  label: string;
  prompt: string;
  aiOnly?: boolean;
}

export function ReviewView({
  state,
  onSetExplanation,
  onContinue,
}: {
  state: GameState;
  onSetExplanation: (target: string, text: string) => void;
  onContinue: () => void;
}) {
  const breachCoach = state.coachMessages.find((m) => m.trigger === "breach");

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div style={cardStyle}>
        <h2 style={{ marginTop: 0, color: "#f2c230" }}>Asynchronous Raid Report (While You Were Offline)</h2>
        <p style={{ color: "#9aa0ad", fontSize: 14 }}>
          A rival friend raided your company automatically against your defences. A cooldown shield now protects you.
        </p>

        {state.condition === "coach" && breachCoach && (
          <div role="alert" className="cc-shake" style={{ display: "flex", gap: 12, alignItems: "center", background: "#e5533d", color: "#f3efe6", border: "3px solid #12141b", borderRadius: 12, padding: 12, marginBottom: 14 }}>
            <CharacterPortrait who="boss" size={46} />
            <div>
              <strong>{breachCoach.title}:</strong> {breachCoach.body} <em>{breachCoach.howToFix}</em>
            </div>
          </div>
        )}

        <div style={{ display: "grid", gap: 10 }}>
          {state.raidReport.map((item) => (
            <div
              key={item.assetId}
              style={{
                border: "3px solid #12141b",
                borderLeft: `8px solid ${item.blocked ? "#6fbf73" : "#e5533d"}`,
                background: "#1a1c24",
                borderRadius: 10,
                padding: 12,
              }}
            >
              <div style={{ fontWeight: 900, color: item.blocked ? "#6fbf73" : "#e5533d" }}>
                {item.blocked ? "BLOCKED" : "BREACHED"} — {item.assetName} ({item.attackName})
              </div>
              <div style={{ fontSize: 13.5, marginTop: 4 }}>{item.reason}</div>
              <div style={{ fontSize: 12.5, color: "#9aa0ad", marginTop: 2 }}>Impact: {item.impact}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={cardStyle}>
        <h3 style={{ marginTop: 0, color: "#f2c230" }}>Fix Explanation (Study Question)</h3>
        <p style={{ color: "#9aa0ad", fontSize: 13.5 }}>
          Pick one defence fix from this round and explain in 2–3 sentences what weakness it addressed and how it stops
          an attacker.
        </p>
        <label style={{ display: "grid", gap: 6, marginBottom: 10, fontWeight: 800, fontSize: 13 }}>
          Fix you are explaining
          <input
            type="text"
            value={state.fixExplanationTarget}
            onChange={(e) => onSetExplanation(e.target.value, state.fixExplanationText)}
            style={inputStyle}
          />
        </label>
        <label style={{ display: "grid", gap: 6, fontWeight: 800, fontSize: 13 }}>
          Your explanation
          <textarea
            rows={4}
            value={state.fixExplanationText}
            onChange={(e) => onSetExplanation(state.fixExplanationTarget, e.target.value)}
            placeholder="Explain why this fix worked or what would happen without it..."
            style={{ ...inputStyle, maxWidth: "100%" }}
          />
        </label>
        <div style={{ marginTop: 14 }}>
          <button type="button" onClick={onContinue} className="cc-btn" style={{ background: "#6fbf73", color: "#12141b", padding: "11px 20px", fontSize: 14 }}>
            Continue to Post-Quiz &amp; Questionnaire →
          </button>
        </div>
      </div>
    </section>
  );
}

export function QuestionnaireSection({
  condition,
  items,
  values,
  onChange,
  onFinish,
}: {
  condition: GameState["condition"];
  items: QuestionnaireItem[];
  values: Record<string, number>;
  onChange: (id: string, val: number) => void;
  onFinish: () => void;
}) {
  const visible = items.filter((item) => !item.aiOnly || condition !== "manual");

  return (
    <section style={{ ...cardStyle, marginTop: 16 }}>
      <h2 style={{ marginTop: 0, color: "#f2c230" }}>Workload, Control &amp; Trust Questionnaire</h2>
      <div style={{ display: "grid", gap: 12 }}>
        {visible.map((item) => (
          <fieldset key={item.id} style={{ border: "3px solid #12141b", borderRadius: 10, padding: 12, background: "#1a1c24" }}>
            <legend style={{ fontWeight: 900, padding: "0 6px", color: "#4fb3d9", fontSize: 12 }}>{item.label.toUpperCase()}</legend>
            <p style={{ margin: "4px 0 8px", fontSize: 13.5 }}>{item.prompt}</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <label
                  key={n}
                  style={{
                    display: "inline-flex",
                    gap: 5,
                    alignItems: "center",
                    padding: "4px 10px",
                    borderRadius: 6,
                    border: "2px solid #12141b",
                    background: values[item.id] === n ? "#f2c230" : "#252833",
                    color: values[item.id] === n ? "#12141b" : "#f3efe6",
                    fontWeight: 900,
                    cursor: "pointer",
                  }}
                >
                  <input type="radio" name={`q-${item.id}`} checked={values[item.id] === n} onChange={() => onChange(item.id, n)} />
                  <span>{n}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <div style={{ marginTop: 16 }}>
        <button type="button" onClick={onFinish} className="cc-btn" style={{ background: "#6fbf73", color: "#12141b", padding: "11px 20px", fontSize: 14 }}>
          Finish Study &amp; View Exportable Data
        </button>
      </div>
    </section>
  );
}

export function SummaryView({
  state,
  metrics,
  onDownload,
  onReset,
}: {
  state: GameState;
  metrics: StudyMetrics;
  onDownload: (format: "csv" | "json") => void;
  onReset: () => void;
}) {
  return (
    <section className="cc-slam" style={cardStyle}>
      <h2 style={{ marginTop: 0, color: "#6fbf73" }}>Study Session Complete — Telemetry Export</h2>
      <p style={{ color: "#9aa0ad" }}>
        Participant <strong style={{ color: "#f3efe6" }}>{state.participantId}</strong> · Condition:{" "}
        <strong style={{ color: "#f2c230" }}>{state.condition.toUpperCase()}</strong>
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 10, margin: "14px 0" }}>
        <MetricBox label="Weaknesses Fixed" value={`${metrics.weaknessesFixed}/${metrics.weaknessesTotal}`} />
        <MetricBox label="Fixes / Minute" value={String(metrics.fixesPerMinute)} />
        <MetricBox label="Wrong/Harmful Fixes" value={String(metrics.wrongOrHarmfulCount)} />
        <MetricBox label="Defend Time" value={`${metrics.defendDurationSec}s`} />
        <MetricBox label="Breaches Suffered" value={String(metrics.breachesSuffered)} />
        <MetricBox label="Quiz (Pre → Post)" value={`${metrics.preQuizScore} → ${metrics.postQuizScore} (${metrics.quizGain >= 0 ? "+" : ""}${metrics.quizGain})`} />
        <MetricBox label="Helper Hints" value={String(metrics.helperHintsOpened)} />
        <MetricBox label="Coach Interventions" value={String(metrics.coachInterventions)} />
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
        <button type="button" onClick={() => onDownload("csv")} className="cc-btn" style={{ background: "#6fbf73", color: "#12141b", padding: "10px 16px", fontSize: 13 }}>
          Download Study Row (CSV)
        </button>
        <button type="button" onClick={() => onDownload("json")} className="cc-btn" style={{ background: "#4a90d9", color: "#12141b", padding: "10px 16px", fontSize: 13 }}>
          Download Full Telemetry (JSON)
        </button>
        <button type="button" onClick={onReset} className="cc-btn" style={{ background: "#303442", color: "#f3efe6", padding: "10px 16px", fontSize: 13 }}>
          New Participant Session
        </button>
      </div>
    </section>
  );
}

function MetricBox({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ border: "3px solid #12141b", borderRadius: 10, padding: 10, background: "#1a1c24" }}>
      <div style={{ fontSize: 11, color: "#9aa0ad", fontWeight: 700 }}>{label}</div>
      <div style={{ fontSize: 19, fontWeight: 900, marginTop: 3, color: "#f2c230" }}>{value}</div>
    </div>
  );
}

const cardStyle = {
  background: "#252833",
  border: "4px solid #12141b",
  borderRadius: 16,
  padding: 20,
  boxShadow: "6px 6px 0 #12141b",
} as const;

const inputStyle = {
  padding: "8px 10px",
  border: "3px solid #12141b",
  borderRadius: 8,
  background: "#1a1c24",
  color: "#f3efe6",
  maxWidth: 420,
  fontFamily: "inherit",
} as const;
