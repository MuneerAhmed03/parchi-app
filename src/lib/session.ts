export type RoomMode = "friends" | "solo";
export type Session = { roomId: string; token: string };
export type Snapshot = {
  roomId: string;
  mode?: RoomMode;
  hostSeatId?: string;
  canStart?: boolean;
  needsTitle?: boolean;
  version: number;
  round: number;
  phase: "lobby" | "playing" | "paused" | "finished";
  winner: string | null;
  result?: { seat: number; title: string };
  lastPass?: { version: number; from: number; to: number };
  currentPlayerIndex: number;
  playerIndex: number;
  hand: { id: string; title: string }[];
  players: {
    id: string;
    kind?: "human" | "computer";
    name: string;
    title: string | null;
    isConnected: boolean;
    vacant: boolean;
    wins: number;
    rematch: boolean;
  }[];
};
export type Action =
  | { type: "submit_title"; title: string }
  | { type: "play_card"; cardId: string }
  | { type: "claim_win" }
  | { type: "start_round" }
  | { type: "rematch"; ready: boolean };

export function session(value: unknown): Session {
  const data = value as Partial<Session> | null;
  if (
    typeof data?.roomId !== "string" ||
    !/^[A-Z0-9]{5}$/.test(data.roomId) ||
    typeof data.token !== "string" ||
    !/^[a-f0-9]{64}$/.test(data.token)
  )
    throw new Error("Invalid session");
  return { roomId: data.roomId, token: data.token };
}

export function endpoint(
  path: string,
  origin: string,
  configured = process.env.NEXT_PUBLIC_API_URL,
) {
  const url = new URL(path, configured || origin);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    (origin.startsWith("https:") && url.protocol !== "https:")
  ) {
    throw new Error("Invalid API address");
  }
  if (path === "/ws") url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  return url.href;
}

export function latest(current: Snapshot | null, next: Snapshot) {
  if (
    current &&
    (next.roomId !== current.roomId || next.version <= current.version)
  )
    return current;
  return next;
}

export function retryDelay(attempt: number) {
  return Math.min(8000, 1000 * 2 ** attempt) + Math.floor(Math.random() * 350);
}

export async function enter(playerName: string, roomId?: string, mode: RoomMode = "friends") {
  const path = roomId === undefined ? "/create-room" : "/join-room";
  const requestId = Array.from(
    crypto.getRandomValues(new Uint8Array(32)),
    (byte) => byte.toString(16).padStart(2, "0"),
  ).join("");
  const request = () =>
    fetch(endpoint(path, location.origin), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": requestId,
      },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        playerName: playerName.trim(),
        ...(mode === "solo" && !roomId ? { mode } : {}),
        roomId: roomId?.trim().toUpperCase(),
      }),
    });
  const response = await request().catch(request);
  const body = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(body?.message || "Server unavailable. Please try again.");
  return session(body);
}
