import test from "node:test";
import assert from "node:assert/strict";
import * as forest from "../forest-run/lib/game";
import * as space from "../space-rescue/lib/game";
import * as hockey from "../hockey/lib/game";
import * as soccer from "../soccer/lib/game";
import { makeBalloons } from "../shapes/balloons";
import { games, gameIds, hasPicnicPiece, starCount, maxStars, picnicPieces, type Stars } from "./catalog";
import { holes } from "../golf/course";
import { letters, phrase, spellName } from "../alphabet/letters";

test("counting five stars powers the magnet, and the jump window ends in the air", () => {
  const g = forest.createGame("trail", "explorer", () => 0);
  forest.startGame(g);
  g.pickups = Array.from({ length: 5 }, (_, id) => ({ kind: "star", id, x: 210, y: 355 }));
  g.obstacles = [{ id: 6, x: 305, w: 70, h: 42, kind: "log", passed: false }];
  assert.equal(forest.jumpWindow(g)?.id, 6);
  forest.stepGame(g, 0.016);
  assert.ok(g.magnet > 2);
  g.pickups = [{ kind: "star", id: 7, x: 298, y: 150 }];
  forest.stepGame(g, 0.05);
  assert.ok(g.pickups[0].y > 150);
  forest.jump(g);
  assert.equal(forest.jumpWindow(g), undefined);
  for (let i = 0; i < 30; i++) forest.stepGame(g, 0.1);
  assert.equal(g.magnet, 0);
  assert.equal(g.hearts, 3);
});

test("three space stars clear danger and give a temporary shield, never more than five hearts", () => {
  const g = space.createGame("cadet", 42);
  space.startGame(g);
  g.shield = 0;
  g.stars = Array.from({ length: 3 }, () => ({ x: g.playerX, y: space.WORLD.shipY }));
  const events = space.stepGame(g, 0.01);
  assert.deepEqual(
    events.filter((e) => e.type === "star").map((e) => e.value),
    [1, 2, 3],
  );
  assert.equal(g.energy, 0);
  assert.equal(g.stars.length, 0);
  assert.equal(g.lives, 5);
  assert.ok(g.shield > 4);
  g.phase = "paused";
  const saved = structuredClone(g);
  space.stepGame(g, 0.1);
  assert.deepEqual(g, saved);
  g.phase = "playing";
  for (let i = 0; i < 52; i++) space.stepGame(g, 0.1);
  assert.equal(g.boost, 0);
});

test("the numbered hockey star rewards a direct hit and moves to the other side", () => {
  const g = hockey.createGame();
  g.phase = "playing";
  const x = hockey.targetCorner(g);
  g.goalieX = g.aimX = x;
  g.aimY = 248;
  hockey.shoot(g);
  assert.ok(g.flight?.star);
  for (let i = 0; i < 15; i++) hockey.stepGame(g, 0.05);
  assert.equal(g.goals, 1);
  assert.notEqual(hockey.targetCorner(g), x);
});

test("a three-save streak earns one larger catch zone", () => {
  const g = soccer.createGame();
  soccer.startGame(g);
  const radius = soccer.getSaveRadius(g);
  g.streak = 3;
  assert.ok(soccer.getSaveRadius(g) > radius);
  g.targetX = 130;
  g.targetY = 145;
  assert.equal(soccer.direction(g), "High left");
  soccer.moveKeeper(g, g.targetX + radius + 10, g.targetY);
  for (let i = 0; i < 36; i++) soccer.stepGame(g, 0.1);
  assert.equal(g.lastResult, "save");
  assert.equal(g.streak, 4);
  assert.equal(soccer.getSaveRadius(g), radius);
});

test("each balloon prompt has exactly one answer even with shared colors and shapes", () => {
  for (const mode of ["shapes", "colors", "both"] as const) {
    const balloons = makeBalloons(mode, ["square", "star", "heart"], ["red", "yellow", "pink"]);
    const answer = balloons[0];
    assert.equal(
      balloons.filter(
        (b) =>
          (mode === "colors" || b.shape === answer.shape) && (mode === "shapes" || b.color === answer.color),
      ).length,
      1,
    );
  }
});

test("the arcade has three goals per game and an example for every letter", () => {
  assert.equal(letters.join(""), "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  assert.equal(phrase("X"), "Fox ends with X!");
  assert.ok(gameIds.every((id) => games[id].goals.length === 3));
  assert.equal(starCount(0b101), 2);
});

test("Sky Splash leads the adventures and new games preserve picnic pieces", () => {
  assert.equal(gameIds[0], "sky-splash");
  assert.equal(games.wildlight.type, "Adventure");
  assert.equal(maxStars, 36);
  const pieces = (stars: Stars) => picnicPieces.filter((id) => hasPicnicPiece(stars, id));
  assert.deepEqual(pieces({ "sky-splash": 1 }), ["space-rescue"]);
  assert.deepEqual(pieces({ wildlight: 1 }), ["forest-run"]);
  assert.deepEqual(pieces({ wildlight: 7, "forest-run": 3 }), ["forest-run"]);
  const previous = Object.fromEntries(gameIds.filter((id) => id !== "wildlight").map((id) => [id, 7]));
  assert.deepEqual(pieces(previous), picnicPieces);
  assert.deepEqual(pieces({ ...previous, "forest-run": 0, wildlight: 1 }), picnicPieces);
});

test("Pizza Dash shares the picnic snack piece with Cookie Count", () => {
  assert.equal(games["pizza-dash"].type, "Adventure");
  assert.equal(picnicPieces.length, 9);
  const pieces = (stars: Stars) => picnicPieces.filter((id) => hasPicnicPiece(stars, id));
  assert.deepEqual(pieces({ "pizza-dash": 1 }), ["counting"]);
  assert.deepEqual(pieces({ counting: 2 }), ["counting"]);
  assert.deepEqual(pieces({ counting: 2, "pizza-dash": 7 }), ["counting"]);
  const previous = Object.fromEntries(gameIds.filter((id) => id !== "pizza-dash").map((id) => [id, 1]));
  assert.deepEqual(pieces(previous), picnicPieces);
  assert.deepEqual(pieces({ ...previous, counting: 0, "pizza-dash": 1 }), picnicPieces);
});

test("Bradley can pop his name from left to right with exactly one correct bubble", () => {
  const quiz = spellName();
  assert.equal(quiz.map((q) => q.target).join(""), "BRADLEY");
  quiz.forEach(({ target, options }, i) => {
    assert.ok(options.includes(target));
    assert.equal(new Set(options).size, options.length);
    assert.equal(options.length, i < 3 ? 2 : 3);
  });
});

test("the Baker Hill card has two par-36 nines and 7,171 gold tee yards", () => {
  assert.equal(holes.length, 18);
  for (const start of [0, 9])
    assert.equal(
      holes.slice(start, start + 9).reduce((n, h) => n + h.par, 0),
      36,
    );
  assert.equal(
    holes.reduce((n, h) => n + h.yards, 0),
    7171,
  );
});
