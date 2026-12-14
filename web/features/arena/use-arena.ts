"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { CARDS, COOLDOWN, DECK_ORDER, WEAKNESS_COLOR, WEAKNESS_LABEL } from "@/lib/arena/cards";
import { SPECS, autocomplete } from "@/lib/arena/commands";
import { cooldownLeft } from "@/lib/arena/cooldowns";
import { paintCardIcon } from "@/lib/arena/icons";
import { ipOf } from "@/lib/arena/network";
import { renderArena } from "@/lib/arena/renderer";
import { createArenaState, stepArena, stepAttractDemo, towerAtPoint } from "@/lib/arena/simulation";
import { applySnapshot, glideUnits, makeSnapshot, termFor } from "@/lib/arena/snapshot";
import { playSfx } from "@/lib/arena/sound";
import { runCommand } from "@/lib/arena/terminal";
import { computeArenaMetrics, exportArenaCsv, exportArenaJson } from "@/lib/arena/telemetry";
import type {
  ArenaCondition, ArenaMetrics, ArenaState, CardId, CoachAlert, HelperSuggestion, MatchMode, MatchStatus, SfxEvent, TermLine, Team,
} from "@/lib/arena/types";
import { EMOTES, Room, type Emote, type RoomMsg } from "./room";

export type { Emote };
export { EMOTES };
export type { ArenaCondition, ArenaMetrics, CardId, CoachAlert, HelperSuggestion, MatchMode, MatchStatus, TermLine, Team };
export { CARDS, COOLDOWN, DECK_ORDER, SPECS, WEAKNESS_COLOR, WEAKNESS_LABEL, paintCardIcon };
export const ARENA_SIZE = { w: 540, h: 780 };

export type Role = "solo" | "host" | "guest";

export interface NetState {
  phase: "idle" | "hosting" | "joining" | "searching" | "error";
  pin?: string;
  mode?: MatchMode;
  error?: string;
  notice?: string;
}

export interface Bubble {
  e: Emote;
  key: number;
}

export interface Emotes {
  mine: Bubble | null;
  theirs: Bubble | null;
  muted: boolean;
}

const EMOTE_TTL = 2600;
const EMOTE_GAP = 1200;
const AI_REPLIES: Emote[] = ["😂", "😎", "👍", "😡"];
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];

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
  mode: MatchMode;
  role: Role;
  team: Team;
  random: boolean;
  secondsLeft: number;
  overtime: boolean;
  doubleElixir: boolean;
  bandwidth: number;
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

function toHud(s: ArenaState, role: Role, team: Team, random = false): HudSnapshot {
  const blueView = team === "blue";
  return {
    status: s.status,
    condition: s.condition,
    mode: s.mode,
    role,
    team,
    random,
    secondsLeft: Math.max(0, Math.ceil(s.matchLengthSec - s.elapsedSec)),
    overtime: s.overtime,
    doubleElixir: s.doubleElixir,
    bandwidth: blueView ? s.blueBandwidth : s.redBandwidth,
    maxBandwidth: s.maxBandwidth,
    chips: DECK_ORDER.map((id) => ({
      id,
      name: SPECS.find((x) => x.card === id)!.name,
      cost: CARDS[id].cost,
      left: cooldownLeft(s, team, id),
      total: COOLDOWN[id],
    })),
    blueCrowns: s.blueCrowns,
    redCrowns: s.redCrowns,
    winner: s.winner,
    helperSuggestion: blueView ? s.helperSuggestion : null,
    coachAlert: blueView && s.coachAlert ? { ...s.coachAlert } : null,
    aiGhost: blueView ? s.aiGhost : null,
    termLines: termFor(s, team).slice(-60),
    metrics: computeArenaMetrics(s),
  };
}

function makeAttract(): ArenaState {
  const s = createArenaState("automated", Date.now(), { injections: false });
  s.status = "playing";
  s.announce = null;
  return s;
}

function startState(condition: ArenaCondition, mode: MatchMode, injections: boolean): ArenaState {
  const s = createArenaState(condition, Date.now(), { mode, injections });
  s.status = "playing";
  s.introTimer = 2.1;
  s.announce = { text: "3", color: "#f2c230", ttl: 0.68, maxTtl: 0.68 };
  s.pendingSfx.push("tick");
  return s;
}

const SNAP_EVERY = 0.05;

export function useArena() {
  const stateRef = useRef<ArenaState>(createArenaState("coach"));
  const attractRef = useRef<ArenaState>(makeAttract());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const mutedRef = useRef(false);
  const historyRef = useRef<string[]>([]);
  const histIdxRef = useRef(-1);
  const roleRef = useRef<Role>("solo");
  const teamRef = useRef<Team>("blue");
  const roomRef = useRef<Room | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const sfxOutRef = useRef<SfxEvent[]>([]);
  const lastTermRef = useRef<string | undefined>(undefined);
  const injectionsRef = useRef(true);
  const randomRef = useRef(false);
  const lastEmoteRef = useRef(0);
  const emoteTimers = useRef<{ mine?: ReturnType<typeof setTimeout>; theirs?: ReturnType<typeof setTimeout> }>({});

  const [hud, setHud] = useState<HudSnapshot>(() => toHud(stateRef.current, "solo", "blue"));
  const [muted, setMuted] = useState(false);
  const [participantId, setParticipantId] = useState("P01");
  const [input, setInput] = useState("");
  const [net, setNet] = useState<NetState>({ phase: "idle" });
  const [injections, setInjectionsState] = useState(true);
  const [emotes, setEmotes] = useState<Emotes>({ mine: null, theirs: null, muted: false });
  const emoteMutedRef = useRef(false);

  const syncHud = useCallback(() => setHud(toHud(stateRef.current, roleRef.current, teamRef.current, randomRef.current)), []);

  // ---- emotes ----
  const showEmote = useCallback((who: "mine" | "theirs", e: Emote) => {
    if (who === "theirs" && emoteMutedRef.current) return;
    clearTimeout(emoteTimers.current[who]);
    setEmotes((cur) => ({ ...cur, [who]: { e, key: Date.now() } }));
    emoteTimers.current[who] = setTimeout(() => setEmotes((cur) => ({ ...cur, [who]: null })), EMOTE_TTL);
  }, []);

  const sendEmote = useCallback((e: Emote) => {
    const now = Date.now();
    if (now - lastEmoteRef.current < EMOTE_GAP) return;
    lastEmoteRef.current = now;
    showEmote("mine", e);
    const room = roomRef.current;
    if (room) room.send({ t: "emote", e });
    else if (Math.random() < 0.4) setTimeout(() => showEmote("theirs", pick(AI_REPLIES)), 900);
  }, [showEmote]);

  const toggleEmoteMute = useCallback(() => {
    emoteMutedRef.current = !emoteMutedRef.current;
    setEmotes((cur) => ({ ...cur, muted: emoteMutedRef.current, theirs: null }));
  }, []);

  const setInjections = useCallback((on: boolean) => {
    injectionsRef.current = on;
    setInjectionsState(on);
  }, []);

  const begin = useCallback((s: ArenaState) => {
    stateRef.current = s;
    historyRef.current = [];
    histIdxRef.current = -1;
    lastTermRef.current = undefined;
    setInput("");
    syncHud();
    setTimeout(() => inputRef.current?.focus(), 60);
  }, [syncHud]);

  const leaveRoom = useCallback((notice?: string) => {
    roomRef.current?.close();
    roomRef.current = null;
    abortRef.current?.abort();
    abortRef.current = null;
    roleRef.current = "solo";
    teamRef.current = "blue";
    randomRef.current = false;
    setNet({ phase: "idle", notice });
  }, []);

  const returnToLobby = useCallback(() => {
    if (roomRef.current) leaveRoom();
    stateRef.current = createArenaState(stateRef.current.condition, Date.now());
    attractRef.current = makeAttract();
    setInput("");
    syncHud();
  }, [leaveRoom, syncHud]);

  const startMatch = useCallback((condition: ArenaCondition) => {
    const room = roomRef.current;
    if (roleRef.current === "guest") return room?.send({ t: "again" });
    const mode = stateRef.current.mode === "solo" || !room ? "solo" : stateRef.current.mode;
    const s = startState(condition, mode, injectionsRef.current);
    if (room) room.send({ t: "start", mode, condition, injections: injectionsRef.current });
    begin(s);
  }, [begin]);

  // ---- friends ----
  const wireRoom = useCallback((room: Room) => {
    roomRef.current = room;
    room.onClose(() => {
      if (roomRef.current !== room) return;
      roomRef.current = null;
      const who = randomRef.current ? "Your opponent" : "Your friend";
      roleRef.current = "solo";
      teamRef.current = "blue";
      randomRef.current = false;
      stateRef.current = createArenaState("coach", Date.now());
      attractRef.current = makeAttract();
      setNet({ phase: "idle", notice: `${who} left the match.` });
      syncHud();
    });
    room.onMessage((m: RoomMsg) => {
      const s = stateRef.current;
      if (m.t === "emote") {
        if ((EMOTES as readonly string[]).includes(m.e)) showEmote("theirs", m.e);
        return;
      }
      if (roleRef.current === "host") {
        if (m.t === "cmd") {
          runCommand(s, m.line, s.mode === "coop" ? "blue" : "red", s.mode === "coop" ? "friend" : undefined);
        } else if (m.t === "pause") {
          if (s.status === "playing") s.status = "paused";
          else if (s.status === "paused") s.status = "playing";
        } else if (m.t === "again" && s.status === "ended") {
          const next = startState(s.condition, s.mode, injectionsRef.current);
          room.send({ t: "start", mode: s.mode, condition: s.condition, injections: injectionsRef.current, random: randomRef.current });
          begin(next);
        }
      } else if (roleRef.current === "guest") {
        if (m.t === "start") {
          teamRef.current = m.mode === "versus" ? "red" : "blue";
          randomRef.current = !!m.random;
          begin(createArenaState(m.condition, Date.now(), { mode: m.mode, injections: m.injections }));
          stateRef.current.status = "playing";
        } else if (m.t === "snap") {
          applySnapshot(s, m.snap, teamRef.current);
          for (const e of m.snap.sfx) playSfx(e, mutedRef.current);
        }
      }
    });
  }, [begin, syncHud, showEmote]);

  const hostRoom = useCallback(async (mode: MatchMode) => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setNet({ phase: "hosting", mode });
    try {
      const room = await Room.host((pin) => setNet({ phase: "hosting", mode, pin }), ac.signal);
      roleRef.current = "host";
      teamRef.current = "blue";
      randomRef.current = false;
      wireRoom(room);
      setNet({ phase: "idle" });
      const condition: ArenaCondition = mode === "coop" ? "coach" : "manual";
      const s = startState(condition, mode, injectionsRef.current);
      room.send({ t: "start", mode, condition, injections: injectionsRef.current });
      begin(s);
    } catch (e) {
      if (!ac.signal.aborted) setNet({ phase: "error", error: (e as Error).message });
    }
  }, [begin, wireRoom]);

  const joinRoom = useCallback(async (pin: string) => {
    setNet({ phase: "joining", pin });
    try {
      const room = await Room.join(pin.trim());
      roleRef.current = "guest";
      randomRef.current = false;
      wireRoom(room);
      setNet({ phase: "idle" });
    } catch (e) {
      setNet({ phase: "error", error: (e as Error).message, pin });
    }
  }, [wireRoom]);

  /** Random 1v1 against whoever else is in the queue. */
  const findMatch = useCallback(async () => {
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setNet({ phase: "searching" });
    try {
      const { room, host } = await Room.match(ac.signal);
      if (ac.signal.aborted) return room.close();
      randomRef.current = true;
      roleRef.current = host ? "host" : "guest";
      teamRef.current = host ? "blue" : "red";
      wireRoom(room);
      setNet({ phase: "idle" });
      if (host) {
        const s = startState("manual", "versus", injectionsRef.current);
        room.send({ t: "start", mode: "versus", condition: "manual", injections: injectionsRef.current, random: true });
        begin(s);
      }
    } catch (e) {
      if (!ac.signal.aborted) setNet({ phase: "idle", notice: (e as Error).message });
    }
  }, [begin, wireRoom]);

  const cancelRoom = useCallback(() => leaveRoom(), [leaveRoom]);

  // ---- playing ----
  const togglePause = useCallback(() => {
    if (roleRef.current === "guest") return roomRef.current?.send({ t: "pause" });
    const s = stateRef.current;
    if (s.status === "playing") s.status = "paused";
    else if (s.status === "paused") s.status = "playing";
    syncHud();
  }, [syncHud]);

  const toggleMute = useCallback(() => {
    mutedRef.current = !mutedRef.current;
    setMuted(mutedRef.current);
  }, []);

  const submit = useCallback(() => {
    const s = stateRef.current;
    const line = input.trim();
    if (!line) return;
    historyRef.current.push(line);
    histIdxRef.current = -1;
    setInput("");
    if (roleRef.current === "guest") {
      roomRef.current?.send({ t: "cmd", line });
      playSfx("deploy", mutedRef.current);
      return;
    }
    const errorsBefore = s.cmdErrors;
    runCommand(s, line, teamRef.current);
    if (s.aiGhost === line) s.aiGhost = null;
    playSfx(s.cmdErrors > errorsBefore ? "hit" : "deploy", mutedRef.current);
    syncHud();
  }, [input, syncHud]);

  const onInputKeyDown = useCallback((e: KeyboardEvent<HTMLInputElement>) => {
    const s = stateRef.current;
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    } else if (e.key === "Tab") {
      e.preventDefault();
      const blue = teamRef.current === "blue";
      const ghost = s.condition === "manual" || !blue ? null : (s.aiGhost ?? s.helperSuggestion?.command ?? null);
      setInput((cur) => autocomplete(cur, ghost));
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const h = historyRef.current;
      if (h.length === 0) return;
      const next = e.key === "ArrowUp" ? Math.min(h.length - 1, histIdxRef.current + 1) : Math.max(-1, histIdxRef.current - 1);
      histIdxRef.current = next;
      setInput(next === -1 ? "" : h[h.length - 1 - next]);
    }
  }, [submit]);

  const prefill = useCallback((text: string) => {
    setInput(text.endsWith(" ") ? text : `${text} `);
    inputRef.current?.focus();
  }, []);

  const handleArenaClick = useCallback((clientX: number, clientY: number) => {
    const s = stateRef.current;
    const canvas = canvasRef.current;
    if (!canvas || s.status !== "playing" || (s.condition === "automated" && roleRef.current === "solo")) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * ARENA_SIZE.w;
    const y = ((clientY - rect.top) / rect.height) * ARENA_SIZE.h;
    const t = towerAtPoint(s, x, y);
    if (t) {
      const ip = ipOf(t.id);
      if (t.team === teamRef.current) setInput(`patch ${ip} --accept `);
      else if (!t.weaknessKnown) setInput(`nmap -sV ${ip}`);
      else setInput(`${t.weakness === "sqli" ? "sqlmap -u" : t.weakness === "phish" ? "phish" : "rootkit"} ${ip}`);
    }
    inputRef.current?.focus();
  }, []);

  const downloadTelemetry = useCallback((format: "csv" | "json") => {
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
  }, [participantId]);

  // Solo: the Red AI reacts when towers fall and when the match ends.
  const crowns = useRef({ blue: 0, red: 0 });
  useEffect(() => {
    const prev = crowns.current;
    crowns.current = { blue: hud.blueCrowns, red: hud.redCrowns };
    if (hud.role !== "solo" || hud.mode !== "solo" || hud.status === "lobby") return;
    let e: Emote | null = null;
    if (hud.status === "ended" && hud.winner) e = hud.winner === "red" ? "😎" : "GG";
    else if (hud.redCrowns > prev.red) e = pick(["😂", "😎"] as const);
    else if (hud.blueCrowns > prev.blue) e = pick(["😭", "😡", "🤯"] as const);
    if (!e) return;
    const t = setTimeout(() => showEmote("theirs", e), 500);
    return () => clearTimeout(t);
  }, [hud.blueCrowns, hud.redCrowns, hud.status, hud.winner, hud.role, hud.mode, showEmote]);

  // ?join=123456 in the URL joins a friend's room straight away.
  useEffect(() => {
    const pin = new URLSearchParams(window.location.search).get("join");
    if (pin && /^\d{6}$/.test(pin)) {
      window.history.replaceState(null, "", window.location.pathname);
      void joinRoom(pin);
    }
  }, [joinRoom]);

  useEffect(() => () => roomRef.current?.close(), []);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudTimer = 0;
    let snapTimer = 0;
    const frame = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const s = stateRef.current;
      const ctx = canvasRef.current?.getContext("2d");
      const role = roleRef.current;

      if (s.status === "lobby" && role !== "guest") {
        const demo = attractRef.current;
        stepAttractDemo(demo, dt);
        if (demo.status === "ended" || demo.elapsedSec > 90) attractRef.current = makeAttract();
        if (ctx) renderArena(ctx, attractRef.current);
      } else {
        if (role === "guest") {
          glideUnits(s, dt);
        } else if (s.status === "playing") {
          stepArena(s, dt);
          while (s.pendingSfx.length > 0) {
            const e = s.pendingSfx.shift()!;
            playSfx(e, mutedRef.current);
            if (role === "host") sfxOutRef.current.push(e);
          }
        }
        const room = roomRef.current;
        if (role === "host" && room) {
          snapTimer += dt;
          if (snapTimer >= SNAP_EVERY) {
            snapTimer = 0;
            const friend: Team = s.mode === "versus" ? "red" : "blue";
            const lastId = termFor(s, friend).at(-1)?.id;
            const sendTerm = lastId !== lastTermRef.current;
            lastTermRef.current = lastId;
            room.send({ t: "snap", snap: makeSnapshot(s, friend, sendTerm, sfxOutRef.current.splice(0)) });
          }
        }
        if (ctx) renderArena(ctx, s, teamRef.current);
        hudTimer += dt;
        if (hudTimer >= 0.08 || s.status === "ended") {
          hudTimer = 0;
          setHud(toHud(s, role, teamRef.current, randomRef.current));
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
    net, hostRoom, joinRoom, findMatch, cancelRoom, injections, setInjections,
    emotes, sendEmote, toggleEmoteMute,
  };
}
