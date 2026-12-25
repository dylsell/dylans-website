import { species } from "./species";

export const islands = ["Clover Glen", "Shell Bay", "Maple Mill", "Snowcap Peak", "Moonrise Woods"];
export const size = 30;
export const keeperAt = 4;
export const habitat = (id: number) => Math.floor(id / size);
export const keeper = (island: number) => [25, 57, 86, 118, 149][island];
export const isKeeper = (id: number) => keeper(habitat(id)) === id;
export const number = (id: number) => String(id + 1).padStart(3, "0");
export const path = "/arcade/wildlight/";
export const saveKey = "bradley-wildlight-v1";

export type Journey = {
  island: number;
  partner: number;
  visited: number[];
  // One entry per friend. Extra victories with that friend raise its level.
  wins: Record<number, number>;
};
export const team = (j: Journey) => Object.keys(j.wins).map(Number);
export const count = (j: Journey, island: number) => team(j).filter((id) => habitat(id) === island).length;
export const unlocked = (j: Journey, island: number) => island === 0 || keeper(island - 1) in j.wins;
export const level = (id: number, wins = 0) =>
  Math.min(30, 2 + habitat(id) * 2 + (isKeeper(id) ? 2 : 0) + Math.floor(wins / 2));
export const goals = (j: Journey) => [
  team(j).length > 1,
  team(j).length >= 10,
  j.visited.length === islands.length,
];

export function start(partner: number): Journey {
  return { island: 0, partner, visited: [0], wins: { [partner]: 0 } };
}

export function readSave(raw: string | null): Journey | null {
  if (!raw) return null;
  try {
    const j: Journey = JSON.parse(raw);
    if (
      !j ||
      !j.wins ||
      Array.isArray(j.wins) ||
      typeof j.wins !== "object" ||
      !Number.isInteger(j.partner) ||
      !Object.hasOwn(j.wins, j.partner) ||
      !Object.entries(j.wins).every(
        ([k, n]) =>
          Number.isInteger(+k) && String(+k) === k && !!species[+k] && Number.isSafeInteger(n) && n >= 0,
      ) ||
      !Array.isArray(j.visited) ||
      !j.visited.includes(0) ||
      !j.visited.includes(j.island) ||
      new Set(j.visited).size !== j.visited.length ||
      !j.visited.every((i) => Number.isInteger(i) && islands[i] && unlocked(j, i))
    )
      return null;
    if (
      !team(j).some((id) => id < 3) ||
      !team(j).every(
        (id) => j.visited.includes(habitat(id)) && (!isKeeper(id) || count(j, habitat(id)) > keeperAt),
      )
    )
      return null;
    return j;
  } catch {
    return null;
  }
}

export function travel(j: Journey, island: number) {
  if (!islands[island] || !unlocked(j, island)) return j;
  return { ...j, island, visited: j.visited.includes(island) ? j.visited : [...j.visited, island] };
}

// Keep a path to every missing species even when there's only one left.
// The local keeper stays on the field until its star has been recovered.
export function visitors(j: Journey, previous: number[] = [], random = Math.random) {
  const boss = keeper(j.island);
  const roster = Array.from({ length: size }, (_, i) => j.island * size + i);
  const chosen: number[] = [];
  if (!(boss in j.wins) && count(j, j.island) >= keeperAt) chosen.push(boss);
  const pool = roster.filter((id) => id !== boss || id in j.wins);
  while (chosen.length < 4) {
    const score = (id: number) => Number(id in j.wins) * 2 + Number(previous.includes(id));
    const min = Math.min(...pool.map(score));
    const next = pool.filter((id) => score(id) === min);
    const id = next[Math.floor(random() * next.length)];
    pool.splice(pool.indexOf(id), 1);
    chosen.push(id);
  }
  return chosen;
}

export type Element = (typeof species)[number]["element"];
export const moves: Record<Element, { name: string; beats: Element; ink: string }> = {
  Bloom: { name: "Leaf rush", beats: "Tide", ink: "#137346" },
  Tide: { name: "Wave crash", beats: "Flame", ink: "#195fa5" },
  Flame: { name: "Fire dash", beats: "Frost", ink: "#b83622" },
  Frost: { name: "Ice beam", beats: "Spark", ink: "#246278" },
  Spark: { name: "Bolt flash", beats: "Bloom", ink: "#995000" },
};
function power(attacker: number, defender: number) {
  const from = species[attacker].element,
    to = species[defender].element;
  return moves[from].beats === to ? 1.6 : moves[to].beats === from ? 0.8 : 1;
}
export type Battle = {
  wild: number;
  friend: number;
  max: number;
  hp: number;
  wildMax: number;
  wildHp: number;
  berry: boolean;
  turn: number;
  charged: boolean;
};
export function meet(j: Journey, wild: number): Battle {
  const friend = j.partner;
  const max = 78 + level(friend, j.wins[friend]) * 6;
  const island = habitat(wild);
  // Ease into the first two catches, then pace encounters by island.
  const wildMax = isKeeper(wild)
    ? 220 + island * 56
    : island === 0 && team(j).length < 3
      ? 90
      : 144 + island * 36;
  return { wild, friend, max, hp: max, wildMax, wildHp: wildMax, berry: true, turn: 0, charged: false };
}
export const ready = (b: Battle) => b.wildHp * 2 <= b.wildMax;
export type Attack = "strike" | "burst";

export function damage(b: Battle, attack: Attack) {
  // A strong partner still benefits from leveling, but can’t skip the
  // counterattack. Keepers withstand three plain strikes even at level 30.
  const limit = isKeeper(b.wild) ? Math.floor((b.wildMax - 1) / 6) : Math.floor(b.wildMax / 3);
  const base = Math.min(limit, 24 + Math.round((b.max - 78) / 2));
  if (attack === "strike") return base;
  return Math.round(base * 1.7 * power(b.friend, b.wild));
}
export function attack(b: Battle, kind: Attack): Battle {
  if (b.hp <= 0 || ready(b) || (kind === "burst" && !b.charged)) return b;
  // A tired creature waits to be caught, so Bradley can't knock it out by accident.
  const wildHp = Math.max(1, b.wildHp - damage(b, kind));
  return { ...b, wildHp, charged: kind === "strike", turn: b.turn + 1 };
}

function bigHit(wild: number, turn: number) {
  return isKeeper(wild) && turn % 3 === 2;
}

export function canGuard(b: Battle) {
  return b.hp > 0 && !ready(b) && bigHit(b.wild, b.turn + 1);
}

// Guard spends the turn without losing the special move. A berry doesn't
// advance the turn, so the warning remains until an attack or a block.
export function guard(b: Battle): Battle {
  return canGuard(b) ? { ...b, turn: b.turn + 1 } : b;
}

export function counter(b: Battle): Battle {
  if (ready(b)) return b;
  const base = 11 + level(b.wild) * 2 + (isKeeper(b.wild) ? 5 : 0);
  // Even a veteran partner needs to watch for a keeper's warning.
  const strength = bigHit(b.wild, b.turn) ? Math.max(base * 2.25, b.max * 0.6) : base;
  const hit = Math.round(strength * power(b.wild, b.friend));
  return { ...b, hp: Math.max(0, b.hp - hit) };
}
export function heal(b: Battle): Battle {
  return b.hp > 0 && b.hp < b.max && b.berry ? { ...b, berry: false, hp: b.max } : b;
}
export function capture(j: Journey, b: Battle): Journey {
  if (!ready(b) || b.hp <= 0) return j;
  const wins = { ...j.wins };
  wins[b.wild] ??= 0;
  wins[b.friend] += isKeeper(b.wild) ? 2 : 1;
  return { ...j, wins };
}
