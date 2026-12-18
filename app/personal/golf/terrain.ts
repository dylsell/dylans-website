// Local yards. See docs/baker-routing.md for OSM and USGS sources.
import { routing, overview, greenGrade } from "../kids/golf/routing";
import { holes } from "../kids/golf/guide";
import heights from "./heights.json";
export type Point = { x: number; y: number };
export type Lie = "tee" | "fairway" | "rough" | "sand" | "green" | "fringe" | "water" | "woods" | "out";
export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export function smooth(n: number) {
  const t = clamp(n, 0, 1);
  return t * t * (3 - 2 * t);
}
export const tees = [
  { name: "Gold", color: "#e4ba55", yards: holes.map((h) => h.yards) },
  {
    name: "Black",
    color: "#5a6574",
    yards: [405, 527, 198, 524, 174, 409, 332, 347, 387, 448, 560, 388, 462, 180, 483, 358, 178, 400],
  },
  {
    name: "White",
    color: "#fffdf6",
    yards: [377, 508, 158, 468, 142, 348, 320, 326, 373, 397, 500, 370, 429, 153, 466, 345, 154, 364],
  },
  {
    name: "Green",
    color: "#6ec58c",
    yards: [349, 455, 137, 417, 108, 330, 266, 320, 333, 343, 470, 318, 371, 135, 384, 291, 115, 289],
  },
  {
    name: "Blue",
    color: "#6bace3",
    yards: [251, 393, 105, 322, 85, 276, 180, 277, 230, 278, 393, 246, 282, 96, 321, 281, 105, 236],
  },
];
export { holes };
function polygon(coords: number[][]) {
  const points = coords.map(([x, y]) => ({ x, y })),
    xs = points.map((p) => p.x),
    ys = points.map((p) => p.y);
  const left = Math.min(...xs),
    right = Math.max(...xs),
    near = Math.min(...ys),
    far = Math.max(...ys);
  const edges = points.map((a, i) => {
    const b = points[(i + 1) % points.length],
      dx = b.x - a.x,
      dy = b.y - a.y;
    return { x: a.x, y: a.y, dx, dy, end: b.y, inv: 1 / (dx * dx + dy * dy || 1) };
  });
  function dist(x: number, y: number, limit = 4) {
    if (x < left - limit || x > right + limit || y < near - limit || y > far + limit) return limit;
    let d = limit * limit,
      inside = false;
    for (const e of edges) {
      const u = x - e.x,
        v = y - e.y,
        t = clamp((u * e.dx + v * e.dy) * e.inv, 0, 1);
      if (e.y > y !== e.end > y && u < (v * e.dx) / e.dy) inside = !inside;
      d = Math.min(d, (u - t * e.dx) ** 2 + (v - t * e.dy) ** 2);
    }
    return Math.sqrt(d) * (inside ? -1 : 1);
  }
  return { points, dist };
}
function cubic(a: number, b: number, c: number, d: number, t: number) {
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}
function altitude(east: number, north: number) {
  const v = clamp((north + 1140) / 6, 1, heights.length - 2.001),
    u = clamp((east + 792) / 6, 1, heights[0].length - 2.001);
  const row = Math.floor(v),
    col = Math.floor(u);
  const line = (r: number[]) => cubic(r[col - 1], r[col], r[col + 1], r[col + 2], u - col);
  return (
    cubic(
      line(heights[row - 1]),
      line(heights[row]),
      line(heights[row + 1]),
      line(heights[row + 2]),
      v - row,
    ) * 0.1
  );
}
function marshes(index: number) {
  const spans: Record<number, number[][]> = {
    5: [
      [72, 132],
      [284, 310],
    ],
    13: [[58, 137]],
    16: [[72, 139]],
  };
  return (spans[index] ?? []).map(([a, b]) => {
    // The wetland outlines are estimates. Leave a tongue of solid ground
    // for the forward tees while keeping the crossing wide at the sides.
    const rim = (start: number, j: number) =>
      Array.from({ length: 20 }, (_, i) => {
        const x = -85 + i * 10,
          y = start + 4 * Math.cos(i * 1.7 + j) + 6 * Math.sin(0.6 * i + j);
        if (start !== a || a > 150) return [x, y];
        const bank = index === 16 ? 110 : 115;
        const neck = 1 - smooth((Math.abs(x) - 28) / 32);
        return [x, lerp(y, bank + 3 * Math.sin(i), neck)];
      });
    return polygon([...rim(a, 1), ...rim(b, 3).reverse()]);
  });
}
export function makeHole(index: number, teeBox = 0) {
  const route = routing[index],
    info = holes[index],
    length = route.length;
  const path = route.path.map(([x, y]) => ({ x, y }));
  const center = (y: number) => {
    for (let i = 1; i < path.length; i++)
      if (path[i].y >= y)
        return lerp(
          path[i - 1].x,
          path[i].x,
          clamp((y - path[i - 1].y) / (path[i].y - path[i - 1].y), 0, 1),
        );
    return 0;
  };
  const pin = { x: 0, y: length },
    yards = tees[teeBox].yards[index];
  const teeY = length * (1 - yards / info.yards),
    tee = { x: center(teeY), y: teeY };
  const fairway = route.fairway.map(polygon),
    green = polygon(route.green),
    sand = route.sand.map(polygon),
    water = route.water.map(polygon),
    marsh = marshes(index);
  const [[e, n], [ex, ny]] = overview[index],
    ux = (ex - e) / length,
    uy = (ny - n) / length;
  const base = (x: number, y: number) => altitude(e + x * uy + y * ux, n - x * ux + y * uy);
  const origin = base(tee.x, tee.y),
    target = base(0, length) - origin;
  const [gx, gy] = greenGrade[index];
  const grade = { x: gx * 0.006, y: gy * 0.006 };
  const ponds = water.map((p) => ({ ...p, h: base(p.points[0].x, p.points[0].y) - origin - 0.18 }));
  const teeAngle = Math.atan2(center(tee.y + 50) - tee.x, 50),
    sa = Math.sin(teeAngle),
    ca = Math.cos(teeAngle);
  function pad(x: number, y: number) {
    const a = x - tee.x,
      b = y - tee.y;
    const w = Math.abs(a * ca - b * sa) - 4.7,
      l = Math.abs(b * ca + a * sa) - 6.4;
    return Math.sqrt(Math.max(0, w) ** 2 + Math.max(0, l) ** 2) + Math.min(0, Math.max(w, l)) - 1.7;
  }
  function height(x: number, y: number) {
    const t = pad(x, y);
    if (t < 0.3) return 0;
    let h = base(x, y) - origin;
    if (y > length - 40) {
      const g = green.dist(x, y, 10);
      if (g < 10) {
        const ripple = 0.045 * Math.sin(x * 0.37) * Math.sin((y - length) * 0.35);
        h = lerp(target + x * grade.x + (y - length) * grade.y + ripple, h, smooth(g / 10));
      }
    }
    for (const p of sand) {
      const d = p.dist(x, y, 2);
      if (d < 2) h -= 0.54 * smooth((2 - d) / 4);
    }
    for (const p of ponds) {
      const d = p.dist(x, y, 6);
      if (d < 6) h = lerp(p.h, h, smooth(d / 6));
    }
    return h * smooth((t - 0.3) / 5);
  }
  const edge = (y: number) => 49 + 6 * Math.cos(y * 0.05 + index) + 4 * Math.sin(y * 0.17);
  function lie(x: number, y: number): Lie {
    const lateral = Math.abs(x - center(y));
    if (lateral > 86 || y > length + 55 || y < -45) return "out";
    if (pad(x, y) < 0) return "tee";
    if (water.some((p) => p.dist(x, y) < 0) || marsh.some((p) => p.dist(x, y) < 0)) return "water";
    if (sand.some((p) => p.dist(x, y) < 0)) return "sand";
    const g = green.dist(x, y);
    if (g < 0) return "green";
    if (g < 1.85) return "fringe";
    if (fairway.some((p) => p.dist(x, y) < 0)) return "fairway";
    if (lateral > edge(y) || y > length + 35 || y < -31) return "woods";
    return "rough";
  }
  return {
    index,
    teeBox,
    length,
    yards,
    par: info.par,
    tee,
    teeAngle,
    pin,
    path,
    center,
    green,
    grade,
    sand,
    water,
    marsh,
    fairway,
    edge,
    height,
    lie,
    pad,
  };
}
export type Hole = ReturnType<typeof makeHole>;
