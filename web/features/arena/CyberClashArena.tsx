"use client";
import { ArenaLobby } from "./ArenaLobby";
import { EmoteLayer } from "./EmoteLayer";
import { CommandChips, TerminalPanel, TopBar } from "./BattleHud";
import { PostMatchModal } from "./PostMatchModal";
import { C, FONT } from "./theme";
import { ARENA_SIZE, useArena } from "./use-arena";

export function CyberClashArena() {
  const a = useArena();

  if (a.hud.status === "lobby") {
    return (
      <main className="cc-stage" style={{ position: "relative", alignItems: "center", justifyContent: "center" }}>
        <canvas
          ref={a.canvasRef}
          width={ARENA_SIZE.w}
          height={ARENA_SIZE.h}
          style={{ height: "96dvh", width: "auto", maxWidth: "96vw", aspectRatio: `${ARENA_SIZE.w} / ${ARENA_SIZE.h}`, borderRadius: 14, border: `4px solid ${C.ink}` }}
        />
        <ArenaLobby
          participantId={a.participantId}
          onParticipantChange={a.setParticipantId}
          onStart={a.startMatch}
          net={a.net}
          onHost={a.hostRoom}
          onJoin={a.joinRoom}
          onFindMatch={a.findMatch}
          onCancelRoom={a.cancelRoom}
          injections={a.injections}
          onInjections={a.setInjections}
        />
      </main>
    );
  }

  return (
    <main className="cc-stage" style={{ fontFamily: FONT }}>
      <TopBar hud={a.hud} muted={a.muted} onPause={a.togglePause} onMute={a.toggleMute} onExit={a.returnToLobby} />

      <div className="cc-play-grid">
        <div style={{ display: "flex", flexDirection: "column", gap: 12, minHeight: 0, alignItems: "center", justifyContent: "center" }}>
          <div style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center", width: "100%" }}>
            <canvas
              ref={a.canvasRef}
              width={ARENA_SIZE.w}
              height={ARENA_SIZE.h}
              onClick={(e) => a.handleArenaClick(e.clientX, e.clientY)}
              style={{
                maxHeight: "100%",
                maxWidth: "100%",
                height: "100%",
                width: "auto",
                aspectRatio: `${ARENA_SIZE.w} / ${ARENA_SIZE.h}`,
                display: "block",
                cursor: "pointer",
                borderRadius: 16,
                border: `3px solid ${C.ink}`,
              }}
            />
            <EmoteLayer
              emotes={a.emotes}
              onSend={a.sendEmote}
              onToggleMute={a.toggleEmoteMute}
              mySide={a.hud.team === "red" ? "top" : "bottom"}
              theirSide={a.hud.mode === "coop" ? "bottom" : a.hud.team === "red" ? "bottom" : "top"}
              opponent={a.hud.mode === "coop" ? "Friend" : a.hud.random ? "Opponent" : a.hud.role === "solo" ? "Red AI" : "Friend"}
            />
            {a.hud.status === "paused" && (
              <div className="cc-slam" style={{ position: "absolute", inset: 0, background: "rgba(14, 16, 22, 0.82)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, borderRadius: 12 }}>
                <div style={{ fontSize: 34, fontWeight: 900, color: C.yellow, textShadow: `3px 3px 0 ${C.ink}` }}>PAUSED</div>
                <button type="button" onClick={a.togglePause} className="cc-btn" style={{ background: C.green, color: C.ink, padding: "10px 26px", fontSize: 16 }}>
                  ▶ RESUME
                </button>
              </div>
            )}
          </div>
          <div style={{ width: "100%", maxWidth: 560 }}>
            <CommandChips hud={a.hud} onPick={a.prefill} />
          </div>
        </div>

        <div style={{ minHeight: 0, height: "100%" }}>
          <TerminalPanel
            hud={a.hud}
            input={a.input}
            onInput={a.setInput}
            onKeyDown={a.onInputKeyDown}
            onSubmit={a.submit}
            inputRef={a.inputRef}
          />
        </div>
      </div>

      {a.hud.status === "ended" && (
        <PostMatchModal hud={a.hud} onAgain={() => a.startMatch(a.hud.condition)} onLobby={a.returnToLobby} onDownload={a.downloadTelemetry} />
      )}
    </main>
  );
}
