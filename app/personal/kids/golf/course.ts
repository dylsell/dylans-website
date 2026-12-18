import { holes } from "./guide";
import { routing, elevation, greenGrade } from "./routing";

export type Point = [number, number];
export type Patch = { shape: Point[]; left: number; right: number; top: number; bottom: number };
export type Bridge = { top: number; bottom: number; x1: number; x2: number; half: number };
export const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

export { holes };

export const tour =
  "https://www.bakerhill.org/club/scripts/custom/custom.asp?CID=986&NS=GOLF&PAGECFG=COURSETOURV2";
export const photo = (index: number) => "/personal/kids/golf/photo/" + (index + 1);
export const radius = 10;
export const cup = 17;

function center(path: Point[], d: number) {
  if (d <= 0) return 0;
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i];
    if (y >= d) {
      const [a, b] = path[i - 1];
      return a + ((x - a) * (d - b)) / (y - b);
    }
  }
  return 0;
}
function span(shape: Point[], d: number) {
  const xs: number[] = [];
  let prev = shape[shape.length - 1];
  for (const p of shape) {
    if (p[1] > d !== prev[1] > d) xs.push(prev[0] + ((p[0] - prev[0]) * (d - prev[1])) / (p[1] - prev[1]));
    prev = p;
  }
  return xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
}

function patch(shape: Point[]): Patch {
  const x = shape.map((p) => p[0]),
    y = shape.map((p) => p[1]);
  return { shape, left: Math.min(...x), right: Math.max(...x), top: Math.min(...y), bottom: Math.max(...y) };
}
export function inside(p: Patch, x: number, y: number) {
  if (x < p.left || x > p.right || y < p.top || y > p.bottom) return false;
  let hit = false,
    prev = p.shape[p.shape.length - 1];
  for (const a of p.shape) {
    if (a[1] > y !== prev[1] > y && x < ((prev[0] - a[0]) * (y - a[1])) / (prev[1] - a[1]) + a[0]) hit = !hit;
    prev = a;
  }
  return hit;
}
export function bridgeX(b: Bridge, y: number) {
  return b.x1 + (b.x2 - b.x1) * clamp((y - b.top) / (b.bottom - b.top), 0, 1);
}
// The map and the game share the same routing. Compress long approaches,
// broaden the path for banks, and enlarge detail near the flag.
export function course(index: number) {
  const info = holes[index],
    r = routing[index],
    n = index + 1;
  const length = Math.round(287 + info.yards * 0.71);
  const scale = length / r.length;
  const bend = 2.22;
  const at = (y: number) => center(r.path, (length - y) / scale) * bend;
  const width = (y: number) => {
    const d = (length - y) / scale;
    const w = Math.max(...r.fairway.map((p) => span(p, d)), 0);
    const grass = 76 + clamp((w - 26) * 0.98, -11, 23);
    const green = 102 + clamp((span(r.green, d) - 22) * 0.6, -7, 10);
    return Math.max(74 + (grass - 74) * clamp(w / 24, 0, 1), green - y * 0.31, 81 - (length - y) * 0.18);
  };
  const left: Point[] = [],
    right: Point[] = [];
  // Smooth transitions between sampled widths and the round tee / green caps.
  const count = Math.round(length / 12);
  for (let i = 0; i <= count; i++) {
    const y = (i * length) / count;
    let x = 0,
      w = 0;
    for (let j = -3; j <= 3; j++) {
      const z = clamp(y + j * 8, 0, length),
        k = (4 - Math.abs(j)) / 16;
      x += at(z) * k;
      w += width(z) * k;
    }
    const t = clamp(Math.min(y, length - y) / 52, 0, 1);
    x *= t;
    w = w * t + (y < length / 2 ? 102 : 79) * (1 - t);
    left.push([x - w, y]);
    right.push([x + w, y]);
  }
  const cap = (y: number, w: number, sign: number): Point[] =>
    Array.from({ length: 19 }, (_, i) => {
      const a = ((i + 1) * Math.PI) / 20;
      return [sign * w * Math.cos(a), y + sign * w * 0.83 * Math.sin(a)];
    });
  const wall = patch([...right, ...cap(length, 79, 1), ...left.reverse(), ...cap(0, 102, -1)]);
  // Preserve bunker outlines and their position relative to the nearest fairway.
  const sand = r.sand.map((shape) => {
    const p = patch(shape),
      u = (p.left + p.right) / 2,
      d = (p.top + p.bottom) / 2;
    let y = (r.length - d) * scale;
    const relative = u * bend - at(y);
    const w = clamp((p.right - p.left) * 1.42, 16, 51),
      h = clamp((p.bottom - p.top) * scale * 0.65, 16, 44);
    let x = at(y) + clamp(relative * 1.24, -72, 72);
    if (Math.abs(y) < 87) {
      x = clamp(u * 3.5, -74, 74);
      if (Math.hypot(x, y) < 38 + Math.max(w, h)) {
        const f = (40 + Math.max(w, h)) / Math.max(1, Math.hypot(x, y));
        x *= f;
        y *= f;
      }
      if (y < 0) y = Math.max(-52, y);
      // The sixteenth turns sharply just before the pin.
      if (n === 16 && x < 0 && y > 0) x += 18;
    }
    return patch(
      shape.map(([a, b]) => [
        x + ((a - u) * 2 * w) / (p.right - p.left),
        y - ((b - d) * 2 * h) / (p.bottom - p.top),
      ]),
    );
  });
  // Lakes extend outside the rails. Leave a playable route along the far bank.
  const water = r.water.map((shape) => {
    const p = patch(shape);
    const edge = (p.right + p.left) / 2;
    const y = (r.length - (p.top + p.bottom) / 2) * scale;
    const x = at(y) - 38;
    return patch(
      shape.map(([a, b]) => [
        x + (a - p.right) * Math.max(2.7, 85 / (p.right - edge)),
        (r.length - b) * scale,
      ]),
    );
  });
  const spans =
    n === 6
      ? [
          [0.27, 0.36],
          [0.68, 0.78],
        ]
      : n === 14
        ? [[0.32, 0.7]]
        : n === 17
          ? [[0.36, 0.68]]
          : [];
  const bridges: Bridge[] = spans.map(([a, b]) => ({
    top: a * length,
    bottom: b * length,
    x1: at(a * length),
    x2: at(b * length),
    half: n === 6 ? 48 : 43,
  }));
  const g = patch(r.green);
  const green = patch(
    r.green.map(([x, y]) => [(x * 141) / (g.right - g.left), ((r.length - y) * 115) / (g.bottom - g.top)]),
  );
  return { info, length, wall, sand, water, bridges, green, at };
}
export type Course = ReturnType<typeof course>;
export function surface(c: Course, x: number, y: number) {
  for (const b of c.bridges)
    if (y >= b.top && y <= b.bottom) return Math.abs(x - bridgeX(b, y)) < b.half ? "bridge" : "water";
  if (c.water.some((p) => inside(p, x, y))) return "water";
  if (c.sand.some((p) => inside(p, x, y))) return "sand";
  if (inside(c.green, x, y)) return "green";
  return "grass";
}
// USGS heights along each route drive the roll. Average over a short interval
// to soften jumps at map vertices. Static friction always wins on a gentle putt.
export function slope(c: Course, x: number, y: number): Point {
  const i = c.info.number - 1;
  if (y < 72) {
    const [right, forward] = greenGrade[i];
    let dx = -right * 11,
      dy = forward * 11;
    if (i === 8) dy += 19 * Math.cos(y * 0.18);
    if (i === 12 && x > 0) dx -= 30;
    if (i === 13) {
      dx += 18 * Math.sin(y * 0.08);
      dy += 15 * Math.cos(x * 0.07);
    }
    return [dx, dy];
  }
  const r = routing[i],
    z = elevation[i];
  const d = r.length * (1 - y / c.length);
  const height = (at: number) => {
    if (at <= 0) return 0;
    for (let j = 1; j < r.path.length; j++) {
      const y1 = r.path[j][1],
        y0 = r.path[j - 1][1];
      if (at <= y1) return z[j - 1] + ((z[j] - z[j - 1]) * (at - y0)) / (y1 - y0);
    }
    return z[z.length - 1];
  };
  return [0, clamp((height(d + 18) - height(d - 18)) * 5.8, -65, 62)];
}
