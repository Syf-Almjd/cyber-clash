# Red vs Blue Friends — Design Review, Prototype Spec & Build Plan

## 1. Design Review: Gaps and Risks

### Game Design & Learning Risks
- **Asynchronous multiplayer cold-start (solo builder risk):** A live 2–4 player backend with accounts, lobbies, push notifications, and cooldown timers adds major engineering work without directly testing the research question. *Mitigation:* Use a realistic simulated friend ("Rival Co.") for the study prototype; keep true async friend-to-friend sync as a post-study milestone.
- **Random events can confound the study:** If one participant gets a phishing wave and another does not, conditions A, B, and C are no longer comparable. *Mitigation:* In study mode, trigger the same scripted "random" event (e.g., an urgent CVE + phishing wave) at the exact same point for every participant.
- **Wrong or harmful fixes need clear consequences:** To measure "wrong or harmful fixes" objectively, the defence menu must include plausible distractors (e.g., disabling a required customer service, spending budget on a safe asset, or applying the wrong control) that either waste budget or break business uptime.
- **Attack phase balance:** If attacking is too easy or too complex, it can eat into the fixed time limit. Keep the attack phase tightly scoped to 3 steps: external scan → match weakness → launch simulated exploit.
- **A2UI boundary:** A2UI personalisation is a strong game-design idea, but if it activates during the experiment it becomes a confounding variable. Keep the layout strictly identical across Conditions A, B, and C; demonstrate A2UI only in a separate "Game Design Demo" toggle outside the study.

### Research Method Risks
- **Small sample size (4–8 per condition, N = 12–24):** Statistical power will be low. Non-significant p-values will not prove "no difference," and significant ones could be noisy. Report medians, ranges/IQRs, and individual-level patterns honestly as early indications.
- **Condition B (Automated) learning floor:** If the automated AI fixes everything silently, participants in Condition B may spend very little time engaging and score poorly on the fix-explanation question simply from passive watching. Make Condition B show a clear log of what the AI chose and why (briefly), while keeping the human out of the decision loop—matching Level 10 / high-level automation in Parasuraman, Sheridan, and Wickens (2000).
- **Pre/post quiz ceiling effect:** Master's CS students may already know basic password hygiene. Include applied scenario questions (prioritisation under budget, reading attack evidence, firewall/port exposure) so there is room to measure learning gain.
- **Coach prototype reliability:** If an LLM generates live coach text, latency, hallucinations, or inconsistent advice across participants could bias Condition C. *Mitigation:* Use deterministic, rule-based Coach and Helper responses in the study build so every participant in Condition C gets consistent, accurate, zero-latency feedback.

---

## 2. Minimal Playable Prototype Specification

The prototype implements **one complete Defend → Attack → Review round** in the browser, with a switchable study condition selector and an identical UI across all three conditions.

### Scenario ("Small Company IT — Round 1")
- **Assets (5):**
  1. `Firewall Perimeter` (exposed admin port 22/SSH open to the internet)
  2. `Web & App Server` (unpatched critical CVE announced mid-round)
  3. `Customer Database` (weak default service credential)
  4. `User Accounts Area` (no MFA; reused staff passwords)
  5. `Staff & Email` (phishing wave targeting finance staff)
- **Resources:** Fixed **Budget = 100 credits** and **Round Timer = 6 minutes** (360 s) for the Defend phase.
- **Defence Actions (9 total: 5 correct fixes + 4 wrong/harmful distractors):**
  - Correct fixes match the 5 real weaknesses (each costs 15–25 credits, total 100 credits if all 5 are chosen).
  - Distractors include harmful actions (e.g., *Shut down public web port 443* — breaks business uptime; *Delete database logs* — blinds monitoring) and wasteful actions (e.g., *Upgrade office Wi-Fi router* when no Wi-Fi threat exists).
- **Scripted Event:** At 30 seconds into Defend (or after 1st action), a **Breaking Advisory** fires: *"New CVE on Web Server + Phishing wave reported"* (identical for every participant).
- **Attack Phase (External View):** Player views a rival friend's company (`NovaTech Srl`) *only from the outside* (external scan reveals 3 services, 1 of which has an exposed weakness). Player spends 20 attack credits to scan, pick a matching simulated exploit, and launch it. A 24-hour simulated cooldown shield activates on the rival afterwards.
- **Review Phase (Async Attack Report):** An automated rival raid resolves against the player's current defences. The report shows each attempted vector, whether it was blocked or succeeded, what was lost, and *why*.

### Three Switchable Study Conditions (Same Interface)
| Condition | Defence Control | AI Helper (Always-On) | AI Coach ("The Boss") |
|---|---|---|---|
| **A — Manual** | Player chooses all actions | Hidden (disabled) | Hidden (disabled) |
| **B — Automated** | AI automatically applies optimal defence actions step-by-step while player watches | Hidden (disabled) | Hidden (disabled) |
| **C — Human + AI Coach** | Player chooses all actions | Available on demand: explains terms & suggests options without clicking for the player | Triggers *only* when the player makes a wrong/harmful fix or suffers a breach in Review; explains what went wrong and how to fix it |

*(Optional Game-Design Suggestion, kept outside the study: an **A2UI Preview** mode that adapts dashboard density/hints using a fixed safe component set.)*

### Study Data Logged (Exportable as JSON & CSV)
Every session records:
- `participantId`, `condition` (`manual` | `automated` | `coach`), `startedAt`, `completedAt`
- `defendDurationSec` (elapsed seconds in Defend phase)
- `weaknessesTotal` (5), `weaknessesFixed` (0–5), `fixesPerMinute` (`weaknessesFixed / (defendDurationSec / 60)`)
- `wrongOrHarmfulFixes` (count + list of action IDs & timestamps)
- `helperHintsOpened` (count, Condition C), `coachInterventions` (count, Condition C)
- `attackSuccess` (boolean), `breachesSuffered` (count in async report)
- `preQuizScore` (0–10), `postQuizScore` (0–10), `quizGain` (`post - pre`)
- `fixExplanationTarget` (which fix was asked about) and `fixExplanationText` (free text for rubric grading)
- `questionnaire` (workload, mental demand, time pressure, trust in AI, sense of control, perceived usefulness — 1–7 scale)
- `actionLog` (timestamped event array of every click, hint, coach trigger, and phase change)

---

## 3. Step-by-Step Build Plan (Browser Prototype, Free Tools)

1. **Stack (100% free, laptop + phone responsive):**
   - **Next.js + React + TypeScript** (already in `web` in this repository), plain CSS / inline responsive styles (zero paid libraries).
   - **Deterministic client-side engine** (`web/lib/game/`) for scenario state, attack resolution, AI Helper/Coach rules, quiz, questionnaire, and CSV/JSON export.
   - **Free hosting:** Deploy `web` to **Vercel** (Hobby free tier) or **Netlify** (free tier). Data export downloads a local CSV/JSON file per participant (or can optionally post to a free Google Form / Supabase free tier if you want central collection).
2. **Build Step 1 — Domain & Simulation Engine (`web/lib/game/`):**
   - Define assets, weaknesses, defence actions (correct vs. wrong/harmful), rival external scan target, scripted event, and attack resolution rules.
   - Write unit tests verifying attack resolution, budget limits, fixes/minute calculation, and coach trigger rules.
3. **Build Step 2 — Study Instruments (`web/lib/game/study-data.ts`):**
   - Add the 10-question Pre/Post Security Quiz and the 6-item Workload & Trust questionnaire.
   - Add JSON and CSV telemetry serializers.
4. **Build Step 3 — View-Model & UI (`web/features/game/` & `web/app/play/`):**
   - Build `use-game.ts` managing study phases: Setup/Briefing → Pre-Quiz → Defend → Attack → Review & Explanation → Post-Quiz & Questionnaire → Export Summary.
   - Build responsive, accessible views that keep the exact same layout across Conditions A, B, and C.
5. **Build Step 4 — Pilot Test & Deploy:**
   - Run 1–2 dry-run sessions on both laptop and phone to verify readability, timer pacing, and CSV export.
   - Push to GitHub and connect to Vercel/Netlify for a free HTTPS link to share with classmates.

