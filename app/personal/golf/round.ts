import { type Point, type Hole, holes, tees, makeHole, distance, clamp } from "./terrain";
import { type Setup, type Shot, type Wind, clubRange, available } from "./shots";
import { type PlayerId, isPlayerId } from "./players";

export type Round = {
  player: PlayerId;
  first: number;
  last: number;
  index: number;
  teeBox: number;
  seed: number;
  shots: number;
  start: Point;
  scores: number[];
  timed: boolean;
};
export const gameKey = "baker.round.v1";
export function newRound(
  first: number,
  last: number,
  teeBox: number,
  timed: boolean,
  player: PlayerId = "dylan",
): Round {
  return {
    player,
    first,
    last,
    index: first,
    teeBox,
    timed,
    shots: 0,
    seed: Math.random() * 200,
    scores: Array(18).fill(0),
    start: makeHole(first, teeBox).tee,
  };
}
export function windAt(seed: number, index: number): Wind {
  const angle = seed + index * 2.39996,
    mph = 4 + Math.round(4 + 4 * Math.sin(seed * 33 + index * 3.55));
  return { x: mph * Math.sin(angle), y: mph * Math.cos(angle) };
}
export function score(round: Round) {
  return round.scores.reduce((total, n, i) => (n ? total + n - holes[i].par : total), 0);
}
export const relative = (n: number) => (n === 0 ? "E" : n > 0 ? "+" + n : String(n));
export function result(n: number, par: number) {
  if (n === 1) return "Hole in one";
  return (
    ["Albatross", "Eagle", "Birdie", "Par", "Bogey", "Double bogey", "Triple bogey"][n - par + 3] ||
    relative(n - par) + " on the hole"
  );
}
export function place(round: Round, shot: Shot) {
  const shots = round.shots + (shot.penalty ? 2 : 1);
  const scores = round.scores.slice();
  if (shot.holed) scores[round.index] = shots;
  return { ...round, scores, shots, start: shot.penalty ? round.start : shot.end };
}
export function advance(round: Round) {
  const index = round.index + 1;
  return { ...round, index, shots: 0, start: makeHole(index, round.teeBox).tee };
}
export function readRound(): Round | null {
  try {
    const r = JSON.parse(localStorage.getItem(gameKey) || "null");
    if (
      !r ||
      !Number.isInteger(r.index) ||
      !holes[r.index] ||
      !tees[r.teeBox] ||
      r.first > r.index ||
      r.index > r.last ||
      !holes[r.last] ||
      !holes[r.first] ||
      !Number.isFinite(r.start.x + r.start.y + r.seed + r.shots) ||
      !Array.isArray(r.scores) ||
      r.scores.length !== 18 ||
      !r.scores.every((n: number) => Number.isInteger(n) && n >= 0) ||
      !Number.isInteger(r.shots) ||
      r.shots < 0 ||
      typeof r.timed !== "boolean"
    )
      return null;
    if (["out", "water"].includes(makeHole(r.index, r.teeBox).lie(r.start.x, r.start.y))) return null;
    // Rounds saved before golfer selection still have a valid ball position and scorecard.
    if (!isPlayerId(r.player)) r.player = "dylan";
    return r;
  } catch {
    return null;
  }
}
export function save(round: Round) {
  try {
    localStorage.setItem(gameKey, JSON.stringify(round));
  } catch {
    /* Private browsing can disable storage. */
  }
}
export function targetPlan(hole: Hole, start: Point, p: Point, wind: Wind, original: Setup): Setup {
  const d = distance(start, p),
    lie = hole.lie(start.x, start.y);
  if (d < 0.08) return original;
  const aim = Math.atan2(p.x - start.x, p.y - start.y);
  const uphill = hole.height(p.x, p.y) - hole.height(start.x, start.y);
  if (lie === "green" || (original.club === 13 && d < 31)) {
    return { club: 13, power: Math.sqrt(clamp((d + uphill * 8) / 30, 0.001, 1)), aim, shape: 0 };
  }
  const reach = d * (1 - (wind.x * Math.sin(aim) + wind.y * Math.cos(aim)) * 0.006) + uphill;
  const options = available(lie).filter((i) => i !== 13);
  const club = options.filter((i) => clubRange(lie, i) >= reach).at(-1) ?? options[0];
  const ratio = reach / clubRange(lie, club);
  return {
    club,
    power: clamp(Math.max(0, ratio) ** (ratio < 0.78 ? 0.74 : 0.94), 0.035, 1),
    aim,
    shape: original.shape,
  };
}
// Time rather than frame count governs both passes of the swing meter.
export type Meter = { began: number; locked?: number; power: number };
export const tempo = 1340;
export function meterAt(state: Meter, now: number) {
  const up = state.locked === undefined && now < state.began + tempo;
  const value = up
    ? (now - state.began) / tempo
    : state.power - (now - (state.locked ?? state.began + tempo)) / tempo;
  return { up, value };
}
export function strikeError(value: number) {
  return Math.sign(value) * clamp((Math.abs(value) - 0.032) / 0.16, 0, 1);
}
