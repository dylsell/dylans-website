import { course, holes, inside, type Point, surface } from "./course";

export type Lie = { point: Point; strokes: number; power?: number };
export type Card = { scores: number[]; best: number[]; active: number; lies: (Lie | null)[] };
const key = "baker-hill-golf-1";
export const fresh = (): Card => ({
  scores: holes.map(() => 0),
  best: holes.map(() => 0),
  active: 0,
  lies: holes.map(() => null),
});
const strokes = (n: number) => (Number.isSafeInteger(n) && n >= 0 && n <= 9999 ? n : 0);
export function readCard(): Card {
  const card = fresh();
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!data) return card;
    for (let i = 0; i < holes.length; i++) {
      card.scores[i] = strokes(data.scores?.[i]);
      card.best[i] = strokes(data.best?.[i]);
      const lie = data.lies?.[i];
      if (
        card.scores[i] ||
        !strokes(lie?.strokes) ||
        !Array.isArray(lie.point) ||
        lie.point.length !== 2 ||
        !lie.point.every(Number.isFinite)
      )
        continue;
      const c = course(i);
      if (inside(c.wall, lie.point[0], lie.point[1]) && surface(c, lie.point[0], lie.point[1]) !== "water")
        card.lies[i] = {
          strokes: lie.strokes,
          point: lie.point,
          power: strokes(lie.power) && lie.power <= 100 ? lie.power : undefined,
        };
    }
    if (holes[strokes(data.active)]) card.active = strokes(data.active);
  } catch {}
  return card;
}
export function saveCard(card: Card) {
  try {
    localStorage.setItem(key, JSON.stringify(card));
  } catch {}
}
export function nextOpen(scores: number[], from: number) {
  for (let j = 0; j < scores.length; j++) {
    const i = (j + from) % scores.length;
    if (!scores[i]) return i;
  }
  return -1;
}
export function record(card: Card, i: number, lie: Lie, sunk: boolean): Card {
  const { scores, best, lies } = {
    scores: card.scores.slice(),
    best: card.best.slice(),
    lies: card.lies.slice(),
  };
  const practice = !!scores[i];
  if (sunk) {
    if (!practice) scores[i] = lie.strokes;
    best[i] = Math.min(best[i] || Infinity, lie.strokes);
    lies[i] = null;
  } else if (!practice) lies[i] = lie;
  const next = nextOpen(scores, practice ? card.active : sunk ? i + 1 : i);
  return { scores, best, lies, active: next < 0 ? 0 : next };
}
