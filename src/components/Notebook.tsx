import Image from "next/image";
import HelpModal from "./HelpModal";
import ExitButton from "./game/ExitButton";

export function Sticker({ seat }: { seat: number }) {
  return <Image className="sticker" src={`/user-avtars/avtar${seat * 2 + 1}.png`}
    width={96} height={96} unoptimized alt="" />;
}

export function NotebookHeader({ roomId, round }: { roomId: string; round: number }) {
  return (
    <header className="book-header">
      <h1 className="wordmark">Parchi!</h1>
      <div className="room-code">
        <span className="font-mono tracking-widest">{roomId}</span>
        <div className="red">{round ? `Round ${round}` : "Lobby"}</div>
      </div>
      <HelpModal />
      {round > 0 && <ExitButton />}
    </header>
  );
}
