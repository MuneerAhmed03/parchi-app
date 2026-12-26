import { Dialog, DialogContent, DialogTitle } from "../ui/dialog";
import { useEffect, useRef, useState } from "react";
import { Invite, Sticker } from "../Notebook";
import type { Snapshot } from "@/lib/session";

interface WinningModalProps {
  snapshot: Snapshot;
  pending: boolean;
  onExit: () => void;
  onVote: (ready: boolean) => void;
  onTitle: (title: string) => void;
}

export default function WinnerModal({ snapshot, pending, onExit, onVote, onTitle }: WinningModalProps) {
  const [showVote, setShowVote] = useState(false);
  const [title, setTitle] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const { result, players, playerIndex, round, winner } = snapshot;
  const people = players.filter((player) => player.kind !== "computer" && !player.vacant);
  const votes = people.filter((player) => player.rematch).length;
  const solo = snapshot.mode === "solo";
  const computers = 4 - people.length;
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
        <section aria-label="Leaderboard">
          <b>Leaderboard</b>
          {players.map((player, seat) => (
            <div key={player.id} className="score-row">
              <Sticker seat={seat} />
              <span>{player.vacant ? "Open seat" : player.name}</span>
              <small>{player.kind === "computer" ? "Computer" : !player.isConnected ? "Offline" : player.rematch ? "✓ Ready" : ""}</small>
              <b>{player.wins}</b>
            </div>
          ))}
        </section>
        {showVote && <>
          {snapshot.needsTitle ? <form onSubmit={(event) => { event.preventDefault(); onTitle(title); }}>
            <label htmlFor="rematch-title">Choose your slip for the next round</label>
            <input id="rematch-title" required maxLength={32} value={title} onChange={(event) => setTitle(event.target.value)} />
            <button className="stamp" disabled={pending || !title.trim()}>Submit Title</button>
          </form> : <button className="stamp" disabled={pending} aria-pressed={voted} onClick={() => onVote(!voted)}>
            {solo ? "Play again" : `${voted ? "Undo vote" : "Vote for rematch"} · ${votes}/${people.length}`}
          </button>}
          {!solo && computers > 0 && <small>{computers} computer {computers === 1 ? "player will" : "players will"} fill the next round.</small>}
          {!solo && players.some((player) => player.vacant || player.kind === "computer") && <Invite roomId={snapshot.roomId} />}
        </>}
        <button className="ink-link" disabled={pending} onClick={onExit}>Leave room</button>
      </DialogContent>
    </Dialog>
  );
}
