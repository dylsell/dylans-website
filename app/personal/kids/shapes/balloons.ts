export const forms = {
  circle: "M50 5a45 45 0 1 1 0 90 45 45 0 1 1 0-90",
  heart: "M50 22C19 -13 -18 31 17 66L42 90Q50 98 58 90L83 66C118 31 81-13 50 22",
  star: "M43 10Q50-2 57 10L68 31 90 34Q103 37 93 48L76 64 80 86Q81 99 69 93L50 82 31 93Q18 99 20 86L24 64 7 48Q-3 37 10 34L32 31Z",
  triangle: "M41 12Q50 -3 59 12L96 76Q104 92 86 92H14Q-4 92 4 76Z",
  square: "M18 7H82Q93 7 93 18V82Q93 93 82 93H18Q7 93 7 82V18Q7 7 18 7Z",
};
export const inks = {
  red: "#ed2440",
  yellow: "#ffc414",
  blue: "#137cff",
  green: "#0dbf63",
  purple: "#9a48ff",
  pink: "#ff56af",
};
export type Shape = keyof typeof forms;
export type Color = keyof typeof inks;
export type Mode = "shapes" | "colors" | "both";
export type Balloon = { shape: Shape; color: Color };

export function makeBalloons(mode: Mode, shapes: Shape[], colors: Color[]): Balloon[] {
  const [a, b, c] = shapes;
  const [x, y, z] = colors;
  const target = { shape: a, color: x };
  if (mode === "shapes") return [target, { shape: b, color: y }, { shape: c, color: z }];
  if (mode === "colors") return [target, { shape: a, color: y }, { shape: a, color: z }];
  return [target, { shape: a, color: y }, { shape: b, color: x }, { shape: c, color: z }];
}
