import { games, type GameId } from "./catalog";

// Prioritize a game's first instructions and cues that need an immediate response.
// Keep this independent from the server's full list of possible answers.
const firstCues: Record<GameId | "hub", string[]> = {
  hub: ["Hi Bradley! Which game should we play today?", "Woof, woof! It’s Nellie! Let’s go play mini golf!"],
  "sky-splash": [games["sky-splash"].hint],
  wildlight: [
    "Choose your first friend, Bradley!",
    games.wildlight.hint,
    "Now throw a star!",
    "You caught a new friend!",
    "Let’s explore a new island!",
  ],
  "pizza-dash": [
    "Left!",
    "Right!",
    "Jump!",
    "Slide!",
    "Two slices. A quarter!",
    "Four slices. Half a pizza!",
    "Eight slices. A whole pizza!",
  ],
  "forest-run": ["Jump!", "Go Bradley! Tap to jump!", "1", "2", "3"],
  "space-rescue": ["Rescue Nellie! Slide left and right.", "1", "2", "Three! Rainbow boost!"],
  hockey: ["Tap the gold star to shoot!", "One!", "Try the gold star!", "Two!", "Three! Hat trick!"],
  soccer: ["left", "right", "middle", "High left", "High right"],
  golf: [
    "Pull back to aim. Let go to putt!",
    "Nice putt, Bradley!",
    "Hole in one!",
    "A little softer this time.",
  ],
  alphabet: ["Let’s spell Bradley! Find B!", "B is for Bradley!", "Find the letter R!", "R is for Rabbit!"],
  counting: ["Can I have 1 cookie?", "1! Yum!", "Can I have 2 cookies?", "1", "2! Yum!"],
  shapes: ["Pop the circle!", "Pop the heart!", "Pop the star!", "Pop the triangle!", "Pop the square!"],
  animals: ["Find Nellie and match the pairs!", "Nellie", "You found Nellie!"],
};

export function warmups(id?: GameId): string[] {
  return firstCues[id ?? "hub"].slice();
}
