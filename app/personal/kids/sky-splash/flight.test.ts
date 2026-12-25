import test from "node:test";
import assert from "node:assert/strict";
import { commands, flight, steer, tick } from "./flight";
test("spoken phrases and repeated directions", () => {
  assert.deepEqual(commands("Go faster, slow down, speed up, spray water!"), [
    "Faster",
    "Slower",
    "Faster",
    "Spray",
  ]);
  assert.deepEqual(commands("up up and down"), ["Up", "Up", "Down"]);
  assert.deepEqual(commands("a firefighter"), []);
});
test("practice, waiting for aim, pause and replay", () => {
  const f = flight();
  const advance = () => {
    for (let i = 0; i < 500; i++) tick(f, 0.025);
  };
  steer(f, "Up");
  steer(f, "Spray");
  advance();
  assert.equal(f.saved, 0);
  steer(f, "Go");
  advance();
  steer(f, "Spray");
  advance();
  assert.equal(f.saved, 0);
  steer(f, "Pause");
  const paused = { ...f };
  advance();
  assert.deepEqual(f, paused);
  steer(f, "Go");
  for (const move of ["Down", "Up", "Down", "Down", "Up"] as const) {
    steer(f, move);
    advance();
    steer(f, "Spray");
    advance();
  }
  assert.equal(f.phase, "won");
  assert.equal(f.saved, 5);
  steer(f, "Go");
  assert.equal(f.saved, 0);
});
