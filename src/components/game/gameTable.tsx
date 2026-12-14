"use client";

import { useState } from "react";
import { useRoom } from "@/context/SessionProvider";
import { NotebookHeader, Sticker } from "../Notebook";
import WinnerModal from "./winner-modal";

const positions = ["bottom", "left", "top", "right"];
const arrows = [
  "M144 284 C109 286 70 252 65 213 L55 231 M65 213 L81 225 M140 286 Q106 284 83 252",
  "M65 105 Q87 59 140 54 L126 46 M140 54 L128 65",
  "M260 54 Q318 61 334 108 L318 96 M334 108 L337 88",
  "M335 218 Q310 279 260 282 L273 270 M260 282 L276 289",
];

export default function GameTable() {
  const { snapshot, send, pending, leave } = useRoom();
  const [selection, setSelection] = useState<{ id: string; version: number } | null>(null);
  if (!snapshot || snapshot.phase === "lobby") return null;
  const { players, playerIndex, currentPlayerIndex, hand, phase, winner, version } = snapshot;
  const turn = (currentPlayerIndex - playerIndex + 4) % 4;
  const recipient = players[(playerIndex + 1) % 4].name;
  const canPlay = phase === "playing" && !pending && turn === 0;
  const selected = selection?.version === version ? hand.find((card) => card.id === selection.id) : null;
  const matches = Math.max(...hand.map((card) => hand.filter((other) => other.title === card.title).length));
  const canClaim = phase === "playing" && hand.length === 4 && matches === 4;
  const missing = players.filter((player) => !player.isConnected);

  return (
    <main className="notebook game">
      <NotebookHeader roomId={snapshot.roomId} round={snapshot.round} />
      <section className="board" aria-label="Table">
        <svg viewBox="0 0 400 334" preserveAspectRatio="none" aria-hidden="true">
          <path d="M55 51 L67 17 L73 54 L47 32 L85 33 Z M51 51 L67 18 M305 284 l24 -24 m-27 11 34 5 m-17 -25 3 40 M110 78 Q98 87 101 100 M112 87 Q106 92 107 100" />
          <path className="red" d="M306 30l-4 24m12-23-4 24m12-23-4 24m12-23-4 24m-30-7 40-14" />
          {phase === "playing" && <path className="red" d={arrows[turn]} />}
        </svg>
        {players.map((player, seat) => {
          const position = positions[(seat - playerIndex + 4) % 4];
          return (
            <div key={player.id} className={`seat seat-${position}`}
              aria-current={phase === "playing" && seat === currentPlayerIndex}>
              <Sticker seat={seat} />
              <span title={player.name}>{seat === playerIndex ? "You" : player.vacant ? "Open" : player.name}</span>
            </div>
          );
        })}
        <div className="turn" aria-live="polite">
          {phase === "paused" ? <b>Paused</b> : turn === 0 ? (
            <><b>Your Turn!</b><span>{canClaim ? "Four alike!" : `Pass to ${recipient}`}</span></>
          ) : <><b>{players[currentPlayerIndex].name}</b><span>is playing</span></>}
        </div>
      </section>
      {phase === "paused" && <p role="status" className="red text-center">
        Paused · Waiting for {missing.map((player) => player.vacant ? "a replacement" : player.name).join(", ")}
      </p>}
      <div className="flex justify-between items-center">
        <b>Your hand</b><span className="red -rotate-3">{matches} of 4 match</span>
      </div>
      <div id="hand" aria-label="Your slips">
        {hand.map((card) => (
          <button key={card.id} className="relative slip" disabled={!canPlay}
            aria-pressed={selected?.id === card.id}
            onClick={() => setSelection(selected?.id === card.id ? null : { id: card.id, version })}>
            <span className={card.title.length > 8 ? "long-title" : ""}>{card.title}</span>
          </button>
        ))}
      </div>
      <footer>
        {canClaim && (
          <button className="stamp" aria-label="Claim win" disabled={pending}
            onClick={() => send({ type: "claim_win" })}>THAPP!</button>
        )}
        {(!canClaim || selected) && (
          <button className="stamp" aria-label="Pass Card" disabled={!canPlay || !selected}
            onClick={() => selected && send({ type: "play_card", cardId: selected.id })}>
            {phase === "paused" ? "Paused" : turn !== 0 ? "Wait for your turn" : selected ? `Pass ${selected.title} to ${recipient}\u00a0→` : "Pick a slip to pass"}
          </button>
        )}
      </footer>
      <WinnerModal isOpen={phase === "finished"} winnerName={winner || ""} onClose={leave}
        canRestart={playerIndex === 0 && !missing.length && !pending}
        onPlayAgain={() => send({ type: "restart" })} />
    </main>
  );
}
