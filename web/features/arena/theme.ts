import type { CSSProperties } from "react";

export const C = {
  bg: "#1a1c24",
  panel: "#252833",
  panel2: "#303442",
  ink: "#12141b",
  text: "#f3efe6",
  dim: "#9aa0ad",
  blue: "#4a90d9",
  red: "#e5533d",
  yellow: "#f2c230",
  green: "#6fbf73",
  violet: "#9b6bd6",
  orange: "#f2994a",
  cyan: "#7fd3e6",
  line: "#2e3240",
  surface: "#1b1e27",
} as const;

export const FONT = "ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', 'Trebuchet MS', system-ui, sans-serif";
export const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

export function chunky(bg: string, fg: string = C.ink): CSSProperties {
  return {
    background: bg,
    color: fg,
    border: `3px solid ${C.ink}`,
    borderBottom: `6px solid ${C.ink}`,
    borderRadius: 12,
    padding: "10px 18px",
    fontWeight: 900,
    fontSize: 15,
    fontFamily: FONT,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    cursor: "pointer",
  };
}

export const panelStyle: CSSProperties = {
  background: C.panel,
  border: `3px solid ${C.ink}`,
  borderRadius: 14,
  padding: 16,
};

