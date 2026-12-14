"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { CARDS, COOLDOWN, DECK_ORDER, WEAKNESS_COLOR, WEAKNESS_LABEL } from "@/lib/arena/cards";
import { SPECS, autocomplete } from "@/lib/arena/commands";
import { cooldownLeft } from "@/lib/arena/cooldowns";
import { paintCardIcon } from "@/lib/arena/icons";
import { renderArena } from "@/lib/arena/renderer";
import { createArenaState, stepArena, stepAttractDemo, towerAtPoint } from "@/lib/arena/simulation";
import { playSfx } from "@/lib/arena/sound";
import { runCommand } from "@/lib/arena/terminal";
import { computeArenaMetrics, exportArenaCsv, exportArenaJson } from "@/lib/arena/telemetry";
import type {
  ArenaCondition, ArenaMetrics, ArenaState, CardId, CoachAlert, HelperSuggestion, MatchStatus, TermLine, Team,
} from "@/lib/arena/types";

export type { ArenaCondition, ArenaMetrics, CardId, CoachAlert, HelperSuggestion, MatchStatus, TermLine, Team };
export { CARDS, COOLDOWN, DECK_ORDER, SPECS, WEAKNESS_COLOR, WEAKNESS_LABEL, paintCardIcon };
export const ARENA_SIZE = { w: 540, h: 780 };

export interface CommandChip {
  id: CardId;
  name: string;
  cost: number;
  left: number;
  total: number;
}

export interface HudSnapshot {
  status: MatchStatus;
  condition: ArenaCondition;
  secondsLeft: number;
  overtime: boolean;
  doubleElixir: boolean;
  blueBandwidth: number;
  maxBandwidth: number;
  chips: CommandChip[];
  blueCrowns: number;
  redCrowns: number;
  winner: Team | "draw" | null;
  helperSuggestion: HelperSuggestion | null;
  coachAlert: CoachAlert | null;
  aiGhost: string | null;
  termLines: TermLine[];
  metrics: ArenaMetrics;
}

function toHud(s: ArenaState): HudSnapshot {
  return {
    status: s.status,
    condition: s.condition,
    secondsLeft: Math.max(0, Math.ceil(s.matchLengthSec - s.elapsedSec)),
    overtime: s.overtime,
    doubleElixir: s.doubleElixir,
    blueBandwidth: s.blueBandwidth,
    maxBandwidth: s.maxBandwidth,
    chips: DECK_ORDER.map((id) => ({
      id,
      name: SPECS.find((x) => x.card === id)!.name,
      cost: CARDS[id].cost,
      left: cooldownLeft(s, "blue", id),
      total: COOLDOWN[id],
    })),
    blueCrowns: s.blueCrowns,
    redCrowns: s.redCrowns,
    winner: s.winner,
    helperSuggestion: s.helperSuggestion,
    coachAlert: s.coachAlert ? { ...s.coachAlert } : null,
    aiGhost: s.aiGhost,
    termLines: s.termLines.slice(-60),
    metrics: computeArenaMetrics(s),
  };
}

function makeAttract(): ArenaState {
  const s = createArenaState("automated", Date.now());
  s.status = "playing";
  s.announce = null;
  return s;
}

export function useArena() {
  const stateRef = useRef<ArenaState>(createArenaState("coach"));
  const attractRef = useRef<ArenaState>(makeAttract());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const mutedRef = useRef(false);
  const historyRef = useRef<string[]>([]);
  const histIdxRef = useRef(-1);

  const [hud, setHud] = useState<HudSnapshot>(() => toHud(stateRef.current));
  const [muted, setMuted] = useState(false);
  const [participantId, setParticipantId] = useState("P01");
  const [input, setInput] = useState("");

  const syncHud = useCallback(() => setHud(toHud(stateRef.current)), []);

  const startMatch = useCallback((condition: ArenaCondition) => {
    const fresh = createArenaState(condition, Date.now());
    fresh.status = "playing";
    fresh.introTimer = 2.1;
    fresh.announce = { text: "3", color: "#f2c230", ttl: 0.68, maxTtl: 0.68 };
    fresh.pendingSfx.push("tick");
    stateRef.current = fresh;
    historyRef.current = [];
    histIdxRef.current = -1;
    setInput("");
    setHud(toHud(fresh));
    setTimeout(() => inputRef.current?.focus(), 60);
  }, []);

  const togglePause = useCallback(() => {
    const s = stateRef.current;
    if (s.status === "playing") s.status = "paused";
    else if (s.status === "paused") s.status = "playing";
    syncHud();
  }, [syncHud]);

  const toggleMute = useCallback(() => {
    mutedRef.current = !mutedRef.current;
    setMuted(mutedRef.current);
  }, []);

  const returnToLobby = useCallback(() => {
    const fresh = createArenaState(stateRef.current.condition, Date.now());
    stateRef.current = fresh;
    attractRef.current = makeAttract();
    setInput("");
    setHud(toHud(fresh));
  }, []);

  const submit = useCallback(() => {
    const s = stateRef.current;
    const line = input.trim();
    if (!line) return;
    const errorsBefore = s.cmdErrors;
    runCommand(s, line);
    historyRef.current.push(line);
    histIdxRef.current = -1;
    if (s.aiGhost === line) s.aiGhost = null;
    playSfx(s.cmdErrors > errorsBefore ? "hit" : "deploy", mutedRef.current);
    setInput("");
    syncHud();
  }, [input, syncHud]);

  const onInputKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      const s = stateRef.current;
      if (e.key === "Enter") {
        e.preventDefault();
        submit();
      } else if (e.key === "Tab") {
        e.preventDefault();
        const ghost = s.condition === "manual" ? null : (s.aiGhost ?? s.helperSuggestion?.command ?? null);
        setInput((cur) => autocomplete(cur, ghost));
      } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        const h = historyRef.current;
        if (h.length === 0) return;
        const next = e.key === "ArrowUp" ? Math.min(h.length - 1, histIdxRef.current + 1) : Math.max(-1, histIdxRef.current - 1);
        histIdxRef.current = next;
        setInput(next === -1 ? "" : h[h.length - 1 - next]);
      }
    },
    [submit],
  );

  const prefill = useCallback((text: string) => {
    setInput(text.endsWith(" ") ? text : `${text} `);
    inputRef.current?.focus();
  }, []);

  const handleArenaClick = useCallback((clientX: number, clientY: number) => {
    const s = stateRef.current;
    const canvas = canvasRef.current;
    if (!canvas || s.status !== "playing" || s.condition === "automated") return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * ARENA_SIZE.w;
    const y = ((clientY - rect.top) / rect.height) * ARENA_SIZE.h;
    const t = towerAtPoint(s, x, y);
    if (t) {
      if (t.team === "blue") {
        setInput(`patch ${t.lane} --accept `);
      } else if (t.lane === "core") {
        setInput("cve-2026 core");
      } else if (!t.weaknessKnown) {
        setInput(`nmap -sV ${t.lane}`);
      } else {
        const atk = t.weakness === "sqli" ? "sqlmap" : t.weakness === "phish" ? "phish" : "rootkit";
        setInput(`${atk} ${t.lane}`);
      }
    }
    inputRef.current?.focus();
  }, []);

  const downloadTelemetry = useCallback(
    (format: "csv" | "json") => {
      const s = stateRef.current;
      const pid = participantId.trim() || "P01";
      const content = format === "csv" ? exportArenaCsv(s, pid) : exportArenaJson(s, pid);
      const blob = new Blob([content], { type: format === "csv" ? "text/csv;charset=utf-8" : "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cyber-clash-${pid}-${s.condition}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    },
    [participantId],
  );

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudTimer = 0;
    const frame = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const s = stateRef.current;
      const ctx = canvasRef.current?.getContext("2d");

      if (s.status === "lobby") {
        const demo = attractRef.current;
        stepAttractDemo(demo, dt);
        if (demo.status === "ended" || demo.elapsedSec > 90) attractRef.current = makeAttract();
        if (ctx) renderArena(ctx, attractRef.current);
      } else {
        if (s.status === "playing") {
          stepArena(s, dt);
          while (s.pendingSfx.length > 0) playSfx(s.pendingSfx.shift()!, mutedRef.current);
        }
        if (ctx) renderArena(ctx, s);
        hudTimer += dt;
        if (hudTimer >= 0.08 || s.status === "ended") {
          hudTimer = 0;
          setHud(toHud(s));
        }
      }
      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return {
    canvasRef, inputRef, hud, muted, participantId, setParticipantId, input, setInput,
    startMatch, togglePause, toggleMute, returnToLobby, submit, onInputKeyDown, prefill, handleArenaClick, downloadTelemetry,
  };
}
