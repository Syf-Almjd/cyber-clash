"use client";
import type { DataConnection, Peer } from "peerjs";
import type { Snapshot } from "@/lib/arena/snapshot";
import type { ArenaCondition, MatchMode } from "@/lib/arena/types";

// Friends connect browser to browser over WebRTC. The PeerJS public broker only
// introduces the two browsers; game traffic then flows directly between them.
const PREFIX = "cyberclash-v1-";
// Random matches use a small, well-known queue of slot ids on the same broker.
// A player either claims a free slot and waits, or connects to whoever waits
// in a taken one. Once matched, the waiting player frees its slot again.
const QUEUE = "cyberclash-v1-queue-";
const SLOTS = 8;
const HEARTBEAT_MS = 2000;
const SILENCE_MS = 9000;

export const EMOTES = ["😂", "😡", "😭", "👍", "😎", "🤯", "GG", "Nice hack!"] as const;
export type Emote = (typeof EMOTES)[number];

export type RoomMsg =
  | { t: "start"; mode: MatchMode; condition: ArenaCondition; injections: boolean; random?: boolean }
  | { t: "snap"; snap: Snapshot }
  | { t: "cmd"; line: string }
  | { t: "pause" }
  | { t: "again" }
  | { t: "emote"; e: Emote }
  | { t: "hello" }
  | { t: "ping" }
  | { t: "bye" };

type PeerErr = { type?: string };
const errType = (e: unknown) => (e as PeerErr).type;

export function newPin(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function inviteLink(pin: string): string {
  return `${window.location.origin}/?join=${pin}`;
}

export class Room {
  private onMsg: ((m: RoomMsg) => void) | null = null;
  private onEnd: () => void = () => {};
  private ended = false;
  private early: RoomMsg[] = [];
  private lastHeard = Date.now();
  private beat: ReturnType<typeof setInterval>;

  private constructor(private peer: Peer, private conn: DataConnection) {
    conn.on("data", (d) => this.receive(d as RoomMsg));
    conn.on("close", () => this.finish());
    conn.on("error", () => this.finish());
    // The data channel outlives the broker, so a lost broker link is not the
    // end of a match. A silent channel is: both sides ping every 2s.
    this.beat = setInterval(() => {
      if (Date.now() - this.lastHeard > SILENCE_MS) return this.finish();
      this.send({ t: "ping" });
    }, HEARTBEAT_MS);
  }

  private receive(m: RoomMsg) {
    this.lastHeard = Date.now();
    if (m.t === "ping" || m.t === "hello") return;
    if (m.t === "bye") {
      this.finish();
      return;
    }
    if (this.onMsg) this.onMsg(m);
    else this.early.push(m);
  }

  private finish() {
    if (this.ended) return;
    this.ended = true;
    clearInterval(this.beat);
    setTimeout(() => this.peer.destroy(), 100);
    this.onEnd();
  }

  /** Opens a room under a fresh PIN and resolves when a friend joins. */
  static async host(onPin: (pin: string) => void, signal: AbortSignal): Promise<Room> {
    const { Peer } = await import("peerjs");
    for (let attempt = 0; attempt < 4; attempt++) {
      const pin = newPin();
      const peer = new Peer(PREFIX + pin, { debug: 0 });
      const result = await new Promise<Room | "taken">((resolve, reject) => {
        signal.addEventListener("abort", () => { peer.destroy(); reject(new Error("cancelled")); });
        peer.on("open", () => onPin(pin));
        peer.on("connection", (conn) => conn.on("open", () => resolve(new Room(peer, conn))));
        peer.on("error", (e) => {
          if ((e as { type?: string }).type === "unavailable-id") { peer.destroy(); resolve("taken"); }
          else { peer.destroy(); reject(new Error("Couldn't reach the matchmaking server. Check your connection.")); }
        });
      });
      if (result !== "taken") return result;
    }
    throw new Error("Couldn't find a free PIN. Try again.");
  }

  /**
   * Finds a random opponent. Resolves with the room and whether this browser
   * hosts the match (the host plays Blue and runs the simulation).
   */
  static async match(signal: AbortSignal): Promise<{ room: Room; host: boolean }> {
    const { Peer } = await import("peerjs");
    const aborted = () => new Error("cancelled");
    for (let round = 0; round < 3; round++) {
      for (let slot = 0; slot < SLOTS; slot++) {
        if (signal.aborted) throw aborted();
        const claim = await Room.claimSlot(Peer, slot, signal);
        if (claim === "taken") {
          const room = await Room.tryOpponent(Peer, slot, signal);
          if (room) return { room, host: false };
          continue;
        }
        return { room: claim, host: true };
      }
    }
    throw new Error("The queue is busy right now. Try again in a moment.");
  }

  private static claimSlot(P: typeof Peer, slot: number, signal: AbortSignal): Promise<Room | "taken"> {
    const peer = new P(QUEUE + slot, { debug: 0 });
    return new Promise((resolve, reject) => {
      let matched = false;
      const onAbort = () => { peer.destroy(); reject(new Error("cancelled")); };
      signal.addEventListener("abort", onAbort, { once: true });
      peer.on("connection", (conn) => {
        if (matched) return conn.close();
        matched = true;
        // A caller whose channel never opens must not hold the slot hostage.
        const stuck = setTimeout(() => { matched = false; conn.close(); }, 8000);
        conn.on("open", () => {
          clearTimeout(stuck);
          signal.removeEventListener("abort", onAbort);
          conn.send({ t: "hello" } satisfies RoomMsg);
          // Free the queue slot for the next player; the match keeps its data channel.
          peer.disconnect();
          resolve(new Room(peer, conn));
        });
      });
      peer.on("error", (e) => {
        if (matched) return;
        signal.removeEventListener("abort", onAbort);
        peer.destroy();
        if (errType(e) === "unavailable-id") resolve("taken");
        else reject(new Error("Couldn't reach the matchmaking server. Check your connection."));
      });
    });
  }

  private static tryOpponent(P: typeof Peer, slot: number, signal: AbortSignal): Promise<Room | null> {
    const peer = new P({ debug: 0 });
    return new Promise((resolve) => {
      let done = false;
      const give = (room: Room | null) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (!room) peer.destroy();
        resolve(room);
      };
      const timer = setTimeout(() => give(null), 6000);
      signal.addEventListener("abort", () => give(null), { once: true });
      peer.on("open", () => {
        const conn = peer.connect(QUEUE + slot, { reliable: true, serialization: "json" });
        // The waiting player says hello only to the first caller.
        conn.on("data", (d) => {
          if ((d as RoomMsg).t !== "hello" || done) return;
          const room = new Room(peer, conn);
          give(room);
        });
        conn.on("close", () => give(null));
      });
      peer.on("error", () => give(null));
    });
  }

  /** Joins a friend's room by PIN. */
  static async join(pin: string): Promise<Room> {
    const { Peer } = await import("peerjs");
    const peer = new Peer({ debug: 0 });
    return new Promise<Room>((resolve, reject) => {
      const timer = setTimeout(() => { peer.destroy(); reject(new Error("No answer. Check the PIN and that your friend's room is open.")); }, 12000);
      peer.on("open", () => {
        const conn = peer.connect(PREFIX + pin, { reliable: true, serialization: "json" });
        conn.on("open", () => { clearTimeout(timer); resolve(new Room(peer, conn)); });
      });
      peer.on("error", (e) => {
        clearTimeout(timer);
        peer.destroy();
        const t = (e as { type?: string }).type;
        reject(new Error(t === "peer-unavailable" ? "No room with that PIN. Check it and try again." : "Couldn't connect. Check your connection."));
      });
    });
  }

  send(m: RoomMsg) {
    if (!this.ended && this.conn.open) this.conn.send(m);
  }

  onMessage(cb: (m: RoomMsg) => void) {
    this.onMsg = cb;
    for (const m of this.early.splice(0)) cb(m);
  }
  onClose(cb: () => void) { this.onEnd = cb; }

  close() {
    this.send({ t: "bye" });
    this.ended = true;
    clearInterval(this.beat);
    setTimeout(() => this.peer.destroy(), 100);
  }
}
