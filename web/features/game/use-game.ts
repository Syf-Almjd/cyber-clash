"use client";
import { useEffect, useState } from "react";
import {
  applyDefenceAction,
  computeMetrics,
  createInitialGameState,
  resolveIncomingRaid,
  resolveRivalAttack,
  runNextAutomatedAction,
} from "@/lib/game/engine";
import {
  ATTACK_OPTIONS,
  DEFENCE_ACTIONS,
  DEFEND_LIMIT_SECONDS,
  HELPER_TIPS,
  RIVAL_COMPANY_NAME,
  RIVAL_SERVICES,
} from "@/lib/game/scenario";
import {
  exportSessionCsv,
  exportSessionJson,
  QUESTIONNAIRE_ITEMS,
  QUIZ_QUESTIONS,
} from "@/lib/game/study-data";
import type { GameState, StudyCondition, StudyMetrics, StudyPhase } from "@/lib/game/types";

export type { GameState, StudyCondition, StudyMetrics, StudyPhase };

export function useGame() {
  const [state, setState] = useState<GameState>(() => createInitialGameState("P01", "coach"));
  const [secondsLeft, setSecondsLeft] = useState(DEFEND_LIMIT_SECONDS);
  const [helperOpen, setHelperOpen] = useState(false);

  useEffect(() => {
    if (state.phase !== "defend") return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [state.phase]);

  function startSession(participantId: string, condition: StudyCondition, a2uiDemo: boolean, skipPreQuiz: boolean) {
    const now = Date.now();
    const fresh = createInitialGameState(participantId.trim() || "P01", condition, now);
    fresh.a2uiDemoEnabled = a2uiDemo;
    if (skipPreQuiz) {
      fresh.phase = "defend";
      fresh.defendStartedAtMs = now;
    } else {
      fresh.phase = "pre-quiz";
    }
    setSecondsLeft(DEFEND_LIMIT_SECONDS);
    setHelperOpen(false);
    setState(fresh);
  }

  function setQuizAnswer(kind: "pre" | "post", questionId: string, optionIndex: number) {
    setState((s) =>
      kind === "pre"
        ? { ...s, preQuizAnswers: { ...s.preQuizAnswers, [questionId]: optionIndex } }
        : { ...s, postQuizAnswers: { ...s.postQuizAnswers, [questionId]: optionIndex } },
    );
  }

  function beginDefend() {
    const now = Date.now();
    setSecondsLeft(DEFEND_LIMIT_SECONDS);
    setState((s) => ({ ...s, phase: "defend", defendStartedAtMs: now }));
  }

  function chooseDefence(actionId: string) {
    setState((s) => applyDefenceAction(s, actionId, Date.now()));
  }

  function stepAutomatedDefence() {
    setState((s) => runNextAutomatedAction(s, Date.now()));
  }

  function toggleHelper() {
    setHelperOpen((open) => {
      if (!open) {
        setState((s) => ({ ...s, helperHintsOpened: s.helperHintsOpened + 1 }));
      }
      return !open;
    });
  }

  function finishDefend() {
    const now = Date.now();
    setHelperOpen(false);
    setState((s) => ({ ...s, phase: "attack", defendEndedAtMs: now }));
  }

  function scanRival() {
    setState((s) => ({ ...s, rivalScanned: true }));
  }

  function launchAttack(exploitId: string) {
    setState((s) => resolveRivalAttack(s, exploitId, Date.now()));
  }

  function goToReview() {
    setState((s) => {
      const withRaid = s.raidReport.length ? s : resolveIncomingRaid(s, Date.now());
      return { ...withRaid, phase: "review" };
    });
  }

  function setExplanation(target: string, text: string) {
    setState((s) => ({ ...s, fixExplanationTarget: target, fixExplanationText: text }));
  }

  function goToPostQuiz() {
    setState((s) => ({ ...s, phase: "post-quiz" }));
  }

  function setQuestionnaireScore(itemId: string, value: number) {
    setState((s) => ({ ...s, questionnaire: { ...s.questionnaire, [itemId]: value } }));
  }

  function finishStudy() {
    setState((s) => ({ ...s, phase: "summary" }));
  }

  function reset() {
    setSecondsLeft(DEFEND_LIMIT_SECONDS);
    setHelperOpen(false);
    setState(createInitialGameState("P01", "coach"));
  }

  function downloadFile(format: "csv" | "json") {
    const content = format === "csv" ? exportSessionCsv(state) : exportSessionJson(state);
    const mime = format === "csv" ? "text/csv;charset=utf-8" : "application/json;charset=utf-8";
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `red-vs-blue-${state.participantId}-${state.condition}.${format}`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return {
    state,
    secondsLeft,
    helperOpen,
    metrics: computeMetrics(state),
    defenceActions: DEFENCE_ACTIONS,
    helperTips: HELPER_TIPS,
    rivalCompanyName: RIVAL_COMPANY_NAME,
    rivalServices: RIVAL_SERVICES,
    attackOptions: ATTACK_OPTIONS,
    quizQuestions: QUIZ_QUESTIONS,
    questionnaireItems: QUESTIONNAIRE_ITEMS,
    startSession,
    setQuizAnswer,
    beginDefend,
    chooseDefence,
    stepAutomatedDefence,
    toggleHelper,
    finishDefend,
    scanRival,
    launchAttack,
    goToReview,
    setExplanation,
    goToPostQuiz,
    setQuestionnaireScore,
    finishStudy,
    reset,
    downloadFile,
  };
}

