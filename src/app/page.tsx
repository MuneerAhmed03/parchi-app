"use client";
import Image from "next/image";
import Banner from "@/assets/parchi_banner-removebg.svg";
import StackedParchi from "@/components/StackedParchi";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import React, { useEffect, useState } from "react";
import { useRoom } from "@/context/SessionProvider";
import { useSearchParams } from "next/navigation";
import HelpModal from "@/components/HelpModal";

export default function Home() {
  return (
    <React.Suspense fallback={<p>Loading room…</p>}>
      <RoomEntry />
    </React.Suspense>
  );
}

function RoomEntry() {
  const { enterRoom, pending } = useRoom();
  const searchParams = useSearchParams();
  const roomIdParam = searchParams.get("join");
  const [isJoinRoom, setIsJoinRoom] = useState(false);
  const [createRoomForm, setCreateRoomForm] = useState({
    name: "",
  });
  const [joinRoomForm, setJoinRoomForm] = useState({
    name: "",
    roomId: "",
  });
  useEffect(() => {
    if (roomIdParam) {
      setJoinRoomForm((prev) => ({
        ...prev,
        roomId: roomIdParam,
      }));
      setIsJoinRoom(true);
    }
  }, [roomIdParam]);

  const handleInputChange =
    (formType: "create" | "join", field: string) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (formType === "create") {
        setCreateRoomForm((prev) => ({
          ...prev,
          [field]: e.target.value,
        }));
      } else {
        setJoinRoomForm((prev) => ({
          ...prev,
          [field]: e.target.value,
        }));
      }
    };

  const handleCreateRoom = () => enterRoom(createRoomForm.name);
  const handleJoinRoom = () =>
    enterRoom(joinRoomForm.name, joinRoomForm.roomId);

  return (
    <div className="min-h-screen flex flex-col">
      <HelpModal className="top" />
      <header className="w-full relative flex justify-center items-center py-4">
        <div className="relative w-full max-w-[500px] mx-auto">
          <Image
            src={Banner}
            alt="Banner"
            layout="responsive"
            width={500}
            height={216}
            className="w-full md:p-0 p-4"
          />
          <div className="absolute font-pencil inset-0 flex items-center justify-center">
            <h1 className="text-4xl font-bold text-[#1976d2] transform hover:scale-105 transition-transform drop-shadow-[2px_2px_2px_rgba(0,0,0,0.8)]">
              P a r c h i
            </h1>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center mb-20 font-pencil relative overflow-hidden">
        <div className="w-full max-w-[90vw] h-[60vh] relative">
          <div className="absolute inset-0 z-20">
            <StackedParchi count={4} />
          </div>
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-20">
            <Dialog>
              <DialogTrigger className="bg-white border-2 border-zinc-600 px-4 py-2   rotate-6 rounded-lg shadow-md text-primary hover:bg-gray-100 transition-colors min-w-32 min-h-12">
                Create Room
              </DialogTrigger>
              <DialogContent className="bg-white font-pencil">
                <DialogTitle className="text-center font-bold">
                  Create Room
                </DialogTitle>
                <div className="grid gap-4 place-items-center py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="name" className="text-right font-bold">
                      Enter Name
                    </Label>
                    <Input
                      id="name"
                      maxLength={32}
                      className="col-span-3"
                      value={createRoomForm.name}
                      onChange={handleInputChange("create", "name")}
                      autoComplete="off"
                      aria-autocomplete="none"
                    />
                  </div>
                  <button
                    className="w-full"
                    disabled={pending || !createRoomForm.name.trim()}
                    onClick={handleCreateRoom}
                  >
                    {pending ? "Creating…" : "Create Room"}
                  </button>
                </div>
              </DialogContent>
            </Dialog>
            <Dialog open={isJoinRoom} onOpenChange={setIsJoinRoom}>
              <DialogTrigger className="bg-white border-2 border-zinc-600 px-4 py-2 -rotate-6 rounded-lg shadow-md text-primary hover:bg-gray-100 transition-colors justify-items-stretch min-w-36 min-h-12">
                Join Room
              </DialogTrigger>
              <DialogContent className="bg-white font-pencil text-primary">
                <DialogTitle className="text-center font-bold">
                  Join Room
                </DialogTitle>
                <div className="grid gap-4 place-items-center py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="name" className="text-right font-bold">
                      Enter Name
                    </Label>
                    <Input
                      id="name"
                      maxLength={32}
                      className="col-span-3"
                      value={joinRoomForm.name}
                      onChange={handleInputChange("join", "name")}
                      autoComplete="off"
                      aria-autocomplete="none"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="roomId" className="text-right font-bold">
                      Enter Room ID
                    </Label>
                    <Input
                      id="roomId"
                      maxLength={5}
                      className="col-span-3"
                      value={joinRoomForm.roomId}
                      onChange={handleInputChange("join", "roomId")}
                      autoComplete="off"
                      aria-autocomplete="none"
                    />
                  </div>
                  <button
                    className="w-full"
                    disabled={
                      pending ||
                      !joinRoomForm.name.trim() ||
                      !/^[a-z0-9]{5}$/i.test(joinRoomForm.roomId)
                    }
                    onClick={handleJoinRoom}
                  >
                    {pending ? "Joining…" : "Join Room"}
                  </button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </main>
    </div>
  );
}
