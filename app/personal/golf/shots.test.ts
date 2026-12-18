import assert from "node:assert/strict";
import { test } from "node:test";
import { distance, holes, makeHole, tees, type Hole, type Lie } from "./terrain";
import { available, ballRadius, clubs, recommend, shoot } from "./shots";

const calm = { x: 0, y: 0 };
const flat: Hole = { ...makeHole(0), height: () => 0, lie: () => "fairway" };
const green: Hole = { ...flat, lie: () => "green" };
const swing = { aim: 0, power: 1, shape: 0, club: 0 };
const putt = { ...swing, club: clubs.length - 1, power: 0.5 };

test("level full swings match the bag and have distinct carry and rollout", () => {
  for (const [club, { label, carry }] of clubs.entries()) {
    const h = club === putt.club ? green : flat;
    const s = shoot(h, h.tee, calm, { ...swing, club }, 0);
    assert.ok(Math.abs((club === putt.club ? s.roll : s.carry) - carry) < 1, label);
    assert.ok(Math.abs(s.end.y - s.carry - s.roll) < 0.01);
    assert.ok(s.samples.at(-1)!.t < 24);
    if (club === putt.club) {
      assert.equal(s.apex, 0);
    } else {
      assert.ok(s.apex > 18 && s.apex < 40);
      const touch = s.samples.findIndex((f) => f.y === s.landing.y);
      assert.ok(touch > 0 && s.samples[touch + 1].h > ballRadius, label);
    }
  }
  const full = shoot(flat, flat.tee, calm, swing, 0);
  assert.ok(full.roll > 14 && full.roll < 30);
  assert.deepEqual(shoot(flat, flat.tee, calm, { ...swing, power: 2 }, 0), full);
  assert.equal(shoot(flat, flat.tee, calm, { ...swing, power: 0 }, 0).roll, 0);
});

test("wind acts on flight, elevation changes carry and contact errors cost distance", () => {
  const drive = (x: number, y: number, slope = 0, error = 0) =>
    shoot({ ...flat, height: (_, d) => slope * d }, flat.tee, { x, y }, swing, error);
  const straight = drive(0, 0);
  assert.ok(drive(0, 10).carry > straight.carry + 8);
  assert.ok(drive(0, -10).carry < straight.carry - 8);
  assert.ok(drive(10, 0).end.x > 8);
  assert.ok(drive(0, 0, 0.04).carry < straight.carry);
  assert.ok(drive(0, 0, -0.04).carry > straight.carry);
  assert.ok(drive(0, 0, 0, -0.7).end.x < -10);
  assert.ok(drive(0, 0, 0, 0.7).carry < straight.carry);
  const fade = shoot(flat, flat.tee, calm, { ...swing, shape: 1 }, 0);
  const draw = shoot(flat, flat.tee, calm, { ...swing, shape: -1 }, 0);
  assert.ok(fade.samples[1].x < 0 && fade.end.x > 10);
  assert.ok(Math.abs(fade.end.x + draw.end.x) < 0.01);
});

test("short game, recovery and hazards respond to the surface under the ball", () => {
  const chip = { ...swing, club: 11, power: 0.55 };
  const from = (lie: Lie) =>
    shoot({ ...green, lie: (_, y) => (y < 1 ? lie : "green") }, flat.tee, calm, chip, 0);
  assert.ok(from("sand").carry < from("rough").carry);
  assert.ok(from("rough").carry < from("fairway").carry);
  assert.ok(from("fairway").roll < 6);
  const into = (lie: Lie, a: number, b = Infinity) =>
    shoot({ ...flat, lie: (_, y) => (y > a && y < b ? lie : "fairway") }, flat.tee, calm, swing, 0);
  assert.ok(into("sand", 240).roll < 1);
  assert.ok(into("rough", 240).roll < into("fairway", 240).roll);
  assert.ok(into("woods", 40).tree);
  assert.ok(!into("water", 30, 130).penalty);
  assert.ok(into("water", 250).penalty);
  assert.ok(into("water", 275).penalty);
  assert.ok(into("out", 250).penalty);
});

test("putts break downhill, ignore wind and roll across the cup at high speed", () => {
  const pin = { x: 0, y: 7 };
  const level = { ...green, pin };
  assert.ok(shoot(level, level.tee, calm, putt, 0).holed);
  const fast = shoot(level, level.tee, calm, { ...putt, power: 1 }, 0);
  assert.ok(!fast.holed && fast.end.y > pin.y);
  const bank: Hole = { ...level, height: (x) => x * 0.02 };
  const suggestion = recommend(bank, bank.tee, calm);
  const miss = shoot(bank, bank.tee, calm, suggestion, 0);
  assert.ok(!miss.holed && miss.end.x < -0.5);
  assert.deepEqual(shoot(bank, bank.tee, { x: 20, y: 10 }, suggestion, 0), miss);
});

test("a full round is playable from every tee with ordinary caddie suggestions", () => {
  const wind = { x: 7, y: -3 };
  for (const [box, { name }] of tees.entries()) {
    for (const i of holes.keys()) {
      const h = makeHole(i, box);
      const label = name + " hole " + (i + 1);
      let from = h.tee;
      for (let n = 0; n < h.par + 4; n++) {
        const setup = recommend(h, from, wind);
        assert.ok(available(h.lie(from.x, from.y)).includes(setup.club), label);
        const s = shoot(h, from, wind, setup, 0);
        assert.ok(!s.penalty, label);
        assert.ok(s.samples.at(-1)!.t < 24, label);
        let time = -1;
        for (const { x, y, h: z, t } of s.samples) {
          assert.ok(t > time && z >= h.height(x, y) + ballRadius - 1e-6, label);
          time = t;
        }
        from = s.end;
        if (s.holed) break;
      }
      assert.equal(distance(from, h.pin), 0, label);
    }
  }
});

test("forward tee boxes stay clear of modeled wetlands, bunkers and ponds", () => {
  for (const box of tees.keys()) {
    for (const i of holes.keys()) {
      const h = makeHole(i, box);
      for (const shape of [...h.water, ...h.marsh, ...h.sand]) {
        assert.ok(shape.dist(h.tee.x, h.tee.y, 10) > 8.2, tees[box].name + " tee on " + (i + 1));
      }
    }
  }
});
