"use client";

import { useEffect, useState } from "react";
import { useRoom } from "@/context/SessionProvider";
import { NotebookHeader, Sticker } from "../Notebook";
import WinnerModal from "./winner-modal";
import { useTableEffects } from "./useTableEffects";
import { isMuted, setMuted } from "@/lib/sound";
import { Volume2, VolumeX } from "lucide-react";

const positions = ["bottom", "left", "top", "right"];
const arrows = [
  "M144 284 C109 286 70 252 65 213 L55 231 M65 213 L81 225 M140 286 Q106 284 83 252",
  "M65 105 Q87 59 140 54 L126 46 M140 54 L128 65",
  "M260 54 Q318 61 334 108 L318 96 M334 108 L337 88",
  "M335 218 Q310 279 260 282 L273 270 M260 282 L276 289",
];

function Shortcuts({ onPick, onPass, count }: {
  onPick: (index: number) => void;
  onPass: () => void;
  count: number;
}) {
  useEffect(() => {
    function handle(event: KeyboardEvent) {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          document.querySelector('[role="dialog"]') || !window.matchMedia('(min-width: 960px)').matches) return;
      if (event.key >= '1' && event.key <= '5' && event.key.length === 1) {
        const index = Number(event.key) - 1;
        if (index < count) onPick(index);
      } else if (event.key === 'Enter' && (event.target === document.body ||
          (event.target instanceof HTMLElement && event.target.closest('.slip')))) {
        event.preventDefault();
        onPass();
      }
    }
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [onPick, onPass, count]);
  return <p className="shortcuts">1–{count} pick a slip · Enter to pass</p>;
}

export default function GameTable() {
  const { snapshot, send, pending, leave } = useRoom();
  const captureSlip = useTableEffects(snapshot);
  const [silent, setSilent] = useState(isMuted);
  const [selection, setSelection] = useState<{ id: string; version: number } | null>(null);
  if (!snapshot || snapshot.phase === "lobby") return null;
  const { players, playerIndex, currentPlayerIndex, hand, phase, version } = snapshot;
  const turn = (currentPlayerIndex - playerIndex + 4) % 4;
  const recipient = players[(playerIndex + 1) % 4].name;
  const canPlay = phase === "playing" && !pending && turn === 0;
  const selected = selection?.version === version ? hand.find((card) => card.id === selection.id) : null;
  const matches = Math.max(...hand.map((card) => hand.filter((other) => other.title === card.title).length));
  const canClaim = phase === "playing" && hand.length === 4 && matches === 4;
  const missing = players.filter((player) => player.kind !== "computer" && !player.isConnected);
  function pick(index: number) {
    const id = hand[index].id;
    setSelection(selected?.id === id ? null : { id, version });
  }
  function pass() {
    if (!selected || !canPlay) return;
    captureSlip();
    send({ type: "play_card", cardId: selected.id });
  }

  return (
    <main className="notebook game" data-turn={phase === "playing" ? (turn === 0 ? "mine" : "theirs") : phase}>
      <NotebookHeader roomId={snapshot.roomId} round={snapshot.round} solo={snapshot.mode === "solo"} />
      <section className="board" aria-label="Table">
        <svg viewBox="0 0 400 334" preserveAspectRatio="none" aria-hidden="true">
          <path d="M55 51 L67 17 L73 54 L47 32 L85 33 Z M51 51 L67 18 M305 284 l24 -24 m-27 11 34 5 m-17 -25 3 40 M110 78 Q98 87 101 100 M112 87 Q106 92 107 100" />
          <path className="red tally" d="M306 30l-4 24m12-23-4 24m12-23-4 24m12-23-4 24m-30-7 40-14" />
          <g className="desktop-doodle">
            <path d="M305 39l56 -20 -25 49 -9 -20 -22 -9 M327 48l34 -29 -40 25 -1 14 9 -6" />
            <path strokeDasharray="3 5" d="M320 61C314 106 267 78 286 66S296 111 255 95" />
          </g>
          {phase === "playing" && <path className="route" d={arrows[turn]} />}
        </svg>
        {players.map((player, seat) => {
          const position = positions[(seat - playerIndex + 4) % 4];
          return (
            <div key={player.id} data-seat={seat} className={`seat seat-${position}`}
              aria-current={phase === "playing" && seat === currentPlayerIndex}>
              <Sticker seat={seat} />
              <span title={player.name}>{seat === playerIndex ? "You" : player.vacant ? "Open" : player.name}</span>
              {player.kind === "computer" && <small className="computer-badge">Computer</small>}
              <b className="wins" aria-label={`${player.wins} wins`}>{player.wins}</b>
            </div>
          );
        })}
        <div className="turn" aria-live="polite">
          {phase === "paused" ? <b>Paused</b> : turn === 0 ? (
            <><b>Your Turn!</b><span>{canClaim ? "Four alike!" : `Pass to ${recipient}`}</span></>
          ) : <><b>{players[currentPlayerIndex].name}</b><span>{players[currentPlayerIndex].kind === "computer" ? "is thinking…" : "is playing"}</span></>}
        </div>
        <div className="desktop-doodle pencil" aria-hidden="true" />
        <p className="desktop-doodle reminder">Four of a kind?<br />Call THAPP!</p>
      </section>
      <aside className="hand-panel">
      {phase === "paused" && <p role="status" className="red text-center">
        Paused · Waiting for {missing.map((player) => player.vacant ? "a replacement" : player.name).join(", ")}
      </p>}
      <div className="flex justify-between items-center">
        <b>Your hand</b>
        <button className="sound-toggle" aria-label={silent ? "Enable sounds" : "Mute sounds"}
          onClick={() => { setMuted(!silent); setSilent(!silent); }}>
          {silent ? <VolumeX size={19} /> : <Volume2 size={19} />}
        </button>
        <span className="red -rotate-3">{matches} of 4 match</span>
      </div>
      <div id="hand" aria-label="Your slips">
        {hand.map((card, index) => (
          <button key={card.id} className="relative slip" disabled={!canPlay}
            aria-pressed={selected?.id === card.id}
            onClick={() => pick(index)}>
            <span className={card.title.length > 8 ? "long-title" : ""}>{card.title}</span>
          </button>
        ))}
      </div>
      <footer>
        {canClaim && (
          <button className="stamp claim" aria-label="Claim win" disabled={pending}
            onClick={() => send({ type: "claim_win" })}>THAPP!</button>
        )}
        {(!canClaim || selected) && (
          <button className="stamp" aria-label="Pass Card" disabled={!canPlay || !selected}
            onClick={pass}>
            {phase === "paused" ? "Paused" : turn !== 0 ? "Wait for your turn" : selected ? `Pass ${selected.title} to ${recipient}\u00a0→` : "Pick a slip to pass"}
          </button>
        )}
      </footer>
      {canPlay && <Shortcuts count={hand.length} onPick={pick} onPass={pass} />}
      </aside>
      {phase === "finished" && <WinnerModal snapshot={snapshot} pending={pending} onExit={leave}
        onVote={(ready) => send({ type: "rematch", ready })} onTitle={(title) => send({ type: "submit_title", title })} />}
    </main>
  );
}
