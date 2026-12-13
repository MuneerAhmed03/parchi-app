import test from "node:test";
import assert from "node:assert/strict";
import { session, latest, endpoint, retryDelay } from "../src/lib/session.ts";

test("session storage contains credentials, not the previous hand", () => {
  const valid = { roomId: "AB123", token: "a".repeat(64) };
  assert.deepEqual(session({ ...valid, hand: ["private"] }), valid);
  assert.throws(() => session({ ...valid, token: "" }));
  assert.throws(() => session(null));
});
test("ignore stale and cross-room snapshots", () => {
  const current = { roomId: "AB123", version: 20 };
  assert.equal(latest(current, { ...current, version: 19 }), current);
  assert.equal(latest(current, { roomId: "OTHER", version: 30 }), current);
  assert.equal(latest(current, { ...current, version: 21 }).version, 21);
});
test("select secure WebSockets, reject mixed content and cap backoff", () => {
  assert.equal(
    endpoint("/ws", "https://game.example", ""),
    "wss://game.example/ws",
  );
  assert.equal(
    endpoint("/ws", "http://localhost:3000", "http://localhost:8082"),
    "ws://localhost:8082/ws",
  );
  assert.throws(() =>
    endpoint("/ws", "https://game.example", "http://api.example"),
  );
  assert.ok(retryDelay(10) < 8350);
});
