export type StudyCondition = "manual" | "automated" | "coach";

export type StudyPhase =
  | "setup"
  | "pre-quiz"
  | "defend"
  | "attack"
  | "review"
  | "post-quiz"
  | "summary";

export type AssetId = "firewall" | "webserver" | "database" | "accounts" | "staff";

export interface CompanyAsset {
  id: AssetId;
  name: string;
  weaknessId: string;
  weaknessLabel: string;
  externalHint: string;
  fixed: boolean;
  disrupted: boolean;
}

export interface DefenceAction {
  id: string;
  assetId: AssetId;
  title: string;
  description: string;
  cost: number;
  kind: "correct" | "harmful" | "wasteful";
  coachFeedback: string;
  automatedReason: string;
}

export interface HelperTip {
  id: string;
  topic: string;
  explanation: string;
  suggestion: string;
}

export interface RivalService {
  id: string;
  port: string;
  banner: string;
  vulnerable: boolean;
  matchingExploitId: string | null;
}

export interface AttackOption {
  id: string;
  title: string;
  description: string;
  cost: number;
  targetServiceId: string;
}

export interface AttackOutcome {
  attempted: boolean;
  exploitId: string | null;
  succeeded: boolean;
  lootCredits: number;
  shieldActive: boolean;
  summary: string;
}

export interface RaidVectorResult {
  assetId: AssetId;
  assetName: string;
  attackName: string;
  blocked: boolean;
  reason: string;
  impact: string;
}

export interface CoachMessage {
  id: string;
  trigger: "mistake" | "breach";
  title: string;
  body: string;
  howToFix: string;
}

export interface ActionLogEntry {
  timestampMs: number;
  elapsedSec: number;
  phase: StudyPhase;
  event: string;
  detail: string;
}

export interface QuizQuestion {
  id: string;
  topic: string;
  prompt: string;
  options: readonly [string, string, string, string];
  correctIndex: number;
}

export interface QuestionnaireItem {
  id: string;
  label: string;
  prompt: string;
  aiOnly?: boolean;
}

export interface GameState {
  participantId: string;
  condition: StudyCondition;
  a2uiDemoEnabled: boolean;
  phase: StudyPhase;
  startedAtMs: number;
  defendStartedAtMs: number | null;
  defendEndedAtMs: number | null;
  budget: number;
  attackCredits: number;
  uptimePercent: number;
  advisoryTriggered: boolean;
  assets: CompanyAsset[];
  appliedActionIds: string[];
  wrongOrHarmfulActionIds: string[];
  helperHintsOpened: number;
  coachMessages: CoachMessage[];
  automatedLog: string[];
  rivalScanned: boolean;
  attackOutcome: AttackOutcome;
  raidReport: RaidVectorResult[];
  preQuizAnswers: Record<string, number>;
  postQuizAnswers: Record<string, number>;
  fixExplanationTarget: string;
  fixExplanationText: string;
  questionnaire: Record<string, number>;
  actionLog: ActionLogEntry[];
}

export interface StudyMetrics {
  defendDurationSec: number;
  weaknessesTotal: number;
  weaknessesFixed: number;
  fixesPerMinute: number;
  wrongOrHarmfulCount: number;
  breachesSuffered: number;
  attackSuccess: boolean;
  preQuizScore: number;
  postQuizScore: number;
  quizGain: number;
  helperHintsOpened: number;
  coachInterventions: number;
}

