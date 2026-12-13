import { shuffled } from "../_arcade/shuffle";

export type Mode = "match" | "count";
export type Flag = { number: number; x: number; y: number; color: string };
export type Hole = { target: number; flags: Flag[]; tee: number };

const colors = ["#ed3056", "#1981f2", "#973bef"];
const numbers = [1, 2, 3, 4, 5];

export function makeCourse(mode: Mode): Hole[] {
  // Introduce a second distractor only after the first two putts.
  const targets = mode === "match" ? numbers : shuffled(numbers);
  return targets.map((target, index) => {
    const others = shuffled(numbers.filter((n) => n !== target)).slice(0, index < 2 ? 1 : 2);
    const positions = others.length === 1 ? [29, 71] : [18, 50, 82];
    const flags = shuffled([target, ...others]).map((number, i) => ({
      number,
      x: positions[i],
      y: [58, 52, 61][(i + index) % 3],
      color: colors[(i + index) % 3],
    }));
    return { target, flags, tee: [50, 44, 57, 41, 50][index] };
  });
}
