import { games, gameIds } from "./catalog";
import { warmups } from "./warmups";
import { explorePhrase, letters, phrase, soundClue } from "../alphabet/letters";
import { REGIONS } from "../forest-run/lib/game";
import { ROUNDS } from "../hockey/lib/types";
import { forms, inks } from "../shapes/balloons";
import { TOTAL_SHOTS } from "../soccer/lib/game";
import { LEVELS } from "../space-rescue/lib/game";

// Build a finite vocabulary from the same labels and rules as the games. Keep
// arbitrary player input and profile data out of requests to the voice provider.
function buildPhrases() {
  const cues = new Set<string>([
    ...warmups(),
    ...gameIds.flatMap((id) => warmups(id)),
    ...Object.values(games).flatMap(({ title, hint }) => [title, hint]),
    "Pick a picture and win a star to reveal that piece!",
    "You found them all, Bradley!",
    "Swipe left or right to dodge. Up to jump. Down to slide. Find eight slices for a pizza boost!",
    "Five! Rainbow magnet!",
    "You made it to the summit!",
    "Let’s try again!",
    "Captain Bradley, you are the champion! Lift that cup! Tampa Bay is cheering for you!",
    "Catch the ball!",
    "So close!",
    "You won the cup, Bradley!",
    "Great practice, Bradley!",
    "Count Nelly’s paw prints. Tap that number!",
    "Count Nelly’s paw prints. Tap the flag with that number!",
    "Five holes! High paw, Bradley!",
    "Pop the letters in your name, Bradley!",
    "Tap all the letters to uncover a secret photo.",
    "Listen to a word and find its letter.",
    "Match a big letter to its little letter.",
    "Tap a letter to hear it!",
    "Tap any letter!",
    "B, R, A, D, L, E, Y. Bradley! You spelled your name!",
    "There you are, Bradley!",
    "Five letters! Nice work!",
    "Bradley’s Pizza! Give Munch one slice at a time.",
    "Tap the cookies one at a time to feed Munch!",
    "Find the plate with the right number of cookies.",
    "Thank you, Bradley!",
    "Eight balloons! Roar! It’s Monster Bradley!",
    "You found all the twins!",
    "Take a peek!",
    "Have a peek!",
    "It’s Nelly!",
    "Twins!",
    "Try again!",
    "Find the twins!",
  ]);

  for (const clue of [
    "the rocket",
    "the star",
    "the heart",
    "the soccer ball",
    "the green hat",
    "Nelly",
    "the basket",
    "Munch",
  ]) {
    for (const prefix of ["I spy! Find ", "Look for ", "Yes! Find ", "Find "]) cues.add(prefix + clue + "!");
  }

  for (const { name } of REGIONS) cues.add(name);
  for (const { rescue, bossName } of LEVELS) {
    cues.add(`Captain Bradley, rescue ${rescue}! Steer left and right.`);
    cues.add(`Rescue ${rescue}! Slide left and right.`);
    cues.add(`Here comes ${bossName}!`);
    cues.add(`${rescue} is safe!`);
  }
  for (const [i, round] of ROUNDS.entries()) {
    cues.add(round.cue);
    if (i) cues.add(`Great skating, Bradley! ${round.name} is up next.`);
  }
  for (let n = 1; n <= TOTAL_SHOTS; n++) cues.add(n + "!");
  for (const side of ["left", "middle", "right"]) {
    for (const height of ["", "High ", "Low "]) {
      for (const prompt of ["", "Catch it! ", "Super gloves! "]) cues.add(prompt + height + side);
    }
  }
  for (let n = 1; n <= 5; n++) {
    cues.add(`Tap flag ${n}!`);
    cues.add(`Look for ${n}!`);
    for (let m = 1; m <= 5; m++) if (m !== n) cues.add(`That’s ${m}. Try ${n}!`);
    for (const cheer of ["In the hole!", "Nice putt!", "Woof woof!", "Great shot!", "You did it!"]) {
      cues.add(`${n}! ${cheer}`);
    }
  }
  for (let n = 1; n <= 6; n++) {
    cues.add(`${n}! Yum!`);
    cues.add(`Can I have ${n} ${n === 1 ? "cookie" : "cookies"}?`);
    if (n <= 5) cues.add(`Can I have ${n} ${n === 1 ? "slice" : "slices"} of pizza?`);
    if (n >= 2) for (const m of [n - 1, n + 1]) cues.add(`${m} cookies. Find ${n}!`);
  }
  for (const letter of letters) {
    cues.add(`Find the letter ${letter}!`);
    cues.add(phrase(letter));
    cues.add(soundClue(letter));
    cues.add(explorePhrase(letter));
    for (const wrong of letters) if (wrong !== letter) cues.add(`That’s ${wrong}. Find ${letter}!`);
  }
  const animals = [
    "Tiger",
    "Elephant",
    "Puppy",
    "Panda",
    "Pig",
    "Bear",
    "Frog",
    "Penguin",
    "Cat",
    "Lion",
    "Rabbit",
    "Fox",
    "Koala",
    "Chick",
    "Turtle",
    "Monkey",
  ];
  for (const animal of animals) {
    cues.add(animal);
    const plural = animal === "Puppy" ? "puppies" : animal === "Fox" ? "foxes" : animal.toLowerCase() + "s";
    cues.add(`Two ${plural}!`);
  }
  const shapes = Object.keys(forms);
  const colors = Object.keys(inks);
  const balloons = colors.flatMap((color) => shapes.map((shape) => color + " " + shape));
  for (const name of [...shapes, ...colors, ...balloons]) {
    cues.add(`Pop the ${name}!`);
    cues.add(name + "!");
    for (const other of balloons) {
      if (other !== name && !other.split(" ").includes(name))
        cues.add(`That's a ${other}. Look for ${name}.`);
    }
  }
  return cues;
}

let phrases: Set<string> | undefined;
export function isArcadePhrase(text: string): boolean {
  if (typeof text !== "string" || text.length > 160) return false;
  // Forest Run counts every fifth star in endless mode. Bound the vocabulary
  // without materializing thousands of extra strings on every server.
  if (/^(?:[1-4]|[1-9][0-9]{0,2}[05])$/.test(text)) return true;
  return (phrases ??= buildPhrases()).has(text);
}
