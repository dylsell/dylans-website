import assert from "node:assert/strict";
import test from "node:test";
import {
  attack,
  canGuard,
  guard,
  capture,
  count,
  counter,
  damage,
  goals,
  habitat,
  heal,
  islands,
  isKeeper,
  keeper,
  level,
  meet,
  readSave,
  ready,
  start,
  team,
  travel,
  unlocked,
  visitors,
  type Journey,
} from "./game";
import { species } from "./species";

function befriend(j: Journey, id: number) {
  let b = meet(j, id);
  for (let i = 0; i < 10 && !ready(b); i++) {
    b = canGuard(b) ? guard(b) : counter(attack(b, b.charged ? "burst" : "strike"));
    assert.ok(b.hp > 0, `${species[j.partner].name} lost to ${species[id].name}`);
    if (b.hp < b.max / 2) b = heal(b);
  }
  assert.ok(ready(b));
  return capture(j, b);
}

test("Strike charges one elemental move and a big hit leaves the creature catchable", () => {
  const j = start(0); // Bloom
  const wild = meet(j, 2); // Tide
  assert.equal(attack(wild, "burst"), wild);
  assert.equal(capture(j, wild), j);
  const first = attack(wild, "strike");
  assert.equal(first.wildHp, wild.wildMax - damage(wild, "strike"));
  assert.equal(first.charged, true);
  const neutral = damage(meet(j, 1), "burst");
  assert.ok(damage(first, "burst") > neutral);
  assert.ok(damage(meet(j, 3), "burst") < neutral); // Spark resists Bloom
  const last = attack(counter(first), "burst");
  assert.equal(last.turn, 2);
  assert.equal(last.charged, false);
  assert.equal(last.wildHp, 1);
  assert.equal(counter(last), last);
  assert.deepEqual(capture(j, last).wins, { 0: 1, 2: 0 });
  assert.deepEqual(j.wins, { 0: 0 });
});

test("half HP is enough to catch, and a berry can heal a hurt friend only once", () => {
  const j = start(1);
  const b = meet(j, 2);
  assert.equal(ready({ ...b, wildHp: b.wildMax / 2 + 1 }), false);
  assert.equal(ready({ ...b, wildHp: b.wildMax / 2 }), true);
  assert.equal(heal(b), b);
  const hurt = counter(attack(b, "strike"));
  assert.ok(hurt.hp < hurt.max);
  const healed = heal(hurt);
  assert.deepEqual(healed, { ...hurt, hp: b.max, berry: false });
  const hurtAgain = counter(healed);
  assert.equal(heal(hurtAgain), hurtAgain);
  const tired = counter({ ...hurt, hp: 1 });
  assert.equal(tired.hp, 0);
  assert.equal(heal(tired), tired);
  assert.equal(attack(tired, "strike"), tired);
  assert.equal(capture(j, { ...tired, wildHp: 1 }), j);
  assert.deepEqual(meet(j, 2), b);
});

test("a rematch trains the partner without duplicating a friend or awarding extra stars", () => {
  const j = start(0);
  const one = befriend(j, 1);
  const two = befriend(one, 1);
  assert.deepEqual(two.wins, { 0: 2, 1: 0 });
  assert.equal(level(0, one.wins[0]), level(0));
  assert.equal(level(0, two.wins[0]), level(0) + 1);
  assert.ok(meet(two, 1).max > meet(j, 1).max);
  assert.equal(level(0, 1000), 30);
  assert.deepEqual(goals(j), [false, false, false]);
  assert.deepEqual(goals(two), [true, false, false]);
});

test("each starter can reach all five keepers as soon as four local friends are found", () => {
  assert.equal(islands.length, 5);
  for (const starter of [0, 1, 2]) {
    let j = start(starter);
    for (const i of islands.keys()) {
      j = travel(j, i);
      assert.equal(j.island, i);
      assert.equal(travel(j, i + 1), j);
      const boss = keeper(i);
      for (let n = count(j, i); n < 4; n++) {
        const ids = visitors(j, [], () => 0);
        assert.ok(!ids.includes(boss));
        j = befriend(j, ids[0]);
      }
      const wave = visitors(j, [], () => 0);
      assert.ok(wave.includes(boss));
      assert.ok(visitors(j, wave, () => 0.999).includes(boss));
      assert.equal(travel(j, i + 1), j);
      const before = j.wins[starter];
      j = befriend(j, boss);
      assert.equal(j.wins[starter], before + 2);
      if (i + 1 < islands.length) assert.ok(unlocked(j, i + 1));
      assert.deepEqual(goals(j), [true, i >= 1, i === 4]);
    }
    assert.equal(team(j).filter(isKeeper).length, 5);
    const home = travel({ ...j, partner: keeper(4) }, 0);
    assert.deepEqual(home.visited, [0, 1, 2, 3, 4]);
    assert.deepEqual(readSave(JSON.stringify(home)), home);
  }
});

test("whistling rotates visitors and every last missing species can be caught", () => {
  let j = start(0);
  let previous = visitors(j, [], () => 0);
  assert.ok(visitors(j, previous, () => 0).every((id) => !previous.includes(id)));
  for (const i of islands.keys()) {
    j = travel(j, i);
    for (let n = count(j, i); n < 30; n++) {
      previous = visitors(j, previous, () => 0.999);
      assert.equal(new Set(previous).size, 4);
      assert.ok(previous.every((id) => habitat(id) === i));
      const id = previous.find((id) => !(id in j.wins));
      assert.ok(id !== undefined);
      j = befriend(j, id);
      assert.equal(count(j, i), n + 1);
    }
    assert.equal(new Set(visitors(j, previous, () => 0)).size, 4);
  }
  assert.equal(new Set(species.map((s) => s.name)).size, 150);
  assert.deepEqual(team(j), [...species.keys()]);
  assert.deepEqual(readSave(JSON.stringify(j)), j);
});

test("missing, damaged and inconsistent saves are ignored", () => {
  for (const raw of [null, "", "{", "null", "[]"]) assert.equal(readSave(raw), null);
  for (const patch of [
    { wins: { 0: 1, 25: 0 } },
    { island: 3, visited: [0, 3], wins: { 0: 1, 86: 0 } },
    { partner: 4 },
    { island: 1 },
    { visited: [0, 0] },
    { visited: [0, 1] },
    { wins: [1] },
    { wins: { 0: -1 } },
    { wins: { 0: 1.5 } },
    { wins: { 0: "2" } },
    { wins: { 0: 1, 150: 0 } },
    { wins: { 0: 1, "01": 0 } },
  ]) {
    assert.equal(readSave(JSON.stringify({ ...start(0), ...patch })), null);
  }
});

test("training does not skip a battle and later islands reward special moves", () => {
  const j = start(0);
  assert.equal(meet(j, 2).wildMax, 90);
  const two = befriend(j, 1);
  assert.equal(meet(two, 2).wildMax, 90);
  const three = befriend(two, 2);
  assert.ok(meet(three, 3).wildMax > 90);
  const veteran = { ...three, wins: { ...three.wins, 0: 100 } };
  for (const wild of species.keys()) {
    let b = attack(meet(veteran, wild), "strike");
    assert.equal(ready(b), false);
    if (isKeeper(wild)) {
      const warning = counter(b);
      const hit = counter(attack(warning, "strike"));
      assert.ok(warning.hp - hit.hp >= Math.floor(b.max * 0.48));
      b = attack(hit, "strike");
      assert.equal(ready(b), false);
    }
  }
  const charged = counter(attack(meet(three, 5), "strike"));
  assert.equal(ready(attack(charged, "strike")), false);
  assert.equal(ready(attack(charged, "burst")), true);
});

test("keepers warn before a big hit, Guard blocks it and a berry does not skip it", () => {
  const j = start(0);
  const b = meet(j, keeper(0));
  assert.equal(guard(b), b);
  assert.equal(canGuard(counter(attack(meet(j, 1), "strike"))), false);
  const warning = counter(attack(b, "strike"));
  assert.equal(canGuard(warning), true);
  assert.equal(canGuard(heal(warning)), true);
  const hit = counter(attack(warning, "strike"));
  assert.ok(warning.hp - hit.hp >= 2 * (b.hp - warning.hp));
  assert.equal(counter(attack(hit, "strike")).hp, 0);
  const blocked = guard(warning);
  assert.deepEqual(blocked, { ...warning, turn: 2 });
  assert.equal(blocked.charged, true);
  assert.equal(guard(blocked), blocked);
  const normal = counter(attack(blocked, "strike"));
  assert.equal(blocked.hp - normal.hp, b.hp - warning.hp);
  assert.equal(canGuard(counter(attack(normal, "strike"))), true);
});

test("a strong elemental finish can beat the keeper to the punch", () => {
  const j = start(2);
  const strong = meet({ ...j, wins: { 2: 20 } }, keeper(2));
  const warning = counter(attack(strong, "strike"));
  assert.equal(canGuard(warning), true);
  const finish = attack(warning, "burst");
  assert.ok(ready(finish));
  assert.equal(counter(finish), finish);
  assert.equal(canGuard(finish), false);
  assert.equal(attack(finish, "strike"), finish);
});
