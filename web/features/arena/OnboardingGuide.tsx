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
    step: "1 / 4 · RECON",
    title: "SCAN BEFORE YOU STRIKE",
    who: "helper",
    card: "port-drones",
    command: "$ nmap -sV left",
    body: "Enemy towers start with hidden weaknesses (???). Send Port Drones near a Red tower to scan it and reveal whether it is weak to SQLi, PHISH, or ROOT.",
    tip: "Pro tip: You can also click any Red tower on the arena to pre-fill the right command!",
  },
  {
    step: "2 / 4 · EXPLOIT",
    title: "MATCH THE WEAKNESS (1.75x)",
    who: "helper",
    card: "sqli-breaker",
    command: "$ sqlmap left   (or phish / rootkit)",
    body: "Once scanned, send the matching attack down that lane for 1.75x damage! Destroy an outer tower for 1 Star, or smash the Core Mainframe for an instant 3-Star Victory.",
    tip: "Check the [IDS] lines in your terminal to see what Red is sending at you.",
  },
  {
    step: "3 / 4 · HARDEN",
    title: "PATCH YOUR OWN TOWERS",
    who: "boss",
    card: "firewall-turret",
    command: "$ patch left --accept phish",
    body: "You can't eliminate every risk at once. Patching costs 2 BW and sets the ONE weakness your tower keeps — choose the type Red isn't attacking with! Watch out for red CVE! alerts (1.5x damage).",
    tip: "Click any Blue tower on the board to quickly pre-fill its patch command.",
  },
  {
    step: "4 / 4 · CO-OP AI",
    title: "PIP HELPS, YOU DECIDE",
    who: "helper",
    card: "zeroday-strike",
    command: "$ ai what should I do   (then press Tab)",
    body: "In Co-Op Coach mode, ask Pip with 'ai <question>' or read real-world security notes with 'man nmap'. Press Tab on an empty prompt to load Pip's suggested command. Make a mistake and The Boss calls it out!",
    tip: "Press Enter to run, Up Arrow to repeat your last command, and Space/Pause anytime.",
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
      <div key={idx} className="cc-slam" style={{ background: C.panel, border: `4px solid ${C.ink}`, borderRadius: 18, padding: 20, width: "100%", maxWidth: 520, boxShadow: `8px 8px 0 ${C.ink}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <span style={{ background: C.yellow, color: C.ink, border: `2px solid ${C.ink}`, borderRadius: 6, padding: "2px 9px", fontSize: 11, fontWeight: 900 }}>
            {s.step}
          </span>
          <button type="button" onClick={onClose} className="cc-btn" style={{ background: C.panel2, color: C.text, padding: "3px 10px", fontSize: 11, borderBottomWidth: 4 }}>
            SKIP
          </button>
        </div>

        <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 14 }}>
          <CharacterPortrait who={s.who} size={56} />
          <div style={{ flex: 1, textAlign: "left" }}>
            <h2 style={{ margin: 0, fontSize: 22, color: C.text }}>{s.title}</h2>
            <code style={{ display: "inline-block", marginTop: 6, fontFamily: MONO, fontSize: 13, background: "#0d0f15", color: C.green, border: `2px solid ${C.ink}`, borderRadius: 6, padding: "4px 10px" }}>
              {s.command}
            </code>
          </div>
          <div style={{ background: C.bg, border: `3px solid ${C.ink}`, borderRadius: 12, padding: 6 }}>
            <CardIcon id={s.card} size={46} />
          </div>
        </div>

        <p style={{ margin: "0 0 12px", fontSize: 14, lineHeight: 1.5, color: C.text, textAlign: "left" }}>
          {s.body}
        </p>

        <div style={{ background: C.bg, border: `3px solid ${C.ink}`, borderLeft: `7px solid ${C.blue}`, borderRadius: 10, padding: "8px 12px", fontSize: 12.5, color: C.dim, textAlign: "left", marginBottom: 16 }}>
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
                style={{ width: i === idx ? 22 : 10, height: 10, borderRadius: 99, border: `2px solid ${C.ink}`, background: i === idx ? C.yellow : C.panel2, cursor: "pointer", padding: 0 }}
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

