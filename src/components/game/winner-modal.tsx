import { Dialog, DialogContent, DialogTitle } from "../ui/dialog";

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
      <DialogContent className="note text-center">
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
