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
  const submitted = Boolean(players[playerIndex].title);
  const canFill = !solo && amHost && open > 0 && submitted;

  function status() {
    if (solo) return "Submit your slip to start.";
    if (!submitted) return null;
    if (!open) return `${ready} of 4 ready · Starts automatically`;
    if (ready < people.length) return `${ready} of ${people.length} ready`;
    if (!amHost) return `Waiting for ${host?.name ?? "the host"} to start`;
    return `${open} computer ${open === 1 ? "player will" : "players will"} fill the table.`;
  }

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
            const occupied = player && !player.vacant;
            const label = occupied && !computer && (player.isConnected ? player.title || "Writing…" : "Offline");
            return (
              <li key={seat} className={occupied ? undefined : "vacant"}>
                <span className="red">0{seat + 1}.</span>
                {occupied ? <Sticker seat={seat} computer={computer} /> : <span className="empty-seat" aria-hidden="true" />}
                <b title={player?.name}><span>{occupied ? player.name : "Open seat"}</span>{seat === playerIndex && " (you)"}</b>
                {label && <span className="red seat-status" title={player.title || undefined}>{label}</span>}
              </li>
            );
          })}
        </ol>
      </section>
      <section className="lobby-actions">
        <h2 className="desktop-doodle">{submitted ? "Your table" : "Your slip"}</h2>
        {!submitted && (
          <Dialog>
            <DialogTrigger className="stamp">Submit Title</DialogTrigger>
            <DialogContent className="note">
              <DialogTitle>Write your slip</DialogTitle>
              <form onSubmit={(event) => { event.preventDefault(); send({ type: "submit_title", title }); }}>
                <input id="title" aria-label="Slip title" required maxLength={32} value={title} autoComplete="off" onChange={(event) => setTitle(event.target.value)} />
                <button className="stamp" disabled={pending || !title.trim()}>Submit</button>
              </form>
            </DialogContent>
          </Dialog>
        )}
        {canFill && (
          <button className="stamp" disabled={pending || !snapshot.canStart} onClick={() => send({ type: "start_round" })}>Start now</button>
        )}
        <p role="status">{status()}</p>
        <button className="ink-link" disabled={pending} onClick={leave}>{solo ? "Leave game" : "Leave Room"}</button>
      </section>
    </main>
  );
}
