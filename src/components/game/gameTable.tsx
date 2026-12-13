"use client";
import { useState } from "react";
import { PlayerCard } from "./PlayerCard";
import { Card } from "./card";
import { useRoom } from "@/context/SessionProvider";
import WinnerModal from "./winner-modal";
import ExitButton from "./ExitButton";
import HelpModal from "../HelpModal";

const positions = ["left", "top", "right"] as const;
export default function GameTable() {
  const { snapshot: gameState, send, pending, leave } = useRoom();
  const [selection, setSelection] = useState<{
    id: string;
    version: number;
  } | null>(null);
  if (!gameState || gameState.phase === "lobby") return null;
  const {
    players,
    playerIndex,
    hand: cards,
    phase,
    winner,
    version,
  } = gameState;
  const board = [
    ...players.slice(playerIndex),
    ...players.slice(0, playerIndex),
  ];
  const selectedCard = selection?.version === version ? selection.id : null;
  const canPlay =
    phase === "playing" &&
    !pending &&
    gameState.currentPlayerIndex === playerIndex;
  const isWinning =
    phase === "playing" &&
    cards.length === 4 &&
    cards.every((card) => card.title === cards[0].title);
  const missing = players.filter((player) => !player.isConnected);
  return (
    <div>
      {phase === "paused" && (
        <div
          role="status"
          className="fixed top-1/3 z-40 bg-white rounded-lg p-3 left-1/2 -translate-x-1/2 text-center"
        >
          Paused · Room {gameState.roomId} · Waiting for{" "}
          {missing
            .map((player) => (player.vacant ? "a replacement" : player.name))
            .join(", ")}
        </div>
      )}
      <ExitButton />
      <HelpModal />
      <div
        className="
        relative w-full h-screen 
        flex items-center justify-center
        bg-gradient-to-br from-orange-400 to-orange-500
        transition-colors duration-500
      "
      >
        <div
          className="
        absolute inset-0 
        bg-[url('/felt-pattern.png')]
        md:opacity-10
        
      "
        />

        <div
          className="
        absolute inset-2 md:inset-8
        rounded-[100px]
        shadow-inner
        bg-black/5
      "
        />

        {board.slice(1).map((player, index) => {
          const isCurrentPlayer = gameState
            ? (gameState.currentPlayerIndex - gameState.playerIndex + 4) % 4 ===
              index + 1
            : false;

          return (
            <PlayerCard
              key={player.id}
              name={player.name}
              isCurrentPlayer={isCurrentPlayer}
              position={positions[index] as "top" | "bottom" | "left" | "right"}
            />
          );
        })}

        <div
          className="
    flex flex-col
    items-center
    gap-6
    mt-24 md:mt-0
  "
        >
          <button
            onClick={() =>
              selectedCard && send({ type: "play_card", cardId: selectedCard })
            }
            className="
      bg-white/90
      backdrop-blur-sm
      px-4 md:px-8 
      py-2 md:py-3 
      text-sm md:text-base
      rounded-full 
      font-semibold 
      text-gray-800 
      shadow-lg
      transition-all
      duration-300
      hover:bg-white
      hover:shadow-xl
      hover:scale-105
      active:scale-95
      disabled:opacity-50
      disabled:hover:scale-100
      disabled:cursor-not-allowed
      mt-6
    "
            disabled={!canPlay || selectedCard === null}
          >
            Pass Card
          </button>

          <button
            disabled={pending}
            onClick={() => send({ type: "claim_win" })}
            className={`
      mb-6
      bg-gradient-to-r
      from-yellow-400
      to-yellow-500
      text-white
      px-4 md:px-8 
      py-2 md:py-3 
      text-sm md:text-base
      rounded-full 
      font-bold
      shadow-lg
      transition-all
      duration-300
      hover:shadow-xl
      hover:scale-105
      hover:from-yellow-300
      hover:to-orange-300
      active:scale-95
      focus:outline-none
      focus:ring-2
      focus:ring-yellow-400
      focus:ring-offset-2
      z-10
      ${isWinning ? "" : "hidden"}`}
            aria-label="Claim win"
          >
            🎨 THAPP!
          </button>
        </div>

        <div
          id="hand"
          className="
        absolute 
        bottom-20
        md:bottom-4 
        left-1/2 
        -translate-x-1/2 
        flex 
        gap-2 md:gap-4
        md:p-4
        rounded-2xl
        bg-white/5
        backdrop-blur-sm
        mb-8
      "
        >
          {canPlay && !selectedCard && (
            <div className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap">
              <div className="bg-blue-500 text-white text-xs px-2 py-1 rounded-full animate-bounce">
                Your Turn!
              </div>
            </div>
          )}

          {cards.map((card) => (
            <Card
              key={card.id}
              value={card.title}
              selected={card.id === selectedCard}
              isTurn={canPlay}
              onClick={() => {
                setSelection(
                  card.id === selectedCard ? null : { id: card.id, version },
                );
              }}
            />
          ))}

          {gameState?.currentPlayerIndex != gameState?.playerIndex && (
            <div
              className="
            absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap
          "
            >
              <span className="bg-slate-200 text-black text-xs px-2 py-1 rounded-full animate-bounce">
                Wait for your turn
              </span>
            </div>
          )}
        </div>
        <WinnerModal
          isOpen={phase === "finished"}
          winnerName={winner || ""}
          onClose={leave}
          canRestart={playerIndex === 0 && !missing.length && !pending}
          onPlayAgain={() => send({ type: "restart" })}
        />
      </div>
    </div>
  );
}
