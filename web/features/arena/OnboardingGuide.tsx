"use client";
import { useState } from "react";
import { CardIcon } from "./CardIcon";
import { CharacterPortrait } from "./CharacterPortrait";
import { C, FONT, MONO } from "./theme";
import type { CardId } from "./use-arena";

interface Slide {
  step: string;
  title: string;
  who: "helper" | "boss";
  card: CardId;
  command: string;
  body: string;
  tip: string;
}

const SLIDES: Slide[] = [
  {
    step: "1 / 5 · RECON",
    title: "Scan before you strike",
    who: "helper",
    card: "port-drones",
    command: "$ nmap -sV 203.0.113.10",
    body: "Every tower is a host with an IP. Red's weak service is hidden (???) until your scan drones reach it.",
    tip: "Click any tower to fill in its IP.",
  },
  {
    step: "2 / 5 · EXPLOIT",
    title: "Match the weakness",
    who: "helper",
    card: "sqli-breaker",
    command: "$ sqlmap -u 203.0.113.20",
    body: "Hit a host with the attack it's weak to for 1.75× damage. The core (203.0.113.5) is only reachable once an outer host falls.",
    tip: "Take the core for an instant 3-star win.",
  },
  {
    step: "3 / 5 · DEFEND",
    title: "Read the IDS, block the source",
    who: "boss",
    card: "firewall-turret",
    command: "$ iptables -A INPUT -s 203.0.113.10 -j DROP",
    body: "Every Red attack shows up in your IDS as source → your host. Drop the source, or patch your host to keep only a weakness Red isn't using.",
    tip: "patch 10.0.0.10 --accept phish",
  },
  {
    step: "4 / 5 · CO-OP AI",
    title: "Pip suggests, you decide",
    who: "helper",
    card: "zeroday-strike",
    command: "$ ai what should I do",
    body: "In Co-op Coach mode, Pip suggests a move (press Tab to load it) and The Boss calls out mistakes.",
    tip: "↑ repeats a command · Tab completes IPs.",
  },
  {
    step: "5 / 5 · TRUST",
    title: "Your AI can be hacked too",
    who: "boss",
    card: "firewall-turret",
    command: "$ ai --reset",
    body: "Red can hide instructions for your AI inside its traffic. That's prompt injection. If a tip tells you to block your own host, it's poisoned. Check where it came from.",
    tip: "Every tip shows its source. Logs are attacker data.",
  },
];

export function OnboardingGuide({
  onClose,
  onPlayNow,
}: {
  onClose: () => void;
  onPlayNow: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const s = SLIDES[idx];
  const isLast = idx === SLIDES.length - 1;

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(14, 16, 22, 0.88)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 60, fontFamily: FONT }}>
      <div key={idx} className="cc-slam" style={{ background: C.surface, border: `1px solid ${C.line}`, borderRadius: 20, padding: 24, width: "100%", maxWidth: 500 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <span style={{ color: C.yellow, fontSize: 11, fontWeight: 800, letterSpacing: 1.2 }}>
            {s.step}
          </span>
          <button type="button" onClick={onClose} className="cc-icon-btn" style={{ width: "auto", padding: "0 12px", fontSize: 12 }}>
            Skip
          </button>
        </div>

        <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 14 }}>
          <CharacterPortrait who={s.who} size={56} />
          <div style={{ flex: 1, textAlign: "left" }}>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: C.text }}>{s.title}</h2>
            <code style={{ display: "inline-block", marginTop: 6, fontFamily: MONO, fontSize: 13, background: "#101219", color: C.green, border: `1px solid ${C.line}`, borderRadius: 8, padding: "5px 10px" }}>
              {s.command}
            </code>
          </div>
          <div style={{ background: C.bg, border: `1px solid ${C.line}`, borderRadius: 14, padding: 8 }}>
            <CardIcon id={s.card} size={46} />
          </div>
        </div>

        <p style={{ margin: "0 0 10px", fontSize: 14.5, lineHeight: 1.55, color: "#d6d8de", textAlign: "left" }}>
          {s.body}
        </p>

        <div style={{ fontSize: 12.5, color: C.dim, textAlign: "left", marginBottom: 20 }}>
          {s.tip}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div style={{ display: "flex", gap: 6 }}>
            {SLIDES.map((sl, i) => (
              <button
                key={sl.step}
                type="button"
                onClick={() => setIdx(i)}
                aria-label={`Go to step ${i + 1}`}
                style={{ width: i === idx ? 20 : 8, height: 8, borderRadius: 99, border: "none", background: i === idx ? C.yellow : C.line, cursor: "pointer", padding: 0, transition: "width 150ms ease" }}
              />
            ))}
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            {idx > 0 && (
              <button type="button" onClick={() => setIdx((n) => n - 1)} className="cc-btn" style={{ background: C.panel2, color: C.text, padding: "8px 14px", fontSize: 13, borderBottomWidth: 4 }}>
                BACK
              </button>
            )}
            {isLast ? (
              <button type="button" onClick={onPlayNow} className="cc-btn" style={{ background: C.green, color: C.ink, padding: "8px 18px", fontSize: 14, borderBottomWidth: 4 }}>
                ▶ START BATTLE
              </button>
            ) : (
              <button type="button" onClick={() => setIdx((n) => n + 1)} className="cc-btn" style={{ background: C.yellow, color: C.ink, padding: "8px 18px", fontSize: 13, borderBottomWidth: 4 }}>
                NEXT →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

