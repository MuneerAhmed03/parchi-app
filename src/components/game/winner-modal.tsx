import { Dialog, DialogContent, DialogTitle } from "../ui/dialog";
import { Sticker } from "../Notebook";

interface WinningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPlayAgain: () => void;
  canRestart: boolean;
  winnerName: string;
}

export default function WinnerModal({ isOpen, onClose, onPlayAgain, canRestart, winnerName }: WinningModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="note celebration text-center">
        <div className="paper-shower" aria-hidden="true">
          {Array.from({ length: 36 }, (_, index) => (
            <i key={index} style={{
              left: `${(index * 37) % 100}%`,
              animationDelay: `${(index * 79) % 1100}ms`,
              background: ["#ef7953", "#ffcc48", "#4782dc", "#2b956f"][index % 4],
            }} />
          ))}
        </div>
        <div className="friends" aria-hidden="true">
          {[0, 1, 2, 3].map((seat) => <Sticker key={seat} seat={seat} />)}
        </div>
        <div className="stamp victory">THAPP!</div>
        <DialogTitle>{winnerName} wins!</DialogTitle>
        <button className="ink-link" disabled={!canRestart} onClick={onPlayAgain}>
          {canRestart ? "Play Again" : "Waiting for host and players"}
        </button>
        <button onClick={onClose}>Exit</button>
      </DialogContent>
    </Dialog>
  );
}
