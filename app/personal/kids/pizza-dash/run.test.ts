import assert from "node:assert/strict";
import test from "node:test";
import { Run, boostTime, jumpTime, slideTime, speedAt, zoneLength, zones } from "./run";
import type { Direction, Event, Item, Row } from "./run";

function emptyTrack() {
  const run = new Run(13);
  run.rows = [];
  run.items = [];
  return run;
}

function place(run: Run, kind: Item["kind"], ahead = 0.2, lane = 0, y = 0.83) {
  run.items.push({ at: run.distance + ahead, kind, lane, y });
}

function types(events: Event[]) {
  return events.map((event) => event.type);
}

test("lane changes interpolate, respect both edges and accept two rapid swipes", () => {
  const run = emptyTrack();
  assert.equal(run.move("left"), "lane");
  run.step(0.08);
  assert.ok(run.x < 0 && run.x > -1 && run.lean < 0);
  assert.equal(run.move("left"), undefined);
  run.step(0.15);
  assert.equal(run.x, -1);
  run.move("right");
  run.move("right");
  assert.equal(run.move("right"), undefined);
  run.step(0.4);
  assert.equal(run.x, 1);
  assert.ok(run.lean > 0);
});

test("jump arcs allow steering, reject double jumps and buffer one near-landing swipe", () => {
  const run = emptyTrack();
  assert.equal(run.move("up"), "jump");
  run.move("left");
  run.step(jumpTime / 2);
  assert.equal(run.x, -1);
  assert.ok(run.height > 1.9);
  const left = run.jump;
  run.move("up");
  assert.equal(run.jump, left);
  run.step(left - 0.1);
  run.move("up");
  assert.deepEqual(types(run.step(0.2)), ["land"]);
  assert.ok(run.height > 0 && run.jump > jumpTime / 2);
  assert.deepEqual(types(run.step(jumpTime * 2)), ["land"]);
  assert.equal(run.height, 0);
});

test("sliding cancels a queued jump and can itself be interrupted by a jump", () => {
  const run = emptyTrack();
  run.move("up");
  run.step(jumpTime - 0.12);
  run.move("up");
  assert.equal(run.move("down"), "slide");
  assert.equal(run.height, 0);
  run.step(0.2);
  assert.ok(run.slide > 0 && !run.jump);
  run.move("up");
  assert.equal(run.slide, 0);
  run.move("down");
  run.step(slideTime + 0.05);
  assert.equal(run.slide, 0);
});

test("coaching allows a reaction delay and teaches all four moves through the first boost", () => {
  for (const fps of [12, 60, 120]) {
    const run = new Run(19);
    const moves: Direction[] = [];
    for (let frame = 0; frame < fps * 30 && !run.pizzas; frame++) {
      const hint = run.hint;
      if (hint) {
        const before = run.time;
        run.step(0.65);
        assert.ok(run.time - before < 0.65, "the tutorial slows down while waiting");
        assert.equal(run.hint, hint);
        moves.push(hint);
        run.move(hint);
        assert.equal(run.hint, null);
      }
      run.step(1 / fps);
    }
    assert.deepEqual(moves.slice(0, 4), ["left", "right", "up", "down"]);
    assert.equal(moves.length, 7);
    assert.equal(run.pizzas, 1);
    assert.equal(run.hint, null);
    assert.equal(run.hearts, 3);
    assert.equal(run.slices, 0);
  }
});

test("after an early jump the next Up prompt waits until the swipe can be buffered", () => {
  const run = new Run(17);
  for (let i = 0; i < 60 * 12 && run.distance < 72; i++) {
    if (run.hint) run.move(run.hint);
    run.step(1 / 60);
  }
  run.move("up");
  for (let i = 0; i < 60 && !run.hint; i++) run.step(1 / 60);
  assert.equal(run.hint, "up");
  assert.ok(run.jump > 0, "the first jump is still landing");
  run.move("up");
  assert.equal(run.hint, null);
  const events = types(run.step(1.9));
  assert.ok(events.includes("land") && events.includes("slice"));
  assert.equal(run.hearts, 3);
});

test("each obstacle requires the right gesture, including across a delayed frame", () => {
  for (const kind of ["crate", "jump", "slide"] as const) {
    for (const direction of ["left", "right", "up", "down"] as const) {
      const run = emptyTrack();
      place(run, kind, 4);
      run.move(direction);
      const events = types(run.step(0.8));
      const clears =
        kind === "crate"
          ? direction === "left" || direction === "right"
          : kind === "jump"
            ? direction === "up"
            : direction === "down";
      assert.equal(events.includes("hit"), !clears, kind + " / " + direction);
    }
  }
});

test("a shield blocks one hit and recovery time protects against an overlapping obstacle", () => {
  const run = emptyTrack();
  place(run, "shield");
  run.step(0.1);
  assert.ok(run.shield);
  place(run, "jump");
  place(run, "slide");
  assert.deepEqual(types(run.step(0.2)), ["block", "smash"]);
  assert.equal(run.hearts, 3);
  assert.equal(run.shield, false);
  run.step(run.grace + 0.05);
  place(run, "crate");
  place(run, "slide");
  assert.deepEqual(types(run.step(0.1)), ["hit", "smash"]);
  assert.equal(run.hearts, 2);
});

test("three separate hits end the run exactly once and freeze subsequent inputs", () => {
  const run = new Run(23);
  const events = types(run.step(45));
  assert.equal(events.filter((type) => type === "hit").length, 3);
  assert.equal(events.filter((type) => type === "over").length, 1);
  assert.equal(events.at(-1), "over");
  assert.equal(run.hearts, 0);
  const snapshot = structuredClone(run);
  run.move("left");
  run.move("up");
  assert.deepEqual(run.step(1), []);
  assert.deepEqual(structuredClone(run), snapshot);
});

test("coins require the correct lane and height and a miss breaks a streak", () => {
  const run = emptyTrack();
  place(run, "coin");
  place(run, "coin", 2);
  place(run, "coin", 4, 1);
  place(run, "coin", 6, 0, 2.1);
  assert.deepEqual(types(run.step(0.3)), ["coin", "coin"]);
  assert.equal(run.streak, 2);
  run.step(0.6);
  assert.equal(run.coins, 2);
  assert.equal(run.streak, 0);
});

test("eight slices make one pizza, boost speed, attract coins and protect the exit", () => {
  const run = emptyTrack();
  for (let slice = 1; slice <= 8; slice++) {
    place(run, "slice");
    assert.deepEqual(types(run.step(1 / 60)), slice === 8 ? ["slice", "pizza"] : ["slice"]);
    assert.equal(run.slices, slice % 8);
  }
  assert.equal(run.pizzas, 1);
  assert.equal(run.boost, boostTime);
  place(run, "coin", 2.5, 1);
  place(run, "slice", 2.2, 1);
  place(run, "crate");
  assert.deepEqual(types(run.step(0.1)), ["coin", "coin", "smash"]);
  assert.ok(run.speed > speedAt(run.distance));
  assert.equal(run.slices, 0);
  assert.equal(run.coins, 2);
  run.step(run.boost + 0.05);
  assert.equal(run.boost, 0);
  place(run, "jump");
  assert.deepEqual(types(run.step(0.1)), ["smash"]);
  run.step(run.grace + 0.05);
  place(run, "jump");
  assert.deepEqual(types(run.step(0.1)), ["hit"]);
});

// Follow only the next visible trail with about half a second to react. On
// unassisted runs remove power-ups so a shield can never mask an unfair row.
function pilot(seed: number, fps: number, powers: boolean) {
  const run = new Run(seed);
  const route: Row[] = [];
  let zoneChanges = 0;
  for (let frame = 0; frame < fps * 300 && run.hearts; frame++) {
    const next = run.rows[0];
    const previous = route.at(-1);
    if (next !== previous && next.at - run.distance < run.speed * 0.5) {
      if (!powers) run.items = run.items.filter((i) => i.kind !== "slice" && i.kind !== "shield");
      assert.ok(Math.abs(next.clear - run.lane) <= 1, "two-lane cut");
      if (next.action === "crate") assert.ok(!next.blocked.includes(next.clear));
      if (previous) assert.ok((next.at - previous.at) / speedAt(next.at) > jumpTime);
      if (next.clear !== run.lane) run.move(next.clear < run.lane ? "left" : "right");
      if (next.action === "jump") run.move("up");
      if (next.action === "slide") run.move("down");
      route.push(next);
    }
    for (const event of run.step(1 / fps)) {
      if (event.type === "zone") assert.equal(run.zone, ++zoneChanges % zones.length);
      assert.ok(event.type !== "hit" && event.type !== "block");
      if (!powers) assert.notEqual(event.type, "smash");
    }
    assert.ok(run.rows.length < 10 && run.items.length < 70, "old entities must be recycled");
    assert.ok(run.speed <= 27);
  }
  assert.ok(run.distance > 5000 && speedAt(run.distance) > 18.9);
  assert.equal(zoneChanges, Math.floor(run.distance / zoneLength));
  assert.equal(run.hearts, 3);
  assert.ok(powers ? run.pizzas > 10 : run.pizzas === 0);
  if (!powers) {
    // A whole collision window passes during this one slow frame at top speed.
    run.items = [];
    place(run, "crate", 1.8, run.lane);
    assert.ok(types(run.step(0.2)).includes("hit"));
    assert.equal(run.hearts, 2);
  }
  return route;
}

test("five-minute seeded routes stay playable at top speed and repeat across frame rates", () => {
  const routes = new Set<string>();
  for (const seed of [0, 1, 1234, 0xffffffff]) {
    const route = pilot(seed, 12, false);
    assert.ok(route.length > 180);
    routes.add(JSON.stringify(route.slice(4, 14)));
    assert.deepEqual(pilot(seed, 120, false).slice(0, 180), route.slice(0, 180));
    assert.deepEqual(pilot(seed, 30, true).slice(0, 180), route.slice(0, 180));
  }
  assert.equal(routes.size, 4, "different seeds must vary the route after the tutorial");
});
