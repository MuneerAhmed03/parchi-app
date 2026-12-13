"use client";
import UserCard from "./user-card";
import Header from "./header";
import StatusBar from "./status-bar";
import { useRoom } from "@/context/SessionProvider";
import HelpModal from "../HelpModal";

const LobbyComponent = () => {
  const { snapshot, leave } = useRoom();
  if (!snapshot || snapshot.phase !== "lobby") return null;
  const playerSlots = Array.from(
    { length: 4 },
    (_, index) => snapshot.players[index],
  );
  const ready = snapshot.players.filter(
    (player) => player.isConnected && player.title,
  ).length;
  const tilt = [-2, 1, 2, -1];

  return (
    <div className="bg-[#ffa726] px-3 py-5 flex flex-col justify-around gap-5 overflow-hidden w-screen h-screen">
      <Header handleLeaveRoom={leave} />
      <HelpModal className="top" />
      <div className="grid gap-3 grid-cols-1 p-2 md:grid-cols-2 lg:gap-5 justify-center place-items-center w-full md:w-fit mx-auto max-md:overflow-y-auto">
        {playerSlots.map((player, index) =>
          player ? (
            <UserCard
              key={player.id}
              playerName={
                player.isConnected ? player.name : player.name + " (offline)"
              }
              playerStatus={player.title}
              tilt={tilt[index]}
              isCurrentPlayer={index === snapshot.playerIndex}
            />
          ) : (
            <UserCard
              key={index}
              playerName={null}
              playerStatus={null}
              isCurrentPlayer={false}
              tilt={tilt[index]}
            />
          ),
        )}
      </div>
      <StatusBar playersReady={ready} />
    </div>
  );
};

export default LobbyComponent;
