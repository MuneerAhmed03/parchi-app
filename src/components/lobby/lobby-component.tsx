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
  const solo = snapshot.mode === "solo";
  const people = players.filter((player) => player.kind !== "computer" && !player.vacant);
  const ready = people.filter((player) => player.isConnected && player.title).length;
  const open = 4 - people.length;
  const host = players.find((player) => player.id === snapshot.hostSeatId);
  const amHost = players[playerIndex].id === snapshot.hostSeatId;
  const waiting = people.filter((player) => !player.isConnected || !player.title);
  const status = solo ? "Write your slip to begin. Three computer players are ready." :
    people.length === 4 ? `${ready} of 4 ready · Starts when everyone is ready` :
    waiting.length ? `${ready} of ${people.length} players ready · Waiting for ${waiting.map((player) => player.name).join(", ")}` :
    amHost ? "Ready to start, or keep inviting friends." : `Waiting for ${host?.name ?? "the host"} to start`;

  return (
    <main className="notebook register">
      <NotebookHeader roomId={roomId} round={0} solo={solo} />
      <section className="attendance">
        <div className="flex items-center justify-between gap-2">
          <h2>{solo ? "Your table" : "Attendance"}</h2>
          {!solo && <Invite roomId={roomId} showRoomCode />}
        </div>
        <ol>
          {[0, 1, 2, 3].map((seat) => {
            const player = players[seat];
            const computer = player?.kind === "computer";
            const label = !player || player.vacant ? "—" : computer ? "Computer" : !player.isConnected ? "Offline" : player.title ? "✓ Ready" : "Writing…";
            return (
              <li key={seat}>
                <span className="red">0{seat + 1}.</span>
                {player && !player.vacant ? <Sticker seat={seat} /> : <span className="empty-seat">?</span>}
                <b>{player?.vacant ? "Open seat" : player?.name ?? "Open seat"} {seat === playerIndex && "(you)"}</b>
                <span className="red">{label}</span>
              </li>
            );
          })}
        </ol>
      </section>
      <section className="lobby-actions">
        <h2 className="desktop-doodle">Your slip</h2>
        <p role="status">{status}</p>
        {players[playerIndex].title ? <p>Your title: <b>{players[playerIndex].title}</b></p> : (
          <Dialog>
            <DialogTrigger className="stamp">Submit Title</DialogTrigger>
            <DialogContent className="note">
              <DialogTitle>Write your slip</DialogTitle>
              <form onSubmit={(event) => { event.preventDefault(); send({ type: "submit_title", title }); }}>
                <label htmlFor="title">Pick a unique title, like Chai or Dosa.</label>
                <input id="title" required maxLength={32} value={title} autoComplete="off" onChange={(event) => setTitle(event.target.value)} />
                <button className="stamp" disabled={pending || !title.trim()}>Submit</button>
              </form>
            </DialogContent>
          </Dialog>
        )}
        {!solo && amHost && people.length < 4 && players[playerIndex].title && <div className="start-now">
          <button className="stamp" disabled={pending || !snapshot.canStart} onClick={() => send({ type: "start_round" })}>Start now</button>
          <p>{open} computer {open === 1 ? "player will" : "players will"} fill the table.</p>
        </div>}
        <button className="ink-link" disabled={pending} onClick={leave}>{solo ? "Leave game" : "Leave Room"}</button>
      </section>
    </main>
  );
}
