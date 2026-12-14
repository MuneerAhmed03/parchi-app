"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useRoom } from "@/context/SessionProvider";
import HelpModal from "@/components/HelpModal";
import { Sticker } from "@/components/Notebook";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export default function Home() {
  return <Suspense fallback={<p>Loading room…</p>}><RoomEntry /></Suspense>;
}

function RoomEntry() {
  const { enterRoom, pending } = useRoom();
  const invite = useSearchParams().get("join");
  const [mode, setMode] = useState<"Create" | "Join" | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const joining = mode === "Join";

  useEffect(() => {
    if (invite) {
      setCode(invite);
      setMode("Join");
    }
  }, [invite]);

  return (
    <main className="notebook cover">
      <div className="flex items-center justify-between">
        <span className="red">Games period / 01</span>
        <HelpModal />
      </div>
      <div className="cover-art">
        <h1 className="wordmark">Parchi!</h1>
        <p>Four friends. Four matching slips.</p>
        <div className="friends">
          {[0, 1, 2, 3].map((seat) => <Sticker key={seat} seat={seat} />)}
        </div>
      </div>
      <div className="grid gap-6 justify-items-center pb-10">
        <button className="stamp" onClick={() => setMode("Create")}>Create Room</button>
        <button className="ink-link" onClick={() => setMode("Join")}>Join Room</button>
      </div>
      <Dialog open={!!mode} onOpenChange={(open) => !open && setMode(null)}>
        <DialogContent className="note">
          <DialogTitle>{mode} Room</DialogTitle>
          <form onSubmit={(event) => {
            event.preventDefault();
            enterRoom(name, joining ? code : undefined);
          }}>
            <label htmlFor="name">Your name</label>
            <input id="name" required maxLength={32} autoComplete="off" value={name}
              onChange={(event) => setName(event.target.value)} />
            {joining && <>
              <label htmlFor="roomId">Room code</label>
              <input id="roomId" required maxLength={5} autoComplete="off" value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())} />
            </>}
            <button className="stamp" disabled={pending || !name.trim() || (joining && !/^[a-z0-9]{5}$/i.test(code))}>
              {pending ? "Just a moment…" : `${mode} Room`}
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
