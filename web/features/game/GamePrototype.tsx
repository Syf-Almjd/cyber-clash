"use client";
import Link from "next/link";
import { AttackView } from "./AttackView";
import { DefendView } from "./DefendView";
import { QuestionnaireSection, ReviewView, SummaryView } from "./ReviewAndSummaryView";
import { QuizView, SetupView } from "./SetupAndQuizView";
import { useGame } from "./use-game";

const PHASE_LABELS: Record<string, string> = {
  setup: "1. Setup",
  "pre-quiz": "2. Pre-Quiz",
  defend: "3. Defend",
  attack: "4. Attack",
  review: "5. Review",
  "post-quiz": "6. Post-Quiz",
  summary: "7. Export",
};

export function GamePrototype() {
  const g = useGame();

  return (
    <main style={{ maxWidth: 920, margin: "0 auto", padding: "18px 16px 48px" }}>
      <header style={{ marginBottom: 18, background: "#252833", border: "4px solid #12141b", borderRadius: 16, padding: "14px 16px", boxShadow: "6px 6px 0 #12141b" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <div style={{ display: "inline-block", background: "#e5533d", color: "#f3efe6", border: "2px solid #12141b", borderRadius: 5, padding: "1px 8px", fontSize: 10, fontWeight: 900, letterSpacing: 1 }}>
              UNIVERSITY STUDY PROTOCOL
            </div>
            <h1 style={{ margin: "4px 0 0", fontSize: 28, color: "#f2c230", textShadow: "3px 3px 0 #12141b" }}>
              RED VS BLUE FRIENDS
            </h1>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 12, fontWeight: 900, color: "#12141b", background: "#6fbf73", padding: "5px 10px", borderRadius: 8, border: "2px solid #12141b" }}>
              {g.state.phase === "setup" ? "SAFE SIMULATION" : `${g.state.condition.toUpperCase()} · ${g.state.participantId}`}
            </span>
            <Link href="/" className="cc-btn" style={{ background: "#4a90d9", color: "#12141b", padding: "6px 12px", fontSize: 12, borderBottomWidth: 4, textDecoration: "none" }}>
              ← LIVE ARENA
            </Link>
          </div>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
          {Object.entries(PHASE_LABELS).map(([key, label]) => {
            const active = g.state.phase === key;
            return (
              <span
                key={key}
                style={{
                  fontSize: 11,
                  padding: "4px 9px",
                  borderRadius: 7,
                  border: "2px solid #12141b",
                  background: active ? "#f2c230" : "#1a1c24",
                  color: active ? "#12141b" : "#9aa0ad",
                  fontWeight: 900,
                }}
              >
                {label}
              </span>
            );
          })}
        </div>
      </header>

      {g.state.phase === "setup" && <SetupView onStart={g.startSession} />}

      {g.state.phase === "pre-quiz" && (
        <QuizView
          title="Pre-Game Security Quiz"
          subtitle="Answer all 10 questions before starting the round. No feedback is shown until the end."
          questions={g.quizQuestions}
          answers={g.state.preQuizAnswers}
          onSelect={(qId, idx) => g.setQuizAnswer("pre", qId, idx)}
          onContinue={g.beginDefend}
          continueLabel="Submit Pre-Quiz → Start Defend Phase"
        />
      )}

      {g.state.phase === "defend" && (
        <DefendView
          state={g.state}
          secondsLeft={g.secondsLeft}
          helperOpen={g.helperOpen}
          actions={g.defenceActions}
          helperTips={g.helperTips}
          onChooseDefence={g.chooseDefence}
          onStepAutomated={g.stepAutomatedDefence}
          onToggleHelper={g.toggleHelper}
          onFinishDefend={g.finishDefend}
        />
      )}

      {g.state.phase === "attack" && (
        <AttackView
          state={g.state}
          rivalName={g.rivalCompanyName}
          rivalServices={g.rivalServices}
          attackOptions={g.attackOptions}
          onScanRival={g.scanRival}
          onLaunchAttack={g.launchAttack}
          onGoToReview={g.goToReview}
        />
      )}

      {g.state.phase === "review" && (
        <ReviewView state={g.state} onSetExplanation={g.setExplanation} onContinue={g.goToPostQuiz} />
      )}

      {g.state.phase === "post-quiz" && (
        <>
          <QuizView
            title="Post-Game Security Quiz"
            subtitle="Complete the same 10 questions to measure learning gain after the round."
            questions={g.quizQuestions}
            answers={g.state.postQuizAnswers}
            onSelect={(qId, idx) => g.setQuizAnswer("post", qId, idx)}
            onContinue={g.finishStudy}
            continueLabel="Skip Survey & Go to Export"
          />
          <QuestionnaireSection
            condition={g.state.condition}
            items={g.questionnaireItems}
            values={g.state.questionnaire}
            onChange={g.setQuestionnaireScore}
            onFinish={g.finishStudy}
          />
        </>
      )}

      {g.state.phase === "summary" && (
        <SummaryView state={g.state} metrics={g.metrics} onDownload={g.downloadFile} onReset={g.reset} />
      )}
    </main>
  );
}
