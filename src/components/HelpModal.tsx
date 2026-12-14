import { HelpCircle } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog";

export default function HelpModal() {
  return (
    <Dialog>
      <DialogTrigger className="tool" aria-label="How to play"><HelpCircle /></DialogTrigger>
      <DialogContent className="note">
        <DialogTitle>How to play Parchi</DialogTitle>
        <ol className="list-decimal pl-6 space-y-3">
          <li>Invite three friends. Each of you writes a different title.</li>
          <li>Everyone gets four slips. Collect four with the same title.</li>
          <li>On your turn, tap a slip, then pass it clockwise. Tap it again to deselect.</li>
          <li>When your hand is exactly four matching slips, hit <b className="red">THAPP!</b> You don’t have to wait for your turn.</li>
        </ol>
      </DialogContent>
    </Dialog>
  );
}
