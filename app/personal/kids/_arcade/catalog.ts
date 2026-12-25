export const games = {
  "sky-splash": {
    title: "Sky Splash",
    color: "#006fda",
    type: "Adventure",
    hint: "Say up or down to aim your jet. Say spray to put out the fire!",
    goals: ["Put out a fire", "Save 3 islands", "Save all 5 islands"],
  },
  wildlight: {
    title: "Wildlight",
    color: "#009d8b",
    type: "Adventure",
    hint: "Tap a creature to meet it. Weaken it, then catch it with a star!",
    goals: ["Catch a creature", "Find 10 different creatures", "Visit all 5 islands"],
  },
  "pizza-dash": {
    title: "Pizza Dash",
    color: "#f54329",
    type: "Adventure",
    hint: "Swipe left or right to dodge, up to jump, and down to slide!",
    goals: ["Collect 4 slices", "Make a whole pizza", "Reach Rocket Reef"],
  },
  golf: {
    title: "Nellie’s Mini Golf",
    color: "#00af70",
    type: "Sports",
    hint: "Pull back to aim. Let go to putt!",
    goals: ["Sink a putt", "Play 3 holes", "Finish the front nine"],
  },
  "space-rescue": {
    title: "Space Rescue",
    color: "#8746ef",
    type: "Adventure",
    hint: "Steer left and right. Catch three stars for a rainbow boost!",
    goals: ["Power up your ship", "Rescue Nellie", "Bring everyone home"],
  },
  "forest-run": {
    title: "Forest Run",
    color: "#0bb369",
    type: "Adventure",
    hint: "Race through the tree farm! Tap to jump. Tap again to flip!",
    goals: ["Collect 5 stars", "Reach Firefly Creek", "Reach the summit"],
  },
  hockey: {
    title: "Lightning Hockey",
    color: "#1e8afa",
    type: "Sports",
    hint: "Tap the star to shoot. Score three goals in each round!",
    goals: ["Score a goal", "Score 3 in a row", "Win the cup"],
  },
  soccer: {
    title: "Keeper Cup",
    color: "#ff6328",
    type: "Sports",
    hint: "Move your gloves to catch the ball. Six saves win the cup!",
    goals: ["Catch a ball", "Save 3 in a row", "Win the cup"],
  },
  alphabet: {
    title: "ABC Blast",
    color: "#f04278",
    type: "Learning",
    hint: "Find the letter and pop its bubble!",
    goals: ["Find a letter", "Find 5 letters", "Find all 26 letters"],
  },
  counting: {
    title: "Cookie Count",
    color: "#fd8025",
    type: "Learning",
    hint: "Count out a snack for Munch!",
    goals: ["Feed Munch", "Fill 3 orders", "Finish 5 orders"],
  },
  shapes: {
    title: "Shape Pop",
    color: "#00aabf",
    type: "Learning",
    hint: "Pop the matching balloons to dress up as a monster!",
    goals: ["Pop a match", "Match 4 balloons", "Match 8 balloons"],
  },
  animals: {
    title: "Animal Pairs",
    color: "#a64be3",
    type: "Learning",
    hint: "Find Nellie and her friends! Flip two cards to match a pair.",
    goals: ["Find a pair", "Match 3 pairs", "Match 4 pairs"],
  },
} as const;
export type GameId = keyof typeof games;
export const gameIds = Object.keys(games) as GameId[];
export const maxStars = gameIds.reduce((sum, id) => sum + games[id].goals.length, 0);
export const home = "/personal/kids";

const progressKey = "bradley-arcade-stars-v1";
export type Stars = Partial<Record<GameId, number>>;

const profileKeys: Partial<Record<GameId, string>> = {
  hockey: "bradley-hockey-profile-v2",
  soccer: "bradley-soccer-profile-v1",
  "forest-run": "bradley-forest-profile-v2",
  "space-rescue": "bradley-space-rescue-v1",
};

export function savedProfile(id: GameId): Record<string, unknown> {
  try {
    const profileKey = profileKeys[id];
    return profileKey ? (JSON.parse(localStorage.getItem(profileKey) || "{}") ?? {}) : {};
  } catch {
    return {};
  }
}

function previousStars(id: GameId) {
  const profile = savedProfile(id);
  function has(key: string, min = 1) {
    const n = profile[key];
    return typeof n === "number" && Number.isSafeInteger(n) && n >= min;
  }
  switch (id) {
    case "space-rescue":
      return (has("totalRescues") ? 3 : 0) | (has("victories") ? 4 : 0);
    case "forest-run":
      return Number(has("bestRunStars", 5)) | (has("bestDistance", 150) ? 2 : 0) | (has("trailWins") ? 4 : 0);
    case "soccer":
      return Number(has("careerSaves")) | (has("bestStreak", 3) ? 2 : 0) | (has("cups") ? 4 : 0);
    case "hockey":
      return Number(has("career")) | (has("bestStreak", 3) ? 2 : 0) | (has("cups") ? 4 : 0);
    default:
      return 0;
  }
}

export function readStars(): Stars {
  try {
    const data = JSON.parse(localStorage.getItem(progressKey) ?? "{}");
    const stars: Stars = {};
    for (const id of gameIds) {
      stars[id] = previousStars(id) | (Number.isInteger(data?.[id]) ? data[id] & 7 : 0);
    }
    return stars;
  } catch {
    return {};
  }
}

export function earnStars(id: GameId, goals: boolean[]) {
  const stars = readStars();
  const bits = goals.reduce((mask, met, i) => (met ? mask | (1 << i) : mask), stars[id] ?? 0);
  if (bits !== stars[id]) {
    try {
      localStorage.setItem(progressKey, JSON.stringify({ ...stars, [id]: bits }));
    } catch {}
  }
  return bits;
}
export const starCount = (mask = 0) => [1, 2, 4].filter((bit) => mask & bit).length;

// The 3 x 3 reveal follows the objects in the illustration. Game order on
// the home screen can change without moving a piece a child has earned.
export const picnicPieces = [
  "space-rescue",
  "hockey",
  "shapes",
  "forest-run",
  "alphabet",
  "animals",
  "golf",
  "counting",
  "soccer",
] as const satisfies readonly GameId[];

// New adventures can unlock an existing piece without changing saved stars.
export function hasPicnicPiece(stars: Stars, id: (typeof picnicPieces)[number]) {
  return Boolean(
    stars[id] || (id === "space-rescue" && stars["sky-splash"]) || (id === "counting" && stars["pizza-dash"]) || (id === "forest-run" && stars.wildlight),
  );
}
