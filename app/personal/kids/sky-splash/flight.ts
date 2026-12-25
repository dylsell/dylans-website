export const controls = ["Up", "Down", "Spray", "Slower", "Faster"] as const;
export type Command = (typeof controls)[number] | "Go" | "Pause";
const words: Record<string, Command> = {
  up: "Up",
  higher: "Up",
  climb: "Up",
  down: "Down",
  lower: "Down",
  dive: "Down",
  faster: "Faster",
  fast: "Faster",
  boost: "Faster",
  slower: "Slower",
  slow: "Slower",
  spray: "Spray",
  splash: "Spray",
  water: "Spray",
  squirt: "Spray",
  fire: "Spray",
  go: "Go",
  start: "Go",
  fly: "Go",
  resume: "Go",
  pause: "Pause",
  stop: "Pause",
};

export const grammar = JSON.stringify([
  ...Object.keys(words),
  "go faster",
  "go slower",
  "go up",
  "go down",
  "spray water",
  "slow down",
  "speed up",
  "[unk]",
]);

export function commands(text: string) {
  const tokens = text.toLowerCase().match(/[a-z]+/g) ?? [];
  return tokens.flatMap((word, i) => {
    if (word === "speed" && tokens[i + 1] === "up") return ["Faster" as const];
    if ((word === "up" && tokens[i - 1] === "speed") || (word === "down" && tokens[i - 1] === "slow"))
      return [];
    if (word === "water" && words[tokens[i - 1]] === "Spray") return [];
    if (word === "go" && tokens[i + 1] in words) return [];
    return Object.hasOwn(words, word) ? [words[word]] : [];
  });
}

export const heights = [0, 1, 0, -1, 0];
export function flight() {
  return {
    height: 0,
    altitude: 0,
    speed: 2,
    time: 0,
    distance: 0,
    approach: 0,
    saved: 0,
    spray: 0,
    splash: 0,
    phase: "practice" as "practice" | "flying" | "paused" | "won",
  };
}
export type Flight = ReturnType<typeof flight>;
export function steer(f: Flight, c: Command) {
  if (c === "Go") {
    if (f.phase === "won") Object.assign(f, flight());
    f.phase = "flying";
    return;
  }
  if (f.phase === "paused" || f.phase === "won") return;
  if (c === "Pause" && f.phase === "flying") f.phase = "paused";
  if (c === "Up") f.height = Math.min(1, f.height + 1);
  if (c === "Down") f.height = Math.max(-1, f.height - 1);
  if (c === "Faster") f.speed = Math.min(3, f.speed + 1);
  if (c === "Slower") f.speed = Math.max(1, f.speed - 1);
  if (c === "Spray") f.spray = 1.8;
}
export function tick(f: Flight, dt: number) {
  if (f.phase === "paused" || f.phase === "won") return;
  f.time += dt;
  f.altitude += (f.height - f.altitude) * (1 - Math.exp(-6 * dt));
  f.distance += dt * f.speed * (f.approach === 1 ? 0.25 : 1);
  f.spray = Math.max(0, f.spray - dt);
  if (f.phase !== "flying") return;
  if (f.splash > 0) {
    f.splash = Math.max(0, f.splash - dt);
    if (!f.splash) {
      f.approach = 0;
      if (f.saved === heights.length) f.phase = "won";
    }
    return;
  }
  f.approach = Math.min(1, f.approach + dt * f.speed * 0.14);
  if (f.approach >= 0.75 && f.spray > 0 && f.spray <= 1.5 && Math.abs(f.altitude - heights[f.saved]) < 0.2) {
    f.saved++;
    f.splash = 1.6;
    f.spray = 0;
  }
}
