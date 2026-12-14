"use client";
import { useState } from "react";
import { CharacterPortrait } from "../arena/CharacterPortrait";
import type { StudyCondition } from "./use-game";

interface QuizItem {
  id: string;
  topic: string;
  prompt: string;
  options: readonly [string, string, string, string];
}

export function SetupView({
  onStart,
}: {
  onStart: (participantId: string, condition: StudyCondition, a2uiDemo: boolean, skipPreQuiz: boolean) => void;
}) {
  const [participantId, setParticipantId] = useState("P01");
  const [condition, setCondition] = useState<StudyCondition>("coach");
  const [a2uiDemo, setA2uiDemo] = useState(false);

  return (
    <section className="cc-slam" style={cardStyle}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
        <CharacterPortrait who="helper" size={44} />
        <div>
          <h2 style={{ margin: 0, color: "#f2c230" }}>Study Setup &amp; Mission Briefing</h2>
          <div style={{ fontSize: 12, color: "#9aa0ad", fontWeight: 700 }}>
            Same interface across Conditions A, B, and C · 100-credit budget · 6-minute timer
          </div>
        </div>
      </div>

      <p style={{ lineHeight: 1.5, color: "#e2e8f0", margin: "8px 0 16px", fontSize: 14 }}>
        You are the new head of IT at a small company while your friends run rival companies. Defend your 5 IT systems
        within a <strong>100-credit budget</strong>, launch one simulated external attack against a rival, and review
        the asynchronous raid report.
      </p>

      <div style={{ display: "grid", gap: 14 }}>
        <label style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 800, fontSize: 14 }}>
          Anonymous Participant ID
          <input
            type="text"
            value={participantId}
            onChange={(e) => setParticipantId(e.target.value)}
            style={inputStyle}
          />
        </label>

        <fieldset style={{ border: "3px solid #12141b", borderRadius: 12, padding: 12, background: "#1a1c24" }}>
          <legend style={{ fontWeight: 900, padding: "0 8px", color: "#f2c230", fontSize: 12 }}>
            STUDY CONDITION (IDENTICAL INTERFACE)
          </legend>
          {(
            [
              ["manual", "Condition A — Manual (No AI help; player decides everything)"],
              ["automated", "Condition B — Automated (AI executes defence choices; player observes & reviews)"],
              ["coach", "Condition C — Human + AI Coach (Player decides; Pip suggests; The Boss calls out mistakes)"],
            ] as const
          ).map(([value, text]) => (
            <label
              key={value}
              style={{
                display: "flex",
                gap: 10,
                alignItems: "center",
                margin: "6px 0",
                padding: "8px 10px",
                borderRadius: 8,
                background: condition === value ? "#303442" : "transparent",
                border: condition === value ? "2px solid #f2c230" : "2px solid transparent",
                cursor: "pointer",
                fontSize: 14,
              }}
            >
              <input type="radio" name="condition" checked={condition === value} onChange={() => setCondition(value)} />
              <span>{text}</span>
            </label>
          ))}
        </fieldset>

        <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, color: "#9aa0ad" }}>
          <input type="checkbox" checked={a2uiDemo} onChange={(e) => setA2uiDemo(e.target.checked)} />
          <span>Enable A2UI Personalisation Demo (<em>game-design showcase only — leave OFF during study trials</em>)</span>
        </label>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 4 }}>
          <button type="button" onClick={() => onStart(participantId, condition, a2uiDemo, false)} className="cc-btn" style={{ background: "#6fbf73", color: "#12141b", padding: "11px 18px", fontSize: 14 }}>
            ▶ Start Full Study (Pre-Quiz → Round → Post-Quiz)
          </button>
          <button type="button" onClick={() => onStart(participantId, condition, a2uiDemo, true)} className="cc-btn" style={{ background: "#303442", color: "#f3efe6", padding: "11px 18px", fontSize: 14 }}>
            Quick Play (Skip Pre-Quiz)
          </button>
        </div>
      </div>
    </section>
  );
}

export function QuizView({
  title,
  subtitle,
  questions,
  answers,
  onSelect,
  onContinue,
  continueLabel,
}: {
  title: string;
  subtitle: string;
  questions: QuizItem[];
  answers: Record<string, number>;
  onSelect: (questionId: string, index: number) => void;
  onContinue: () => void;
  continueLabel: string;
}) {
  const answeredCount = Object.keys(answers).length;
  const pct = Math.round((answeredCount / questions.length) * 100);

  return (
    <section style={cardStyle}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <h2 style={{ margin: 0, color: "#f2c230" }}>{title}</h2>
        <span style={{ fontWeight: 900, fontSize: 13, color: "#6fbf73" }}>
          {answeredCount}/{questions.length} ANSWERED ({pct}%)
        </span>
      </div>
      <p style={{ color: "#9aa0ad", margin: "6px 0 14px", fontSize: 14 }}>{subtitle}</p>

      <div style={{ height: 10, background: "#14161e", border: "2px solid #12141b", borderRadius: 99, overflow: "hidden", marginBottom: 16 }}>
        <div style={{ width: `${pct}%`, height: "100%", background: "#6fbf73", transition: "width 150ms ease" }} />
      </div>

      <div style={{ display: "grid", gap: 14 }}>
        {questions.map((q, idx) => (
          <fieldset key={q.id} style={{ border: "3px solid #12141b", borderRadius: 12, padding: 12, background: "#1a1c24" }}>
            <legend style={{ fontWeight: 900, fontSize: 11, color: "#12141b", background: "#4fb3d9", padding: "2px 8px", borderRadius: 5, border: "2px solid #12141b" }}>
              Q{idx + 1} · {q.topic.toUpperCase()}
            </legend>
            <p style={{ margin: "6px 0 10px", fontWeight: 700, fontSize: 14 }}>{q.prompt}</p>
            {q.options.map((opt, optIdx) => {
              const picked = answers[q.id] === optIdx;
              return (
                <label
                  key={opt}
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "flex-start",
                    margin: "5px 0",
                    padding: "6px 8px",
                    borderRadius: 8,
                    background: picked ? "#303442" : "transparent",
                    border: picked ? "2px solid #f2c230" : "2px solid transparent",
                    cursor: "pointer",
                    fontSize: 14,
                  }}
                >
                  <input type="radio" name={`${title}-${q.id}`} checked={picked} onChange={() => onSelect(q.id, optIdx)} />
                  <span>{opt}</span>
                </label>
              );
            })}
          </fieldset>
        ))}
      </div>

      <div style={{ marginTop: 18 }}>
        <button type="button" onClick={onContinue} className="cc-btn" style={{ background: "#6fbf73", color: "#12141b", padding: "11px 20px", fontSize: 14 }}>
          {continueLabel}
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

const inputStyle = {
  padding: "6px 10px",
  border: "3px solid #12141b",
  borderRadius: 8,
  background: "#1a1c24",
  color: "#f3efe6",
  fontWeight: 800,
  maxWidth: 160,
} as const;
