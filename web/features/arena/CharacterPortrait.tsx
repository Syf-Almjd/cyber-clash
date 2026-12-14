"use client";

// Crisp flat-shaded SVG game portraits (zero gradients, hard ink outlines).
export function CharacterPortrait({ who, size = 48 }: { who: "helper" | "boss"; size?: number }) {
  if (who === "boss") {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" style={{ flexShrink: 0, display: "block" }} aria-hidden="true">
        <rect x="4" y="4" width="56" height="56" rx="12" fill="#e5533d" stroke="#12141b" strokeWidth="4" />
        <rect x="14" y="20" width="36" height="30" rx="8" fill="#f6d6b8" stroke="#12141b" strokeWidth="3.5" />
        <path d="M12 24 C14 10 50 10 52 24 Z" fill="#252833" stroke="#12141b" strokeWidth="3.5" />
        <rect x="26" y="13" width="12" height="6" rx="2" fill="#f2c230" stroke="#12141b" strokeWidth="2.5" />
        <path d="M19 29 L29 33" stroke="#12141b" strokeWidth="4" strokeLinecap="round" />
        <path d="M45 29 L35 33" stroke="#12141b" strokeWidth="4" strokeLinecap="round" />
        <circle cx="24" cy="36" r="3" fill="#12141b" />
        <circle cx="40" cy="36" r="3" fill="#12141b" />
        <path d="M24 44 L40 44" stroke="#12141b" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="cc-bob" style={{ flexShrink: 0, display: "block" }} aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="12" fill="#6fbf73" stroke="#12141b" strokeWidth="4" />
      <line x1="32" y1="8" x2="32" y2="16" stroke="#12141b" strokeWidth="3.5" />
      <circle cx="32" cy="9" r="4" fill="#f2c230" stroke="#12141b" strokeWidth="2.5" />
      <rect x="13" y="16" width="38" height="32" rx="9" fill="#f3efe6" stroke="#12141b" strokeWidth="3.5" />
      <rect x="19" y="23" width="26" height="16" rx="5" fill="#1a1c24" stroke="#12141b" strokeWidth="2.5" />
      <circle cx="26" cy="31" r="3.5" fill="#4fb3d9" />
      <circle cx="38" cy="31" r="3.5" fill="#4fb3d9" />
      <path d="M27 44 Q32 48 37 44" fill="none" stroke="#12141b" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

