import test from "node:test";
import assert from "node:assert/strict";
import {
  bridgeX,
  course,
  cup,
  holes,
  inside,
  radius,
  slope,
  surface,
  type Course,
  type Point,
} from "./course";
import { aim, hz, startingAim, trace, type Shot } from "./physics";
import { elevation, greenGrade, overview, routing } from "./routing";

test("each hole's route, elevation profile, overview and playable surfaces agree", () => {
  for (const data of [routing, elevation, overview, greenGrade]) assert.equal(data.length, 18);
  for (const [i, r] of routing.entries()) {
    const c = course(i);
    const [[a, b], [x, y]] = overview[i];
    // World coordinates and local distances are rounded independently.
    assert.ok(Math.abs(Math.hypot(x - a, y - b) - r.length) < 2);
    assert.deepEqual(r.path[0], [0, 0]);
    assert.deepEqual(r.path.at(-1), [0, r.length]);
    assert.equal(elevation[i].length, r.path.length);
    assert.equal(elevation[i][0], 0);
    assert.ok(elevation[i].every(Number.isFinite) && greenGrade[i].every(Number.isFinite));
    assert.equal(c.sand.length, r.sand.length);
    assert.equal(c.water.length, r.water.length);
    assert.equal(surface(c, 0, 0), "green");
    assert.equal(surface(c, 0, c.length), "grass");
    for (const [j, [, d]] of r.path.entries()) {
      if (j) assert.ok(d > r.path[j - 1][1]);
      const y = c.length * (1 - d / r.length);
      const x = c.at(y);
      assert.ok(inside(c.wall, x, y));
      assert.ok(slope(c, x, y).every(Number.isFinite));
    }
    for (const bridge of c.bridges) {
      const y = (bridge.top + bridge.bottom) / 2;
      assert.equal(surface(c, bridgeX(bridge, y), y), "bridge");
    }
  }
});

test("power stops at the slider limits and replay matches the preview", () => {
  const c = course(0),
    tee: Point = [0, c.length];
  const angle = startingAim(c, tee);
  const idle = trace(c, tee, angle, -1);
  assert.equal(idle.outcome, "rest");
  assert.deepEqual(idle.end, tee);
  const preview = trace(c, tee, angle, 1);
  assert.deepEqual(trace(c, tee, angle, 1.2), preview);
  assert.deepEqual(trace(c, tee, angle, 1), preview);
  assert.ok(preview.frames[0].speed > trace(c, tee, angle, 0.5).frames[0].speed);
});

test("a sideways putt banks off the right rail, losing speed and reversing direction", () => {
  const c = course(0);
  const { frames } = trace(c, [0, c.length], Math.PI / 2, 0.6);
  const i = frames.findIndex((f) => f.impact === "bank");
  assert.ok(i > 0 && i + 1 < frames.length);
  assert.ok(frames[i - 1].x > 0);
  assert.ok(frames[i + 1].x < frames[i].x);
  assert.ok(frames[i + 1].speed < frames[i - 1].speed);
});

test("a ball that misses the bridge splashes and returns to the previous lie", () => {
  const c = course(13);
  const from = trace(c, [0, c.length], 0, 0.1).end;
  assert.ok(from[1] < c.length);
  const shot = trace(c, from, 0.4, 1);
  const last = shot.frames.at(-1)!;
  assert.equal(last.impact, "splash");
  assert.equal(surface(c, last.x, last.y), "water");
  assert.equal(shot.outcome, "water");
  assert.deepEqual(shot.end, from);
});

test("the wide bunker on five slows a putt that would otherwise reach the green", () => {
  const c = course(4),
    tee: Point = [0, c.length];
  const sand = trace(c, tee, 0, 0.9);
  const grass = trace({ ...c, sand: [] }, tee, 0, 0.9);
  const hit = sand.frames.findIndex((f) => f.impact === "sand");
  assert.ok(hit > 0);
  assert.ok(sand.frames[hit + 1].speed < grass.frames[hit + 1].speed);
  assert.ok(sand.end[1] > grass.end[1] + radius);
});

test("a gentle putt drops while a fast one travels over the lip", () => {
  const c = course(0),
    start: Point = [0, 40];
  const putt = trace(c, start, 0, 0.1);
  assert.equal(putt.outcome, "cup");
  assert.deepEqual(putt.end, [0, 0]);
  assert.equal(putt.frames.filter((f) => f.impact === "cup").length, 1);
  assert.equal(putt.frames.at(-1)?.speed, 0);
  const fast = trace(c, start, 0, 1);
  // It can still sink after bouncing off the back rail.
  assert.ok(fast.frames.some((f) => f.y < -cup && f.speed > 0));
});

test("seeded sequences of putts stay in bounds, settle, and can be played again", () => {
  let seed = 110201;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (const i of holes.keys()) {
    const c = course(i);
    let from: Point = [0, c.length];
    for (let n = 0; n < 40; n++) {
      const shot = trace(c, from, random() * Math.PI * 2, 0.2 + random() * 0.8);
      assert.ok(shot.frames.length < 5 * hz, "Unsettled shot on hole " + (i + 1));
      let [px, py] = from;
      for (const { x, y, speed } of shot.frames) {
        assert.ok(Number.isFinite(speed) && speed >= 0);
        assert.ok(inside(c.wall, x, y));
        assert.ok(Math.hypot(x - px, y - py) < radius);
        px = x;
        py = y;
      }
      if (shot.outcome === "rest") {
        assert.deepEqual(shot.end, [px, py]);
        assert.ok(Math.hypot(px - from[0], py - from[1]) > 0.01);
      }
      assert.notEqual(surface(c, ...shot.end), "water");
      from = shot.outcome === "cup" ? [0, c.length] : shot.end;
    }
  }
});

// Try coarse adjustments to the suggested line, then favor a short next putt
// from grass. No scripted shots, hidden shortcuts or exact angles required.
function choosePutt(c: Course, from: Point) {
  const angle = from[1] > c.length / 2 ? startingAim(c, from) : aim(from, [0, 0]);
  const step = Math.PI / 36;
  let best: Shot | undefined;
  let minimum = Infinity;
  for (const offset of [0, -2, 2, -4, 4]) {
    const direction = (Math.round(angle / step) + offset) * step;
    for (let n = 10; n >= 1; n--) {
      const shot = trace(c, from, direction, n / 10);
      if (shot.outcome === "cup") return shot;
      if (shot.outcome === "water") continue;
      const score = Math.hypot(...shot.end) + (surface(c, ...shot.end) === "sand" ? 30 : 0);
      if (score < minimum) {
        minimum = score;
        best = shot;
      }
    }
  }
  assert.ok(best, "No safe shot on " + c.info.number);
  return best;
}

test("all 18 holes can be sunk within par using 5° aim and 10% power steps", () => {
  for (const [i, hole] of holes.entries()) {
    const c = course(i);
    let from: Point = [0, c.length];
    let sunk = false;
    for (let s = 0; s < hole.par; s++) {
      const shot = choosePutt(c, from);
      if (shot.outcome === "cup") {
        sunk = true;
        break;
      }
      from = shot.end;
    }
    assert.ok(sunk, "Could not finish hole " + (i + 1));
  }
});
