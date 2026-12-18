import { clamp, cup, type Course, type Point, radius, slope, surface } from "./course";

export const hz = 120;
export type Impact = "bank" | "sand" | "splash" | "cup";
export type Frame = { x: number; y: number; speed: number; impact?: Impact };
export type Shot = { frames: Frame[]; outcome: "water" | "cup" | "rest"; end: Point };
export const aim = (from: Point, to: Point) => Math.atan2(to[0] - from[0], from[1] - to[1]);
export function startingAim(c: Course, from: Point) {
  const y = Math.max(0, from[1] - c.length * 0.5);
  return aim(from, [c.at(y), y]);
}
// Trace once per aim change. Playback and the dotted preview share the exact same
// fixed steps, so speed and the point of a bank don't depend on display refresh.
export function trace(c: Course, from: Point, angle: number, power: number): Shot {
  const p = clamp(power, 0, 1);
  const speed = 520 * (0.18 * p + 0.82 * Math.sqrt(p));
  let [x, y] = from,
    vx = Math.sin(angle) * speed,
    vy = -Math.cos(angle) * speed;
  const frames: Frame[] = [{ x, y, speed }];
  const rail = c.wall.shape;
  let last = surface(c, x, y);
  for (let frame = 1; frame <= hz * 5; frame++) {
    let impact: Impact | undefined;
    const [sx, sy] = slope(c, x, y);
    const drag = last === "sand" ? 800 : last === "green" ? 236 : last === "bridge" ? 217 : 260;
    const v = Math.hypot(vx, vy);
    if (v < drag / hz + 1) break;
    const ratio = 1 - drag / hz / v;
    vx = vx * ratio + sx / hz;
    vy = vy * ratio + sy / hz;
    x += vx / hz;
    y += vy / hz;
    // Project the ball out of the rail, reflect only incoming normal velocity.
    // The ordered wall winds clockwise in screen coordinates.
    for (let i = 0; i < rail.length; i++) {
      const [a, b] = rail[i],
        [m, n] = rail[(i + 1) % rail.length];
      if (
        y < Math.min(b, n) - radius ||
        y > Math.max(b, n) + radius ||
        x < Math.min(a, m) - radius ||
        x > Math.max(a, m) + radius
      )
        continue;
      const dx = m - a,
        dy = n - b,
        d2 = dx * dx + dy * dy;
      const t = clamp(((x - a) * dx + (y - b) * dy) / d2, 0, 1);
      const u = x - a - t * dx,
        w = y - b - t * dy,
        d = u * u + w * w;
      if (d >= radius * radius || d < 1e-10) continue;
      const len = Math.sqrt(d),
        nx = u / len,
        ny = w / len;
      x += nx * (radius - len);
      y += ny * (radius - len);
      const normal = vx * nx + vy * ny;
      if (normal < 0) {
        vx = (vx - 1.79 * normal * nx) * 0.975;
        vy = (vy - 1.79 * normal * ny) * 0.975;
        if (normal < -35) impact = "bank";
      }
    }
    const mat = surface(c, x, y);
    if (mat === "water") {
      frames.push({ x, y, speed: v, impact: "splash" });
      return { frames, end: [...from], outcome: "water" };
    }
    if (mat === "sand" && last !== "sand") {
      vx *= 0.75;
      vy *= 0.75;
      impact = "sand";
    }
    last = mat;
    const dist = Math.hypot(x, y);
    // Fast shots run across the lip. A gently rolling ball gets a little
    // extra help within a ball's width of the hole.
    if (dist < cup + 6 && v < 365) {
      const capture = cup + 4 - v * 0.022;
      if (dist < capture) {
        frames.push({ x, y, speed: v, impact: "cup" });
        for (let i = 1; i <= 14; i++)
          frames.push({ x: x * (1 - i / 14), y: y * (1 - i / 14), speed: v * (1 - i / 14) });
        return { frames, end: [0, 0], outcome: "cup" };
      }
      vx -= (x / dist) * 6;
      vy -= (y / dist) * 6;
    }
    frames.push({ x, y, speed: v, impact });
  }
  return { frames, end: [x, y], outcome: "rest" };
}
