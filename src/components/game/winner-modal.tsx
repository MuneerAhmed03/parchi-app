import { Dialog, DialogContent, DialogTitle } from "../ui/dialog";
import { useEffect, useRef, useState } from "react";
import { Invite, Sticker } from "../Notebook";
import type { Snapshot } from "@/lib/session";

interface WinningModalProps {
  snapshot: Snapshot;
  pending: boolean;
  onExit: () => void;
  onVote: (ready: boolean) => void;
}

export default function WinnerModal({ snapshot, pending, onExit, onVote }: WinningModalProps) {
  const [showVote, setShowVote] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const { result, players, playerIndex, round, winner } = snapshot;
  const votes = players.filter((player) => player.rematch).length;
  const voted = players[playerIndex].rematch;

  useEffect(() => {
    const timer = window.setTimeout(() => setShowVote(true), 1400);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <Dialog open>
      <DialogContent className="note celebration text-center" hideClose
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          heading.current?.focus({ preventScroll: true });
        }}>
        <div className="paper-shower" aria-hidden="true">
          {Array.from({ length: 36 }, (_, index) => (
            <i key={index} style={{
              left: `${(index * 37) % 100}%`,
              animationDelay: `${(index * 79) % 1100}ms`,
              background: ["#ef7953", "#ffcc48", "#4782dc", "#2b956f"][index % 4],
            }} />
          ))}
        </div>
        {result && <div className="winning-mascot"><Sticker seat={result.seat} /></div>}
        <div className="stamp victory">THAPP!</div>
        <DialogTitle ref={heading} tabIndex={-1}>{winner} wins round {round}!</DialogTitle>
        {result && <div className="winning-slips" aria-label="Winning hand">
          {[0, 1, 2, 3].map((index) => (
            <div className="slip" key={index}><span>{result.title}</span></div>
          ))}
        </div>}
        <section aria-label="Room scoreboard">
          <b>Room wins</b>
          {players.map((player, seat) => (
            <div key={player.id} className="score-row">
              <Sticker seat={seat} />
              <span>{player.vacant ? "Open seat" : player.name}</span>
              <small>{!player.isConnected ? "Offline" : player.rematch ? "✓ Ready" : ""}</small>
              <b>{player.wins}</b>
            </div>
          ))}
        </section>
        {showVote && <>
          <button className="stamp" disabled={pending} aria-pressed={voted} onClick={() => onVote(!voted)}>
            {voted ? "Undo vote" : "Vote for rematch"} · {votes}/4
          </button>
          {players.some((player) => player.vacant) && <Invite roomId={snapshot.roomId} />}
        </>}
        <button className="ink-link" disabled={pending} onClick={onExit}>Leave room</button>
      </DialogContent>
    </Dialog>
  );
}
