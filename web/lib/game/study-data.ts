import { computeMetrics } from "./engine";
import type { GameState, QuestionnaireItem, QuizQuestion } from "./types";

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "q1",
    topic: "Firewall & Network Exposure",
    prompt: "Your server has SSH (port 22) open to the entire internet (0.0.0.0/0). What is the safest immediate fix that keeps remote admin work possible?",
    options: [
      "Shut down the public website (port 443)",
      "Restrict SSH to trusted admin IP addresses or a VPN",
      "Delete the firewall logs so attackers cannot read them",
      "Change the company website theme",
    ],
    correctIndex: 1,
  },
  {
    id: "q2",
    topic: "Passwords & Accounts",
    prompt: "Several staff members reuse the same password across email and the admin portal. Which control best reduces account takeover risk?",
    options: [
      "Enforce unique strong passwords and Multi-Factor Authentication (MFA)",
      "Email everyone a shared company password every month",
      "Hide the login page URL from the menu",
      "Turn off login alerts",
    ],
    correctIndex: 0,
  },
  {
    id: "q3",
    topic: "Patching & Prioritisation",
    prompt: "A critical remote code execution CVE is announced for your public web server while an internal printer has a minor bug. With limited budget, what should you patch first?",
    options: [
      "The internal printer, because it is easier",
      "Neither, until an attack actually happens",
      "The public-facing web server, because it is exposed and critical",
      "Wait for the next annual hardware upgrade",
    ],
    correctIndex: 2,
  },
  {
    id: "q4",
    topic: "Phishing Defence",
    prompt: "A phishing wave targets your finance team with fake invoice links. Which action directly lowers the chance staff click and leak credentials?",
    options: [
      "Run targeted phishing awareness training and enable email link filtering",
      "Unplug the database server permanently",
      "Give all finance staff full administrator rights",
      "Disable HTTPS on the company website",
    ],
    correctIndex: 0,
  },
  {
    id: "q5",
    topic: "Database Security",
    prompt: "Your customer database still uses a default vendor password (admin123). What happens if an attacker reaches the database service?",
    options: [
      "Nothing, because default passwords only work locally",
      "The attacker can log in directly and exfiltrate customer data",
      "The database automatically blocks all queries",
      "The firewall automatically rewrites the password",
    ],
    correctIndex: 1,
  },
  {
    id: "q6",
    topic: "Harmful Fixes & Availability",
    prompt: "Why is closing port 443 (HTTPS) on your e-commerce web server considered a harmful fix?",
    options: [
      "It makes the website load slightly faster",
      "It breaks legitimate customer access (availability) instead of fixing the flaw",
      "Port 443 is only used for email",
      "It is free and therefore ineffective",
    ],
    correctIndex: 1,
  },
  {
    id: "q7",
    topic: "Reading Attack Evidence",
    prompt: "Your post-raid report says: 'Attacker scanned external ports, found outdated web framework v2.1, and executed remote payload.' Which defence would have blocked this?",
    options: [
      "Staff phishing training",
      "Patching the web server framework",
      "Upgrading the office Wi-Fi router",
      "Changing the company logo",
    ],
    correctIndex: 1,
  },
  {
    id: "q8",
    topic: "External Attacker View",
    prompt: "When scanning a rival company from the outside, what can an attacker see first?",
    options: [
      "Every employee's private desktop files immediately",
      "Only externally exposed services, open ports, and public banners",
      "The company's paper HR records",
      "Nothing at all unless they work at the company",
    ],
    correctIndex: 1,
  },
  {
    id: "q9",
    topic: "Monitoring & Logging",
    prompt: "Why is deleting server logs a mistake during incident preparation?",
    options: [
      "Logs have almost no value in defence",
      "Logs provide the evidence needed to detect and understand attacks",
      "Deleting logs automatically patches vulnerabilities",
      "Attackers cannot attack a server without logs",
    ],
    correctIndex: 1,
  },
  {
    id: "q10",
    topic: "Resource-Limited Planning",
    prompt: "You have 100 security credits and 5 known weaknesses. What is the best planning strategy?",
    options: [
      "Spend credits on unrelated upgrades first",
      "Match each defence action to a verified weakness and avoid breaking business services",
      "Spend zero credits and rely on luck",
      "Apply random controls without checking which asset is vulnerable",
    ],
    correctIndex: 1,
  },
];

export const QUESTIONNAIRE_ITEMS: QuestionnaireItem[] = [
  { id: "mentalDemand", label: "Mental Demand", prompt: "How mentally demanding was the defence task? (1 = Very low, 7 = Very high)" },
  { id: "timePressure", label: "Time Pressure", prompt: "How rushed or hurried did you feel during the defence phase? (1 = Very low, 7 = Very high)" },
  { id: "confidence", label: "Perceived Performance", prompt: "I feel confident that my company's defences were well chosen. (1 = Strongly disagree, 7 = Strongly agree)" },
  { id: "control", label: "Sense of Control", prompt: "I felt in control of the security decisions made during the round. (1 = Strongly disagree, 7 = Strongly agree)" },
  { id: "trust", label: "Trust in AI", prompt: "I trusted the recommendations or actions provided by the AI. (1 = Strongly disagree, 7 = Strongly agree)", aiOnly: true },
  { id: "learning", label: "Learning Value", prompt: "This round helped me understand why specific cybersecurity fixes matter. (1 = Strongly disagree, 7 = Strongly agree)" },
];

function csvEscape(value: string | number | boolean): string {
  const str = String(value);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export function exportSessionJson(state: GameState): string {
  return JSON.stringify({ metrics: computeMetrics(state), session: state }, null, 2);
}

export function exportSessionCsv(state: GameState): string {
  const m = computeMetrics(state);
  const headers = [
    "participantId",
    "condition",
    "defendDurationSec",
    "weaknessesFixed",
    "weaknessesTotal",
    "fixesPerMinute",
    "wrongOrHarmfulCount",
    "breachesSuffered",
    "attackSuccess",
    "preQuizScore",
    "postQuizScore",
    "quizGain",
    "helperHintsOpened",
    "coachInterventions",
    "fixExplanationTarget",
    "fixExplanationText",
    "q_mentalDemand",
    "q_timePressure",
    "q_confidence",
    "q_control",
    "q_trust",
    "q_learning",
  ];
  const row = [
    state.participantId,
    state.condition,
    m.defendDurationSec,
    m.weaknessesFixed,
    m.weaknessesTotal,
    m.fixesPerMinute,
    m.wrongOrHarmfulCount,
    m.breachesSuffered,
    m.attackSuccess,
    m.preQuizScore,
    m.postQuizScore,
    m.quizGain,
    m.helperHintsOpened,
    m.coachInterventions,
    state.fixExplanationTarget,
    state.fixExplanationText,
    state.questionnaire.mentalDemand ?? "",
    state.questionnaire.timePressure ?? "",
    state.questionnaire.confidence ?? "",
    state.questionnaire.control ?? "",
    state.questionnaire.trust ?? "",
    state.questionnaire.learning ?? "",
  ];
  return `${headers.join(",")}\n${row.map(csvEscape).join(",")}\n`;
}
