"use client";

import { useState } from "react";
import { toast } from "react-hot-toast";
import { useRoom } from "@/context/SessionProvider";
import { NotebookHeader, Sticker } from "../Notebook";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../ui/dialog";

export default function LobbyComponent() {
  const { snapshot, leave, send, pending } = useRoom();
  const [title, setTitle] = useState("");
  if (!snapshot || snapshot.phase !== "lobby") return null;
  const { players, playerIndex, roomId } = snapshot;
  const ready = players.filter((player) => player.isConnected && player.title).length;

  async function invite() {
    try {
      await navigator.clipboard.writeText(`${location.origin}/?join=${roomId}`);
      toast.success("Invitation copied");
    } catch {
      toast.error(`Share this room code: ${roomId}`);
    }
  }

  return (
    <main className="notebook register">
      <NotebookHeader roomId={roomId} round={0} />
      <div className="flex items-center justify-between gap-2">
        <h2>Attendance</h2>
        <button className="ink-link" onClick={invite}>Copy invite</button>
      </div>
      <ol>
        {[0, 1, 2, 3].map((seat) => {
          const player = players[seat];
          return (
            <li key={seat}>
              <span className="red">0{seat + 1}.</span>
              {player ? <Sticker seat={seat} /> : <span className="empty-seat">?</span>}
              <b>{player?.name ?? "Open seat"} {seat === playerIndex && "(you)"}</b>
              <span className="red">{!player ? "—" : !player.isConnected ? "Offline" : player.title ? "✓ Ready" : "Writing…"}</span>
            </li>
          );
        })}
      </ol>
      <p role="status">{ready} of 4 ready · Starts when everyone is ready</p>
      {players[playerIndex].title ? <p>Your title: <b>{players[playerIndex].title}</b></p> : (
        <Dialog>
          <DialogTrigger className="stamp">Submit Title</DialogTrigger>
          <DialogContent className="note">
            <DialogTitle>Write your slip</DialogTitle>
            <form onSubmit={(event) => {
              event.preventDefault();
              send({ type: "submit_title", title });
            }}>
              <label htmlFor="title">Pick a unique title, like Chai or Dosa.</label>
              <input id="title" required maxLength={32} value={title} autoComplete="off"
                onChange={(event) => setTitle(event.target.value)} />
              <button className="stamp" disabled={pending || !title.trim()}>Submit</button>
            </form>
          </DialogContent>
        </Dialog>
      )}
      <button className="ink-link" disabled={pending} onClick={leave}>Leave Room</button>
    </main>
  );
}
