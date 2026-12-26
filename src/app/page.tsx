"use client";

import { Suspense, useEffect, useState } from "react";
import { Bot, LogIn, Plus } from "lucide-react";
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
  const [mode, setMode] = useState<"Create" | "Join" | "Solo" | null>(null);
  const [friendsName, setFriendsName] = useState("");
  const [soloName, setSoloName] = useState("");
  const [code, setCode] = useState("");
  const solo = mode === "Solo";
  const joining = mode === "Join";
  const name = solo ? soloName : friendsName;
  const setName = solo ? setSoloName : setFriendsName;

  useEffect(() => {
    try {
      setFriendsName(localStorage.getItem("parchi.name") ?? "");
    } catch {
      setFriendsName("");
    }
  }, []);

  useEffect(() => {
    if (invite) {
      setCode(invite);
      setMode("Join");
    }
  }, [invite]);

  return (
    <main className="notebook cover">
      <div className="cover-heading flex items-center justify-between">
        <span className="red">Games period / 01</span>
        <HelpModal />
      </div>
      <div className="cover-art">
        <svg className="desktop-doodle cover-sketch" viewBox="0 0 600 470" preserveAspectRatio="none" aria-hidden="true">
          <path d="M60 86L83 28 95 90 44 50 114 57 59 85M122 40l9-15m2 27 18-7" />
          <g transform="translate(188 3) scale(.68)">
            <path d="M461 60l99-35-40 83-18-34-41-14M502 74l58-49-67 44-3 23 15-11" />
            <path strokeDasharray="4 6" d="M490 94C454 146 397 86 438 75S435 135 386 124" />
          </g>
          <path className="red" transform="translate(26 10)" d="M463 425l12-35m1 37 12-35m0 37 12-34m1 36 11-34m-55 22 65-15" />
        </svg>
        <h1 className="wordmark">Parchi!</h1>
        <div className="friends">
          {[0, 1, 2, 3].map((seat) => <Sticker key={seat} seat={seat} />)}
        </div>
        <div className="desktop-doodle pencil" aria-hidden="true" />
      </div>
      <div className="cover-actions grid gap-6 justify-items-center pb-10">
        <div className="desktop-doodle sample-hand" aria-hidden="true">
          {[0, 1, 2, 3].map((index) => <div key={index} className="slip"><span>Chai</span></div>)}
        </div>
        <div className="cover-menu">
          <button className="stamp stamp-primary" onClick={() => setMode("Create")}>
            <Plus aria-hidden="true" /> Create Room
          </button>
          <button className="stamp stamp-join" onClick={() => setMode("Join")}>
            <LogIn aria-hidden="true" /> Join Room
          </button>
          <button className="solo-option" onClick={() => { setSoloName(""); setMode("Solo"); }}>
            <Bot aria-hidden="true" /> Play solo
          </button>
        </div>
      </div>
      <Dialog open={!!mode} onOpenChange={(open) => !open && setMode(null)}>
        <DialogContent className="note">
          <DialogTitle>{solo ? "Play solo" : `${mode} Room`}</DialogTitle>
          {solo && <p>A round against three computer players.</p>}
          <form onSubmit={(event) => {
            event.preventDefault();
            enterRoom(name, joining ? code : undefined, solo ? "solo" : "friends");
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
              {pending ? "Just a moment…" : (solo ? "Continue" : `${mode} Room`)}
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
