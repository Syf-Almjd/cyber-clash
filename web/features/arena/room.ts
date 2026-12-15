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

// Public STUN finds each player's public address, which is enough for most
// home and office networks. PeerJS's bundled free TURN relay no longer hands
// out candidates, so it is dropped (dead servers only slow ICE down). Strict
// NATs need a relay: set NEXT_PUBLIC_TURN_URLS (comma-separated),
// NEXT_PUBLIC_TURN_USERNAME and NEXT_PUBLIC_TURN_CREDENTIAL at build time.
function iceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
    { urls: "stun:stun.cloudflare.com:3478" },
  ];
  const turn = process.env.NEXT_PUBLIC_TURN_URLS;
  if (turn) {
    servers.push({
      urls: turn.split(",").map((u) => u.trim()).filter(Boolean),
      username: process.env.NEXT_PUBLIC_TURN_USERNAME,
      credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL,
    });
  }
  return servers;
}
const PEER_OPTS = () => ({ debug: 0, config: { iceServers: iceServers() } });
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

/** Waits until a peer is registered with the broker. */
function openPeer(peer: Peer, signal: AbortSignal): Promise<Peer> {
  return new Promise((resolve, reject) => {
    const fail = (why: string) => { peer.destroy(); reject(new Error(why)); };
    const timer = setTimeout(() => fail("Couldn't reach the matchmaking server. Check your connection."), 10000);
    signal.addEventListener("abort", () => { clearTimeout(timer); fail("cancelled"); }, { once: true });
    peer.on("open", () => { clearTimeout(timer); resolve(peer); });
    peer.on("error", (e) => {
      if (peer.open) return;
      clearTimeout(timer);
      console.warn("[cyber-clash] broker error:", errType(e));
      fail("Couldn't reach the matchmaking server. Check your connection.");
    });
  });
}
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
      const peer = new Peer(PREFIX + pin, PEER_OPTS());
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
   *
   * One anonymous "seeker" peer first knocks on every queue slot. If nobody is
   * waiting, this browser claims the lowest free slot and waits there itself.
   */
  static async match(signal: AbortSignal): Promise<{ room: Room; host: boolean }> {
    const { Peer } = await import("peerjs");
    const cancelled = () => new Error("cancelled");
    const seeker = await openPeer(new Peer(PEER_OPTS()), signal);
    try {
      for (let round = 0; round < 3; round++) {
        for (let slot = 0; slot < SLOTS; slot++) {
          if (signal.aborted) throw cancelled();
          const room = await Room.knock(seeker, slot, signal);
          if (room) return { room, host: false };
        }
        for (let slot = 0; slot < SLOTS; slot++) {
          if (signal.aborted) throw cancelled();
          const claim = await Room.claimSlot(Peer, slot, signal);
          if (claim === "error") break;
          if (claim !== "taken") {
            seeker.destroy();
            return { room: claim, host: true };
          }
          // Someone grabbed it a moment ago: they are waiting for exactly us.
          const room = await Room.knock(seeker, slot, signal);
          if (room) return { room, host: false };
        }
      }
    } catch (e) {
      seeker.destroy();
      throw e;
    }
    seeker.destroy();
    if (signal.aborted) throw cancelled();
    throw new Error("Couldn't reach the matchmaking server. Check your connection and try again.");
  }

  /** Asks whoever waits in a slot for a match. Resolves null if nobody answers. */
  private static knock(seeker: Peer, slot: number, signal: AbortSignal): Promise<Room | null> {
    const target = QUEUE + slot;
    return new Promise((resolve) => {
      let done = false;
      const conn = seeker.connect(target, { reliable: true, serialization: "json" });
      const give = (room: Room | null) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        seeker.off("error", onErr);
        signal.removeEventListener("abort", onAbort);
        if (!room) conn.close();
        resolve(room);
      };
      const onErr = (e: unknown) => {
        // The broker answers "peer-unavailable" at once for an empty slot.
        if (errType(e) === "peer-unavailable" && String((e as Error).message).includes(target)) give(null);
      };
      const onAbort = () => give(null);
      const timer = setTimeout(() => give(null), 12000);
      seeker.on("error", onErr);
      signal.addEventListener("abort", onAbort, { once: true });
      // The waiting player says hello only to the first caller.
      conn.on("data", (d) => {
        if ((d as RoomMsg).t === "hello" && !done) give(new Room(seeker, conn));
      });
      conn.on("close", () => give(null));
      conn.on("error", () => give(null));
    });
  }

  private static claimSlot(P: typeof Peer, slot: number, signal: AbortSignal): Promise<Room | "taken" | "error"> {
    const peer = new P(QUEUE + slot, PEER_OPTS());
    return new Promise((resolve, reject) => {
      let matched = false;
      const onAbort = () => { peer.destroy(); reject(new Error("cancelled")); };
      signal.addEventListener("abort", onAbort, { once: true });
      peer.on("connection", (conn) => {
        if (matched) return conn.close();
        matched = true;
        // A caller whose channel never opens must not hold the slot hostage.
        const stuck = setTimeout(() => { matched = false; conn.close(); }, 14000);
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
        const t = errType(e);
        if (t === "peer-unavailable") return; // not about our own id
        signal.removeEventListener("abort", onAbort);
        peer.destroy();
        if (t !== "unavailable-id") console.warn("[cyber-clash] queue slot error:", t);
        resolve(t === "unavailable-id" ? "taken" : "error");
      });
    });
  }

  /** Joins a friend's room by PIN. */
  static async join(pin: string): Promise<Room> {
    const { Peer } = await import("peerjs");
    const peer = new Peer(PEER_OPTS());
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
