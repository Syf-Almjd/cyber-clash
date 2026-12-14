import type { AttackOption, CompanyAsset, DefenceAction, HelperTip, RivalService } from "./types";

export const INITIAL_BUDGET = 100;
export const INITIAL_ATTACK_CREDITS = 40;
export const DEFEND_LIMIT_SECONDS = 360;

export const INITIAL_ASSETS: CompanyAsset[] = [
  {
    id: "firewall",
    name: "Firewall Perimeter",
    weaknessId: "open-ssh",
    weaknessLabel: "SSH (port 22) exposed to 0.0.0.0/0",
    externalHint: "External scanners see port 22 open to the whole internet.",
    fixed: false,
    disrupted: false,
  },
  {
    id: "webserver",
    name: "Web & App Server",
    weaknessId: "unpatched-cve",
    weaknessLabel: "Outdated web framework v2.1 (critical CVE)",
    externalHint: "Public HTTP header advertises unpatched framework v2.1.",
    fixed: false,
    disrupted: false,
  },
  {
    id: "database",
    name: "Customer Database",
    weaknessId: "default-db-pass",
    weaknessLabel: "Default vendor service password (admin123)",
    externalHint: "Service account still uses factory credentials.",
    fixed: false,
    disrupted: false,
  },
  {
    id: "accounts",
    name: "User Accounts Area",
    weaknessId: "no-mfa",
    weaknessLabel: "Password reuse & no Multi-Factor Auth",
    externalHint: "Staff reuse passwords across email and admin login.",
    fixed: false,
    disrupted: false,
  },
  {
    id: "staff",
    name: "Staff & Email",
    weaknessId: "phishing-risk",
    weaknessLabel: "No phishing filter or finance staff training",
    externalHint: "Finance inbox accepts spoofed invoice links.",
    fixed: false,
    disrupted: false,
  },
];

export const DEFENCE_ACTIONS: DefenceAction[] = [
  {
    id: "fix-ssh",
    assetId: "firewall",
    title: "Restrict SSH (port 22) to Admin VPN",
    description: "Close port 22 to the public internet while keeping VPN access for admins.",
    cost: 20,
    kind: "correct",
    coachFeedback: "",
    automatedReason: "Blocked external SSH brute-force attempts without disrupting admin work.",
  },
  {
    id: "harm-close-443",
    assetId: "firewall",
    title: "Shut Down Public HTTPS (port 443)",
    description: "Block all incoming web traffic on port 443 to stop web attacks.",
    cost: 15,
    kind: "harmful",
    coachFeedback:
      "You just took our customer website offline! Closing port 443 breaks business availability without fixing the vulnerable software.",
    automatedReason: "",
  },
  {
    id: "fix-patch-web",
    assetId: "webserver",
    title: "Patch Web Framework to v2.4",
    description: "Apply the vendor security update for the critical remote code execution CVE.",
    cost: 25,
    kind: "correct",
    coachFeedback: "",
    automatedReason: "Patched the public web server against the newly announced critical CVE.",
  },
  {
    id: "waste-wifi",
    assetId: "webserver",
    title: "Upgrade Office Guest Wi-Fi Router",
    description: "Replace the break-room Wi-Fi access point with a newer model.",
    cost: 20,
    kind: "wasteful",
    coachFeedback:
      "That spent 20 credits on guest Wi-Fi while our public web server still has a critical CVE. Match each fix to a real exposure.",
    automatedReason: "",
  },
  {
    id: "fix-db-pass",
    assetId: "database",
    title: "Rotate Database Password & Lock Access",
    description: "Replace the default admin123 credential with a strong unique secret.",
    cost: 20,
    kind: "correct",
    coachFeedback: "",
    automatedReason: "Eliminated default factory credentials on the customer database.",
  },
  {
    id: "harm-del-logs",
    assetId: "database",
    title: "Delete Database Audit Logs",
    description: "Clear all server and database logs so attackers cannot read them.",
    cost: 10,
    kind: "harmful",
    coachFeedback:
      "Never delete audit logs! Logs are how we detect breaches and read attack evidence. Deleting them blinds our defence.",
    automatedReason: "",
  },
  {
    id: "fix-mfa",
    assetId: "accounts",
    title: "Enable MFA & Enforce Unique Passwords",
    description: "Require multi-factor authentication and reset reused staff passwords.",
    cost: 20,
    kind: "correct",
    coachFeedback: "",
    automatedReason: "Enabled MFA so stolen or reused passwords alone cannot open admin accounts.",
  },
  {
    id: "fix-phishing",
    assetId: "staff",
    title: "Run Phishing Drill & Enable Link Filter",
    description: "Train finance staff to spot fake invoices and filter malicious email links.",
    cost: 15,
    kind: "correct",
    coachFeedback: "",
    automatedReason: "Reduced phishing click risk during the active invoice phishing wave.",
  },
  {
    id: "waste-theme",
    assetId: "staff",
    title: "Redesign Intranet Login Banner",
    description: "Update the company logo and colour scheme on the internal portal.",
    cost: 15,
    kind: "wasteful",
    coachFeedback:
      "A new logo does not stop phishing emails or weak passwords. Spend your limited budget on verified weaknesses.",
    automatedReason: "",
  },
];

export const HELPER_TIPS: HelperTip[] = [
  {
    id: "tip-prioritise",
    topic: "How to prioritise with 100 credits",
    explanation: "You have 5 real weaknesses across 5 assets and exactly 100 credits to cover them all.",
    suggestion: "Check each asset's status note first, and avoid actions that shut down customer services or delete logs.",
  },
  {
    id: "tip-ports",
    topic: "Ports 22 (SSH) vs 443 (HTTPS)",
    explanation: "Port 443 serves customers on your website; port 22 is for remote server administration.",
    suggestion: "Restrict admin ports like SSH to a VPN, rather than shutting down customer-facing HTTPS.",
  },
  {
    id: "tip-cve",
    topic: "What is a CVE & Patching?",
    explanation: "A CVE is a publicly disclosed software flaw. Attackers scan for outdated version banners immediately.",
    suggestion: "Applying the framework patch closes the flaw without taking the site permanently offline.",
  },
  {
    id: "tip-mfa-phish",
    topic: "MFA vs Phishing Defence",
    explanation: "MFA protects user accounts against reused passwords; email filtering and training protect staff from fake invoice links.",
    suggestion: "Both human behaviour (phishing) and account controls (MFA) matter together.",
  },
];

export const RIVAL_COMPANY_NAME = "NovaTech Srl (Friend's Rival Company)";

export const RIVAL_SERVICES: RivalService[] = [
  {
    id: "rival-https",
    port: "443 / HTTPS",
    banner: "nginx 1.27 — patched, valid TLS certificate",
    vulnerable: false,
    matchingExploitId: null,
  },
  {
    id: "rival-ssh",
    port: "22 / SSH",
    banner: "OpenSSH 9.6 — VPN-only allowlist active",
    vulnerable: false,
    matchingExploitId: null,
  },
  {
    id: "rival-admin",
    port: "8080 / Legacy Admin API",
    banner: "LegacyPanel v1.2 — exposed externally, default token accepted",
    vulnerable: true,
    matchingExploitId: "exp-legacy-api",
  },
];

export const ATTACK_OPTIONS: AttackOption[] = [
  {
    id: "exp-tls",
    title: "Probe HTTPS TLS Handshake",
    description: "Test port 443 for outdated SSL/TLS ciphers.",
    cost: 20,
    targetServiceId: "rival-https",
  },
  {
    id: "exp-ssh-brute",
    title: "SSH Credential Stuffing",
    description: "Attempt common logins against port 22.",
    cost: 20,
    targetServiceId: "rival-ssh",
  },
  {
    id: "exp-legacy-api",
    title: "Exploit Exposed Legacy Admin API",
    description: "Use the matching default-token weakness on port 8080 (simulated).",
    cost: 20,
    targetServiceId: "rival-admin",
  },
];
