import { useEffect, useLayoutEffect, useRef } from "react";
import type { Snapshot } from "@/lib/session";
import { sound } from "@/lib/sound";

function animatePass(snapshot: Snapshot, origin?: DOMRect) {
  const pass = snapshot.lastPass;
  if (!pass || !Element.prototype.animate) return;
  const incoming = pass.to === snapshot.playerIndex
    ? document.querySelector("#hand .slip:last-child") : null;
  const start = origin ?? document.querySelector(`[data-seat="${pass.from}"]`)?.getBoundingClientRect();
  const end = (incoming ?? document.querySelector(`[data-seat="${pass.to}"]`))?.getBoundingClientRect();
  if (!start || !end) return;
  const paper = document.createElement("div");
  paper.className = "flying-slip";
  paper.setAttribute("aria-hidden", "true");
  document.body.append(paper);
  const left = start.left + start.width / 2;
  const top = start.top + start.height / 2;
  const right = end.left + end.width / 2;
  const bottom = end.top + end.height / 2;
  const flight = paper.animate([
    { transform: `translate(${left}px,${top}px) rotate(-8deg) scale(${origin ? 1.4 : .75})` },
    { transform: `translate(${left}px,${top - 13}px) rotate(8deg) scale(.8)`, offset: .22 },
    { transform: `translate(${(left + right) / 2}px,${(top + bottom) / 2 - 42}px) rotate(-18deg)`, offset: .6 },
    { transform: `translate(${right}px,${bottom}px) rotate(6deg) scale(.7)` },
  ], { duration: 410, easing: "ease-in-out" });
  flight.onfinish = flight.oncancel = () => paper.remove();
  incoming?.animate([
    { transform: "scale(.5,.18) rotate(9deg)", opacity: 0 },
    { transform: "scale(.5,.18) rotate(9deg)", opacity: 0, offset: .66 },
    { transform: "scale(.95,.45)", opacity: 1, offset: .8 },
    { opacity: 1 },
  ], { duration: 600 });
}

export function useTableEffects(snapshot: Snapshot | null) {
  const previous = useRef<Snapshot | null>(null);
  const origin = useRef<DOMRect>();
  const mine = snapshot?.phase === "playing" && snapshot.currentPlayerIndex === snapshot.playerIndex;

  useEffect(() => {
    const title = document.title;
    if (mine) document.title = "Your turn! — Parchi";
    return () => { document.title = title; };
  }, [mine]);

  useLayoutEffect(() => {
    const prior = previous.current;
    previous.current = snapshot;
    if (!snapshot || snapshot.phase === "lobby" || prior === snapshot) return;
    const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pass = snapshot.lastPass;
    if (prior && snapshot.round > prior.round && motion) {
      document.querySelector(".game")?.animate?.([
        { transform: "perspective(1300px) rotateY(-75deg)", opacity: .25 },
        { transform: "perspective(1300px) rotateY(0)", opacity: 1 },
      ], { duration: 530, easing: "ease-out" });
    }
    if (prior && pass && pass.version === snapshot.version && prior.version < pass.version) {
      if (motion) animatePass(snapshot, pass.from === snapshot.playerIndex ? origin.current : undefined);
      sound("paper");
    }
    origin.current = undefined;
    if (mine && (!prior || prior.phase !== "playing" || prior.currentPlayerIndex !== snapshot.playerIndex))
      sound("turn");
    if (prior?.phase === "playing" && snapshot.phase === "finished") sound("slap");
  }, [snapshot, mine]);

  return () => {
    origin.current = document.querySelector('#hand [aria-pressed="true"]')?.getBoundingClientRect();
  };
}
