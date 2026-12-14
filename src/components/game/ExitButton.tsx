import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { LogOut } from "lucide-react";
import { useRoom } from "@/context/SessionProvider";

export default function ExitButton() {
  const { leave, pending } = useRoom();
  return (
    <Dialog>
      <DialogTrigger className="tool" aria-label="Exit game">
        <LogOut className="w-6 h-6 text-red-600" />
      </DialogTrigger>
      <DialogContent className="note">
        <DialogHeader>
          <DialogTitle className="text-xl md:text-2xl font-bold text-center text-primary">
            Exit Game
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 p-4">
          <p className="text-center text-gray-700 text-sm md:text-base">
            Are you sure you want to leave the game?
          </p>
          <div className="flex justify-center gap-4">
            <button
              disabled={pending}
              onClick={leave}
              className="ink-link red"
            >
              Yes
            </button>
            <DialogTrigger className="ink-link">
              No
            </DialogTrigger>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
