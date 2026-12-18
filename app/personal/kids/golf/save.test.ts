import assert from "node:assert/strict";
import test from "node:test";
import { fresh, record, nextOpen, readCard, saveCard } from "./save";
import { course } from "./course";

test("a completed hole advances to the next unfinished hole, including on the back nine", () => {
  let card = fresh();
  card = record(card, 17, { point: [0, 0], strokes: 3 }, true);
  assert.equal(card.active, 0);
  for (let i = 0; i < 17; i++) card = record(card, i, { point: [0, 0], strokes: 3 }, true);
  assert.equal(nextOpen(card.scores, 0), -1);
  assert.deepEqual(card.scores, Array(18).fill(3));
});
test("practice improves a personal best without replacing the scorecard or other lies", () => {
  const first = record(fresh(), 0, { point: [0, 0], strokes: 4 }, true);
  const mid = record(first, 6, { point: [0, course(6).length - 18], strokes: 1, power: 42 }, false);
  const practice = record(mid, 0, { point: [0, 0], strokes: 2 }, true);
  assert.equal(practice.scores[0], 4);
  assert.equal(practice.best[0], 2);
  assert.equal(first.best[0], 4);
  assert.equal(practice.active, 6);
  assert.deepEqual(practice.lies, mid.lies);
});
test("save and resume retain power and position, discard impossible scores and out-of-bounds lies", (t) => {
  const old = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  let stored = "";
  Object.defineProperty(globalThis, "localStorage", {
    value: {
      getItem: () => stored,
      setItem: (_: string, value: string) => {
        stored = value;
      },
    },
    configurable: true,
  });
  t.after(() => {
    if (old) Object.defineProperty(globalThis, "localStorage", old);
    else Reflect.deleteProperty(globalThis, "localStorage");
  });
  const card = record(fresh(), 8, { point: [0, course(8).length - 10], strokes: 1, power: 15 }, false);
  saveCard(card);
  assert.deepEqual(readCard(), card);
  stored = JSON.stringify({
    ...card,
    scores: [-1, 5.7],
    lies: [{ point: [999, 42], strokes: 2 }],
    active: 1500,
  });
  assert.deepEqual(readCard(), fresh());
  stored = "{";
  assert.deepEqual(readCard(), fresh());
});
