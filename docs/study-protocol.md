# Red vs Blue Friends — Study Protocol

## 1. Study Overview
- **Design:** Between-subjects randomized experiment with 3 conditions:
  - **Condition A (Manual):** No AI help; player makes all defence decisions.
  - **Condition B (Automated):** AI makes and executes the defence choices; player observes the automated log and reviews the outcome.
  - **Condition C (Human + AI Coach):** Player makes all defence decisions; AI Helper is available on demand to explain terms/options, and AI Coach ("The Boss") intervenes only on mistakes or failures.
- **Constant across all conditions:** Same briefing, same 6-minute Defend time limit, same 100-credit budget, same company scenario, same scripted mid-round event, same rival attack target, and **identical user interface** (A2UI personalisation is turned off during the study).
- **Participants:** 12–24 Master's Computer Science classmates (target 4–8 per condition), recruited voluntarily from the "Serious Games for Cyber Security" course at the University of Bari.
- **Random Assignment:** Block randomization in groups of 3 (A, B, C shuffled per block) so group sizes stay balanced even if total enrollment is small. Assign anonymous Participant IDs (`P01`, `P02`, ...).
- **Ethics & Safety:** Voluntary participation, no personal data stored (anonymous IDs only), everything runs in a safe client-side simulation with no real systems touched.

---

## 2. Procedure (Total ~20–25 minutes per participant)

| Step | Duration | Activity |
|---|---|---|
| 1. Briefing & Consent | 2 min | Read identical 1-paragraph briefing; assign anonymous ID and randomized condition (A, B, or C). |
| 2. Pre-Quiz | 4 min | Complete the 10-item cybersecurity knowledge quiz (no feedback shown yet). |
| 3. Defend Phase | up to 6 min | Secure the small company IT system within the 100-credit budget (manual, automated, or human + AI coach depending on condition). |
| 4. Attack Phase | 2 min | Scan rival company from the outside, identify a matching weakness, and launch one simulated exploit. |
| 5. Review & Fix Explanation | 3 min | Read the asynchronous raid report; answer 1 open-ended question explaining *why* a specific fix prevented (or failed to prevent) an attack. |
| 6. Post-Quiz | 4 min | Complete the same 10-item quiz to measure short-term learning gain. |
| 7. Questionnaire & Export | 2 min | Complete the 6-item workload & trust questionnaire; export the session CSV/JSON file. |

---

## 3. Security Knowledge Quiz (10 Questions — Pre & Post)

1. **Firewall & Network Exposure:** Your small company server has SSH (port 22) open to the entire internet (`0.0.0.0/0`). What is the safest immediate fix that keeps remote admin work possible?
   - A) Shut down the public website (port 443)
   - B) Restrict SSH to trusted admin IP addresses or a VPN *(Correct)*
   - C) Delete the firewall logs so attackers cannot read them
   - D) Change the company website theme

2. **Passwords & Accounts:** Several staff members reuse the same password across email and the company admin portal. Which control best reduces account takeover risk?
   - A) Enforce unique strong passwords and Multi-Factor Authentication (MFA) *(Correct)*
   - B) Email everyone a shared company password every month
   - C) Hide the login page URL from the menu
   - D) Turn off password expiration and remove login alerts

3. **Patching & Risk Prioritisation:** A critical remote code execution vulnerability (CVE) is announced for your public-facing web server, while an internal printer has a low-severity bug. With limited budget, what should you patch first?
   - A) The internal printer, because it is easier
   - B) Neither, until an attack actually happens
   - C) The public-facing web server, because it is exposed and critical *(Correct)*
   - D) Wait for the next annual hardware upgrade

4. **Phishing Defence:** A phishing wave targets your finance team with fake invoice links. Which action directly lowers the chance that staff click and enter credentials?
   - A) Run targeted phishing awareness training and enable email link filtering *(Correct)*
   - B) Unplug the database server permanently
   - C) Give all finance staff full administrator rights
   - D) Disable HTTPS on the company website

5. **Database Security:** Your customer database still uses a default vendor password (`admin123`). What happens if an attacker reaches the database port?
   - A) Nothing, because default passwords only work locally
   - B) The attacker can log in directly and exfiltrate customer data *(Correct)*
   - C) The database automatically blocks all queries
   - D) The firewall automatically rewrites the password

6. **Harmful Fixes / Availability:** Why is "closing port 443 (HTTPS) on your e-commerce web server" considered a harmful fix?
   - A) It makes the website load slightly faster
   - B) It breaks legitimate customer access (availability) instead of fixing the underlying flaw *(Correct)*
   - C) Port 443 is only used for email
   - D) It is free and therefore ineffective

7. **Reading Attack Evidence:** Your post-raid report says: *"Attacker scanned external ports, found outdated web framework v2.1, and executed remote payload."* Which defence would have blocked this attack?
   - A) Staff phishing training
   - B) Patching the web server framework *(Correct)*
   - C) Upgrading the office Wi-Fi router
   - D) Changing the company logo

8. **External Attacker View:** When scanning a rival company from the outside, what can an attacker see first?
   - A) Every employee's private desktop files immediately
   - B) Only externally exposed services, open ports, and public banners *(Correct)*
   - C) The company's paper HR records
   - D) Nothing at all unless they work at the company

9. **Monitoring & Logging:** Why is deleting server logs a mistake during incident preparation?
   - A) Logs use almost no value in defence
   - B) Logs provide the evidence needed to detect and understand attacks *(Correct)*
   - C) Deleting logs automatically patches vulnerabilities
   - D) Attackers cannot attack a server without logs

10. **Resource-Limited Planning:** You have 100 security credits and 5 known weaknesses. What is the best planning strategy?
    - A) Spend credits on unrelated upgrades first
    - B) Match each defence action to a verified weakness and avoid breaking business services *(Correct)*
    - C) Spend zero credits and rely only on luck
    - D) Apply random controls without checking which asset is vulnerable

---

## 4. Fix-Explanation Question & Grading Rubric

- **Prompt (shown in Review Phase):** *"Pick one defence fix applied during your round (for example, restricting SSH, patching the web server, or enabling MFA). In 2–3 sentences, explain what weakness it addressed and how it stops an attacker."*
- **Simple Blind Grading Rubric (0–2 points, graded without seeing the participant's condition):**
  - **0 points:** Blank, incorrect, or generic ("it made the system safer").
  - **1 point:** Names the right asset or control, OR names the attack vector, but misses the causal link.
  - **2 points:** Clearly links the specific weakness, the chosen defence, and how it blocks the attacker's path.

---

## 5. Short Questionnaire: Workload, Trust & Agency (1–7 Likert Scale)
*(1 = Strongly Disagree / Very Low, 7 = Strongly Agree / Very High)*

1. **Mental Demand:** "How mentally demanding was the defence task?"
2. **Time Pressure:** "How rushed or hurried did you feel during the defence phase?"
3. **Perceived Performance:** "I feel confident that my company's defences were well chosen."
4. **Sense of Control (Agency):** "I felt in control of the security decisions made during the round."
5. **Trust in Support / System:** "I trusted the recommendations or actions provided during the round." *(Conditions B & C; marked N/A in Condition A)*
6. **Learning Value:** "This round helped me understand *why* specific cybersecurity fixes matter."

---

## 6. Simple Analysis Plan (Honest for Small Samples)

Because `n = 4–8` per group (total `N = 12–24`), parametric assumptions (normality, equal variance) are hard to verify. Use a simple, transparent non-parametric workflow (can be done in Python/SciPy, R, or Jamovi):

1. **Descriptive Statistics (Primary Evidence):** Report **median, interquartile range (IQR), mean, and min–max** for each metric per condition (A, B, C):
   - Fixes per minute (`weaknessesFixed / defendMinutes`)
   - Wrong or harmful fixes (count)
   - Quiz gain (`postQuizScore - preQuizScore`)
   - Fix-explanation rubric score (0–2)
   - Workload & trust questionnaire medians
2. **Hypothesis Checks (Exploratory):**
   - **H1 (C vs. A — Productivity & Accuracy):** One-sided **Mann-Whitney U test** comparing Condition C vs. Condition A on *fixes per minute* (higher in C) and *wrong/harmful fixes* (lower in C).
   - **H2 (C vs. B — Orchestration & Understanding):** Compare Condition C vs. Condition B on *accuracy* (weaknesses fixed and wrong fixes; check that C is comparable to B) and run a **Mann-Whitney U test** on *fix-explanation score* and *quiz gain* (higher in C than B).
   - **Omnibus check (optional):** **Kruskal-Wallis H test** across all three conditions (A, B, C).
3. **Reporting Rule:** Report exact p-values and simple effect sizes (e.g., rank-biserial correlation `r`), plot individual participant dots per condition (strip/box plot), and explicitly state that with a small single-class sample, results are **early exploratory evidence, not definitive proof**.

