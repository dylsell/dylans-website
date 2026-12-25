import test from "node:test";
import assert from "node:assert/strict";
import { gameIds, games } from "./catalog";
import { isArcadePhrase } from "./phrases";
import { warmups } from "./warmups";
import { explorePhrase, letters, phrase, soundClue } from "../alphabet/letters";
import { forms, inks } from "../shapes/balloons";
import { LEVELS } from "../space-rescue/lib/game";
import { ROUNDS } from "../hockey/lib/types";

test("each game and the hub have a short, distinct list of permitted warmups", () => {
  for (const id of [undefined, ...gameIds]) {
    const cues = warmups(id);
    assert.ok(cues.length > 0 && cues.length <= (id === "pizza-dash" ? 7 : 5), id);
    assert.equal(new Set(cues).size, cues.length);
    for (const cue of cues) assert.ok(isArcadePhrase(cue), cue);
    if (id) {
      assert.ok(isArcadePhrase(games[id].hint));
      assert.ok(isArcadePhrase(games[id].title));
    }
  }
});

test("instructional feedback covers every letter, shape, color and mission", () => {
  for (const letter of letters) {
    assert.ok(isArcadePhrase(phrase(letter)));
    assert.ok(isArcadePhrase(soundClue(letter)));
    assert.ok(isArcadePhrase(explorePhrase(letter)));
  }
  for (const shape of Object.keys(forms)) {
    for (const color of Object.keys(inks)) {
      assert.ok(isArcadePhrase(`Pop the ${color} ${shape}!`));
    }
  }
  for (const { rescue, bossName } of LEVELS) {
    assert.ok(isArcadePhrase(`Rescue ${rescue}! Slide left and right.`));
    assert.ok(isArcadePhrase(`Here comes ${bossName}!`));
    assert.ok(isArcadePhrase(`${rescue} is safe!`));
  }
  for (const { cue } of ROUNDS) assert.ok(isArcadePhrase(cue));
});

test("accepts composed instructions, achievements and spoken score milestones", () => {
  const examples = [
    "I spy! Find the soccer ball!",
    "Yes! Find Nellie!",
    "N is for Nellie!",
    "Nellie’s Mini Golf",
    "Nellie is safe!",
    "That’s A. Find Z!",
    "That's a pink star. Look for blue.",
    "That's a green circle. Look for green heart.",
    "Two foxes!",
    "Two puppies!",
    "Big hit coming! Tap Guard!",
    "Can I have 1 slice of pizza?",
    "7 cookies. Find 6!",
    "Nice putt, Bradley!",
    "Sand slows the ball down.",
    "Five! Rainbow magnet!",
    "10",
    "995",
    "9995",
    "10!",
    "Super gloves! High middle",
    "Catch it! Low right",
    "Great skating, Bradley! The cup final is up next.",
    "Captain Bradley, you are the champion! Lift that cup! Tampa Bay is cheering for you!",
    "Eight slices. A whole pizza!",
  ];
  for (const text of examples) assert.ok(isArcadePhrase(text), text);
});

test("rejects unrelated speech, modified prompts and out-of-range values", () => {
  for (const text of [
    "",
    "hello",
    "__proto__",
    "Jump!\n",
    "1\n",
    "00",
    "9",
    "10000",
    "11!",
    "-1",
    "1.5",
    "Tap flag 6!",
    "Can I have 7 cookies?",
    "That’s X. Find XYZ!",
    "Here comes someone else!",
    "Left! Read my story.",
    "Pop the blue hexagon!",
    "That's a red star. Look for Alice.",
    "Find the letter Z!" + " ".repeat(500),
  ])
    assert.equal(isArcadePhrase(text), false, text);
});
