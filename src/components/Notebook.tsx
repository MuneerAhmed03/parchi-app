import { useRef, useState } from "react";
import { Share2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog";
import HelpModal from "./HelpModal";
import ExitButton from "./game/ExitButton";

function RobotPatch() {
  return (
    <g className="computer-badge" transform="translate(1 2) rotate(-12 20 20)" strokeWidth="3">
      <title>Computer player</title>
      <path fill="#fffdf3" stroke="#fffdf3" strokeWidth="7" d="M4 16H14L18 3H23L26 16H36V39H4Z" />
      <path d="M20 7V16M2 22V31M38 22V31" />
      <circle cx="20" cy="6" r="4" fill="#ff6254" />
      <rect x="5" y="13" width="30" height="25" rx="7" fill="#ffda65" />
      <rect x="10" y="19" width="20" height="12" rx="5" fill="#172c4a" />
      <path stroke="#fffdf3" d="M16 24v2m8-2v2" />
    </g>
  );
}

export function Sticker({ seat, computer = false }: { seat: number; computer?: boolean }) {
  const animal = ["Cat", "Frog", "Panda", "Bunny"][seat];
  return (
    <svg className="sticker" role="img" aria-label={computer ? `${animal}, computer player` : animal} viewBox="0 0 100 100"
      stroke="#172c4a" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      {seat === 0 && <>
        <path fill="#ffb04f" d="M14 50L12 14 39 31Q50 28 61 31L88 13 86 52C99 106 0 103 14 50Z" />
        <path fill="none" d="M44 32l2 8m8-9-1 10M6 62l15 2M7 75l13-5m74-8-15 2m14 11-13-5" />
      </>}
      {seat === 1 && <>
        <path fill="#91d66e" d="M12 48C4 23 38 18 45 37H55C63 16 95 24 88 49C116 103-17 102 12 48Z" />
        <path fill="#d4ed91" stroke="none" d="M22 79Q50 59 78 79Q51 95 22 79Z" />
      </>}
      {seat === 2 && <>
        <circle cx="20" cy="31" r="15" /><circle cx="80" cy="31" r="15" />
        <path fill="#fffaf0" d="M11 58C12 10 87 10 89 57C95 104 4 101 11 58Z" />
        <ellipse cx="32" cy="56" rx="10" ry="12" /><ellipse cx="68" cy="56" rx="10" ry="12" />
      </>}
      {seat === 3 && <>
        <path fill="#d9beff" d="M31 39C1 1 37-14 44 34H57C61-15 98 3 70 39C110 99-11 104 31 39Z" />
        <path fill="none" stroke="#c17bb6" strokeWidth="5" d="M34 29l-6-14m39 14 6-14" />
      </>}
      {[32, 68].map((position) => (
        <g key={position} stroke="none">
          <ellipse cx={position} cy={seat === 1 ? 43 : 55} rx="3.4" ry="4.7" fill={seat === 2 ? "white" : "#172c4a"} />
          <ellipse cx={position === 32 ? 26 : 74} cy="68" rx="6" ry="3" fill="#fa8e89" />
        </g>
      ))}
      <path fill="none" d={seat === 1 ? "M36 59Q51 73 65 58" : "M42 67Q46 72 50 65Q54 72 58 67M48 62h4l-2 3Z"} />
      {computer && <RobotPatch />}
    </svg>
  );
}

export function Invite({ roomId, compact = false, showRoomCode = false }: {
  roomId: string;
  compact?: boolean;
  showRoomCode?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState("");
  const [link, setLink] = useState("");

  async function copy() {
    const field = input.current;
    if (!field || !link) return;
    try {
      await navigator.clipboard.writeText(link);
      setFeedback("");
    } catch {
      if (!field.isConnected) return;
      field.focus({ preventScroll: true });
      field.select();
      field.setSelectionRange(0, link.length);
      let copied = false;
      try {
        copied = document.execCommand("copy");
      } catch {
        copied = false;
      }
      setFeedback(copied ? "" : "Copy the selected link using your device’s Copy command.");
    }
  }

  return (
    <Dialog onOpenChange={(open) => {
      if (open) setLink(`${location.origin}/?join=${roomId}`);
      setFeedback("");
    }}>
      <DialogTrigger className={compact ? "tool" : "ink-link"}
        aria-label={showRoomCode ? `Share room ${roomId}` : "Share room"}>
        {compact && <Share2 size={20} aria-hidden="true" />}
        {!compact && (showRoomCode ? <span className="inline-flex items-center gap-2">
          <span className="font-mono tracking-widest">{roomId}</span>
          <Share2 size={20} aria-hidden="true" />
        </span> : "Share room")}
      </DialogTrigger>
      <DialogContent className="note">
        <DialogTitle>Share room {roomId}</DialogTitle>
        {link && <QRCodeSVG value={link} title="Scan to join this room" className="mx-auto" size={184} marginSize={4} />}
        <input ref={input} readOnly aria-label="Invitation link" value={link} onFocus={(event) => event.target.select()} />
        <button className="stamp" onClick={copy}>Copy link</button>
        {link && typeof navigator.share === "function" && <button className="ink-link" onClick={async () => {
          try {
            await navigator.share({ title: "Join my Parchi game", url: link });
          } catch (error) {
            if (!(error instanceof DOMException && error.name === "AbortError")) setFeedback("Try copying the link instead.");
          }
        }}>Share with friends</button>}
        {feedback && <p role="status">{feedback}</p>}
      </DialogContent>
    </Dialog>
  );
}

export function NotebookHeader({ roomId, round, solo = false }: { roomId: string; round: number; solo?: boolean }) {
  return (
    <header className="book-header">
      <h1 className="wordmark">Parchi!</h1>
      <div className="room-code">
        {round > 0 && !solo && <span className="font-mono tracking-widest">{roomId}</span>}
        <div className="red">{solo ? (round ? `Solo · Round ${round}` : "Solo") : (round ? `Round ${round}` : "Lobby")}</div>
      </div>
      {round > 0 && !solo && <Invite roomId={roomId} compact />}
      <HelpModal />
      {round > 0 && <ExitButton />}
    </header>
  );
}
