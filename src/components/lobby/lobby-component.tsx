"use client";

import { useState } from "react";
import { useRoom } from "@/context/SessionProvider";
import { Invite, NotebookHeader, Sticker } from "../Notebook";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../ui/dialog";

export default function LobbyComponent() {
  const { snapshot, leave, send, pending } = useRoom();
  const [title, setTitle] = useState("");
  if (!snapshot || snapshot.phase !== "lobby") return null;
  const { players, playerIndex, roomId } = snapshot;
  const ready = players.filter((player) => player.isConnected && player.title).length;

  return (
    <main className="notebook register">
      <NotebookHeader roomId={roomId} round={0} />
      <section className="attendance">
      <div className="flex items-center justify-between gap-2">
        <h2>Attendance</h2>
        <Invite roomId={roomId} showRoomCode />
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
      </section>
      <section className="lobby-actions">
      <h2 className="desktop-doodle">Your slip</h2>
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
      </section>
    </main>
  );
}
