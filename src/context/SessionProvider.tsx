"use client";
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { Toaster, toast } from "react-hot-toast";
import { unlockAudio } from "@/lib/sound";
import {
  Action,
  endpoint,
  enter,
  latest,
  retryDelay,
  RoomMode,
  Session,
  session,
  Snapshot,
} from "@/lib/session";

const storageKey = "parchi.session.v2";
type State = {
  snapshot: Snapshot | null;
  pending: boolean;
  enterRoom: (name: string, roomId?: string, mode?: RoomMode) => Promise<void>;
  send: (action: Action) => void;
  leave: () => void;
};
const Context = createContext<State | null>(null);
export function useRoom() {
  const state = useContext(Context);
  if (!state) throw new Error("Room provider missing");
  return state;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [credentials, setCredentials] = useState<Session | null>();
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [connected, setConnected] = useState(false);
  const [pending, setPending] = useState(false);
  const socket = useRef<WebSocket | null>(null);
  const locked = useRef(false);
  const commandTimer = useRef<number>();

  useEffect(() => {
    window.addEventListener("pointerup", unlockAudio);
    window.addEventListener("keydown", unlockAudio);
    return () => {
      window.removeEventListener("pointerup", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };
  }, []);

  function lock(value: boolean) {
    window.clearTimeout(commandTimer.current);
    locked.current = value;
    setPending(value);
  }

  function reset() {
    const current = socket.current;
    socket.current = null;
    current?.close();
    lock(false);
    setSnapshot(null);
    setConnected(false);
    setCredentials(null);
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      toast.error("Browser storage unavailable");
    }
  }

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(storageKey);
      setCredentials(stored ? session(JSON.parse(stored)) : null);
    } catch {
      reset();
    }
  }, []);

  useEffect(() => {
    if (credentials === undefined) return;
    const route = !credentials
      ? "/"
      : !snapshot
        ? null
        : snapshot.phase === "lobby"
          ? "/lobby"
          : "/game";
    if (route && route !== path) router.replace(route);
  }, [credentials, snapshot, path, router]);

  useEffect(() => {
    if (!credentials) return;
    let disposed = false;
    let attempt = 0;
    let retry: number;
    let deadline: number;
    function connect() {
      if (disposed) return;
      let client: WebSocket;
      try {
        client = new WebSocket(endpoint("/ws", location.origin));
      } catch {
        reset();
        toast.error("Invalid server address");
        return;
      }
      socket.current = client;
      const active = () => !disposed && socket.current === client;
      deadline = window.setTimeout(() => client.close(), 10_000);
      client.onopen = () => {
        if (active())
          client.send(JSON.stringify({ type: "resume", ...credentials }));
      };
      client.onmessage = (event) => {
        if (!active()) return;
        try {
          const frame = JSON.parse(event.data);
          if (frame.type === "ack") {
            lock(false);
            return;
          }
          if (frame.type === "heartbeat") {
            window.clearTimeout(deadline);
            deadline = window.setTimeout(() => client.close(), 25_000);
            return;
          }
          if (frame.type === "error") {
            lock(false);
            toast.error(frame.message);
            return;
          }
          if (
            frame.type !== "snapshot" ||
            frame.data.roomId !== credentials?.roomId ||
            !frame.data.players?.[frame.data.playerIndex] ||
            !Array.isArray(frame.data.hand)
          ) {
            client.close();
            return;
          }
          window.clearTimeout(deadline);
          deadline = window.setTimeout(() => client.close(), 25_000);
          attempt = 0;
          setSnapshot((previous) => latest(previous, frame.data));
          setConnected(true);
        } catch {
          client.close();
        }
      };
      client.onclose = (event) => {
        if (!active()) return;
        window.clearTimeout(deadline);
        socket.current = null;
        lock(false);
        setConnected(false);
        if (event.code === 4001 || event.code === 1000) {
          reset();
          if (event.code === 4001)
            toast.error(event.reason || "Session expired");
          return;
        }
        retry = window.setTimeout(connect, retryDelay(attempt++));
      };
    }
    connect();
    return () => {
      disposed = true;
      window.clearTimeout(retry);
      window.clearTimeout(deadline);
      window.clearTimeout(commandTimer.current);
      socket.current?.close();
      socket.current = null;
    };
  }, [credentials]);

  async function enterRoom(name: string, roomId?: string, mode: RoomMode = "friends") {
    if (locked.current || credentials) return;
    lock(true);
    try {
      const result = await enter(name, roomId, mode);
      try {
        if (mode === "friends") localStorage.setItem("parchi.name", name.trim());
      } catch {
        toast.error("Your name could not be saved on this device");
      }
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(result));
      } catch {
        toast.error("Refresh recovery unavailable: enable browser storage");
      }
      setCredentials(result);
    } catch (error) {
      toast.error(
        error instanceof Error && !(error instanceof TypeError)
          ? error.message
          : "Cannot reach the game server",
      );
    } finally {
      lock(false);
    }
  }

  function send(action: Action) {
    if (locked.current || !snapshot) return;
    const client = socket.current;
    if (!connected || client?.readyState !== WebSocket.OPEN)
      return void toast.error("Reconnecting…");
    lock(true);
    client.send(
      JSON.stringify({
        ...action,
        version: snapshot.version,
        round: snapshot.round,
      }),
    );
    commandTimer.current = window.setTimeout(() => client.close(), 10000);
  }

  function leave() {
    if (
      socket.current?.readyState === WebSocket.OPEN &&
      connected &&
      !locked.current
    ) {
      lock(true);
      socket.current.send(JSON.stringify({ type: "room_exit" }));
      commandTimer.current = window.setTimeout(reset, 5000);
    } else if (!connected) reset();
  }

  const waiting = credentials && !connected;
  return (
    <Context.Provider value={{ snapshot, pending, enterRoom, send, leave }}>
      <Toaster containerStyle={{ zIndex: 10000 }} />
      {waiting ? (
        <div className="notebook grid place-content-center text-center gap-5">
          <p role="status">
            {snapshot ? "Reconnecting" : "Connecting"} to room{" "}
            {credentials.roomId}…
          </p>
          <button className="stamp" onClick={reset}>
            Return home
          </button>
        </div>
      ) : credentials !== undefined &&
        (path === "/" ? !credentials : snapshot) ? (
        children
      ) : null}
    </Context.Provider>
  );
}
