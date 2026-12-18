import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import {
  advance,
  gameKey,
  meterAt,
  newRound,
  place,
  readRound,
  relative,
  result,
  save,
  score,
  strikeError,
  targetPlan,
  tempo,
  windAt,
} from "./round";
import { available, clubs, recommend, shoot } from "./shots";
import { holes, makeHole, type Hole } from "./terrain";

const calm = { x: 0, y: 0 };

test("the timed swing reverses at full power or at the player's lock", () => {
  const began = 1123;
  const meter = { began, power: 1 };
  assert.deepEqual(meterAt(meter, began), { up: true, value: 0 });
  assert.deepEqual(meterAt(meter, began + tempo / 2), { up: true, value: 0.5 });
  assert.deepEqual(meterAt(meter, began + tempo), { up: false, value: 1 });
  assert.deepEqual(meterAt(meter, began + tempo * 2), { up: false, value: 0 });

  const locked = began + tempo / 4;
  const short = { ...meter, locked, power: 0.25 };
  assert.deepEqual(meterAt(short, locked), { up: false, value: 0.25 });
  assert.equal(meterAt(short, locked + tempo / 4).value, 0);
  assert.ok(meterAt(short, locked + tempo / 2).value < 0);
});

test("the strike window forgives small timing errors and caps misses on both sides", () => {
  for (const side of [-1, 1]) {
    assert.equal(Math.abs(strikeError(side * 0.032)), 0);
    assert.ok(Math.abs(strikeError(side * 0.112) - side * 0.5) < 1e-6);
    assert.equal(strikeError(side * 0.5), side);
  }
});

test("water and out of bounds cost the swing and one penalty, then replay the same lie", () => {
  const round = newRound(5, 8, 0, false);
  const hole = makeHole(5);
  for (const [lie, club, aim] of [
    ["water", 10, hole.teeAngle],
    ["out", 0, Math.PI / 2],
  ] as const) {
    const shot = shoot(hole, round.start, calm, { club, aim, shape: 0, power: 1 }, 0);
    assert.equal(hole.lie(shot.end.x, shot.end.y), lie);
    const retry = place(round, shot);
    assert.deepEqual(retry, { ...round, shots: 2 });
    const setup = recommend(hole, retry.start, calm);
    const next = place(retry, shoot(hole, retry.start, calm, setup, 0));
    assert.equal(next.shots, 3);
    assert.notDeepEqual(next.start, retry.start);
    assert.equal(score(next), 0);
  }
});

test("only holed strokes reach the card, and advancing keeps the chosen tee and score", () => {
  const initial = newRound(9, 17, 2, true);
  const h = makeHole(9, initial.teeBox);
  assert.deepEqual(initial.start, h.tee);
  let round = initial;
  for (let stroke = 1; stroke <= 8 && !round.scores[9]; stroke++) {
    const shot = shoot(h, round.start, calm, recommend(h, round.start, calm), 0);
    round = place(round, shot);
    assert.equal(round.shots, stroke);
    assert.equal(round.scores[9], shot.holed ? stroke : 0);
  }
  assert.ok(round.scores[9] > 0);
  assert.deepEqual(round.start, h.pin);
  assert.equal(initial.scores[9], 0);
  const next = advance(round);
  assert.deepEqual(next, { ...round, index: 10, shots: 0, start: makeHole(10, 2).tee });
  assert.equal(score(next), round.shots - h.par);
  next.scores = holes.map(({ par }) => par);
  assert.equal(relative(score(next)), "E");
  next.scores[1] -= 2;
  assert.equal(relative(score(next)), "-2");
  next.scores[0] += 3;
  assert.equal(relative(score(next)), "+1");
  assert.equal(result(1, 3), "Hole in one");
  assert.equal(result(3, 5), "Eagle");
  assert.equal(result(8, 4), "+4 on the hole");
});

function mockStorage(t: TestContext) {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });
  const data = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: data.get.bind(data), setItem: data.set.bind(data) },
  });
  return data;
}

test("the chosen golfer stays with the round across shots, hole changes and reloads", (t) => {
  mockStorage(t);
  const h = makeHole(0, 2);
  assert.equal(newRound(0, 17, 2, false).player, "dylan");
  for (const player of ["dylan", "jack", "romie"] as const) {
    let round = newRound(0, 17, 2, false, player);
    for (let stroke = 0; stroke < 8 && !round.scores[0]; stroke++) {
      round = place(round, shoot(h, round.start, calm, recommend(h, round.start, calm), 0));
      assert.equal(round.player, player);
    }
    assert.ok(round.scores[0]);
    const next = advance(round);
    assert.equal(next.player, player);
    save(next);
    assert.deepEqual(readRound(), next);
  }
});

test("legacy and unknown golfer IDs default to Dylan without losing the round", (t) => {
  const data = mockStorage(t);
  const round = advance(newRound(0, 8, 2, true, "jack"));
  round.scores[0] = 4;
  for (const player of [undefined, null, 0, "new-player", "constructor", ["jack"]]) {
    data.set(gameKey, JSON.stringify({ ...round, player }));
    assert.deepEqual(readRound(), { ...round, player: "dylan" });
  }
});

test("saved rounds restore the ball and wind, invalid data and blocked storage fail safely", (t) => {
  const data = mockStorage(t);
  assert.equal(readRound(), null);
  const start = { ...newRound(0, 17, 2, true), seed: 19.72 };
  const h = makeHole(0, 2);
  const wind = windAt(start.seed, 0);
  const round = place(start, shoot(h, start.start, wind, recommend(h, start.start, wind), 0));
  save(round);
  const saved = readRound();
  assert.ok(saved);
  assert.deepEqual(saved, round);
  assert.deepEqual(windAt(saved.seed, saved.index), wind);

  data.set(gameKey, "{");
  assert.equal(readRound(), null);
  for (const bad of [
    { index: 18 },
    { last: -1 },
    { teeBox: 6 },
    { scores: [0] },
    { scores: [2.5, ...round.scores.slice(1)] },
    { scores: [-1, ...round.scores.slice(1)] },
    { shots: 0.5 },
    { shots: -1 },
    { timed: "false" },
    { start: { x: 200, y: 1 } },
    { index: 5, teeBox: 0, start: { x: 10, y: 122 } },
  ]) {
    data.set(gameKey, JSON.stringify({ ...round, ...bad }));
    assert.equal(readRound(), null, JSON.stringify(bad));
  }
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() {
      throw new Error("blocked");
    },
  });
  assert.doesNotThrow(() => save(round));
  assert.equal(readRound(), null);
});

test("a map target accounts for wind, elevation and club limits without erasing shape", () => {
  const h: Hole = { ...makeHole(0), height: () => 0, lie: () => "fairway" };
  const setup = { club: 2, shape: 0.5, power: 0.8, aim: 0.2 };
  assert.deepEqual(targetPlan(h, h.tee, { x: 0.04, y: 0 }, calm, setup), setup);
  const target = { x: 0, y: 168 };
  const stock = targetPlan(h, h.tee, target, calm, setup);
  assert.equal(clubs[stock.club].carry, target.y);
  assert.equal(stock.power, 1);
  assert.equal(stock.shape, setup.shape);
  assert.ok(targetPlan(h, h.tee, target, { x: 0, y: -10 }, setup).club < stock.club);
  assert.ok(targetPlan(h, h.tee, target, { x: 0, y: 15 }, setup).club > stock.club);
  assert.ok(targetPlan({ ...h, height: (_, y) => y * 0.04 }, h.tee, target, calm, setup).club < stock.club);
  const bunker = targetPlan({ ...h, lie: () => "sand" }, h.tee, { x: -330, y: 0 }, calm, setup);
  assert.equal(bunker.club, available("sand")[0]);
  assert.equal(bunker.aim, -Math.PI / 2);
  assert.equal(bunker.power, 1);
});

test("a target on the green sets putting pace and ignores wind and shape", () => {
  const h: Hole = { ...makeHole(0), height: () => 0, lie: () => "green" };
  const target = { x: 7.5, y: 0 };
  const setup = { club: 3, shape: 1, power: 1, aim: 0 };
  const plan = targetPlan(h, h.tee, target, { x: 10, y: -12 }, setup);
  assert.deepEqual(plan, { club: 13, shape: 0, power: 0.5, aim: Math.PI / 2 });
  const uphill = targetPlan({ ...h, height: (x) => x * 0.02 }, h.tee, target, calm, setup);
  assert.ok(uphill.power > plan.power);
  const fringe = targetPlan({ ...h, lie: () => "fringe" }, h.tee, target, calm, plan);
  assert.deepEqual(fringe, plan);
});
