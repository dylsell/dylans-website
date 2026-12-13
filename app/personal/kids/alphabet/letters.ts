import { shuffled } from "../_arcade/shuffle";

export const playerName = "BRADLEY";
export const pictures: Record<string, [string, string]> = {
  A: ["Apple", "🍎"],
  B: ["Bradley", ""],
  C: ["Cat", "🐱"],
  D: ["Dog", "🐶"],
  E: ["Egg", "🥚"],
  F: ["Fish", "🐟"],
  G: ["Golf", "⛳"],
  H: ["Hat", "🎩"],
  I: ["Insect", "🐛"],
  J: ["Jellyfish", "🪼"],
  K: ["Kite", "🪁"],
  L: ["Lion", "🦁"],
  M: ["Moon", "🌙"],
  N: ["Nelly", ""],
  O: ["Octopus", "🐙"],
  P: ["Pizza", "🍕"],
  Q: ["Queen", "👑"],
  R: ["Rabbit", "🐰"],
  S: ["Sun", "☀️"],
  T: ["Tiger", "🐯"],
  U: ["Umbrella", "☂️"],
  V: ["Van", "🚐"],
  W: ["Whale", "🐳"],
  X: ["Fox", "🦊"],
  Y: ["Yo-yo", "🪀"],
  Z: ["Zebra", "🦓"],
};
export const letters = Object.keys(pictures);
export function phrase(letter: string) {
  if (letter === "X") return "Fox ends with X!";
  if (letter === "B") return "B is for Bradley!";
  if (letter === "N") return "N is for Nelly!";
  return letter + " is for " + pictures[letter][0] + "!";
}

export function readFound() {
  try {
    const saved = localStorage.getItem("bradley-abc-found") || "";
    return letters.filter((l) => saved.includes(l));
  } catch {
    return [];
  }
}

// Say the shared sound inside familiar words. Speech engines can spell out
// isolated consonants or add an extra vowel to made-up syllables.
const partners: Record<string, string> = {
  A: "ant",
  B: "ball",
  C: "cup",
  D: "duck",
  E: "elephant",
  F: "fan",
  G: "gate",
  H: "hockey",
  I: "inch",
  J: "jump",
  K: "key",
  L: "Logan",
  M: "map",
  N: "nose",
  O: "ox",
  P: "pop",
  Q: "quick",
  R: "run",
  S: "sock",
  T: "top",
  U: "up",
  V: "vest",
  W: "water",
  X: "box",
  Y: "yes",
  Z: "zip",
};
export function soundClue(letter: string) {
  const pair = pictures[letter][0] + ". " + partners[letter] + ". ";
  return pair + (letter === "X" ? "Which letter comes last?" : "Which letter comes first?");
}
export function explorePhrase(letter: string) {
  return (
    phrase(letter) +
    " " +
    partners[letter] +
    " " +
    (letter === "X" ? "ends" : "starts") +
    " with " +
    letter +
    " too!"
  );
}

export function spellName() {
  return Array.from(playerName, (target, i) => {
    const others = shuffled([...playerName].filter((l) => l !== target)).slice(0, i < 3 ? 1 : 2);
    return { target, options: shuffled([target, ...others]) };
  });
}
