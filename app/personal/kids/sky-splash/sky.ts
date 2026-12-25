import { heights, type Flight } from "./flight";

export function paint(c: CanvasRenderingContext2D, f: Flight, w: number, h: number) {
  const t = f.time,
    d = f.distance,
    u = Math.min(h, w * 1.25),
    x = w / 2;
  function oval(color: string, a: number, b: number, r: number, s = r) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(a, b, r, s, 0, 0, Math.PI * 2);
    c.fill();
  }
  function poly(color: string, ...p: number[]) {
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  function gradient(y: number, end: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, y, 0, end);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    c.fillStyle = g;
    c.fillRect(0, y, w, end - y);
  }
  const horizon = h * 0.405;
  gradient(0, horizon, "#0074ea", "#4bc9ff", "#fff2bf");
  oval("#fff7b655", w * 0.78, h * 0.23, u * 0.102);
  oval("#fffce0", w * 0.78, h * 0.23, u * 0.073);
  for (let i = 0; i < 12; i++) {
    const a = (((i * 0.381 + d * 0.004) % 1.3) - 0.15) * w,
      b = h * (0.12 + (i % 4) * 0.07);
    const r = u * (0.019 + (i % 3) * 0.012);
    oval("#def6ff", a, b, r * 3, r * 0.64);
    for (let n = -1; n < 2; n++)
      oval("#fffefa", a + n * r * 1.22, b - r * 0.44, r * (n ? 0.93 : 1.42), r * (n ? 0.74 : 1.22));
  }
  for (let i = 0; i < 22; i++) {
    const a = (w * i) / 20,
      b = horizon - u * (0.04 + 0.08 * Math.sin(i * 15) ** 2);
    poly("#60b4cb", a - u * 0.12, horizon, a, b, a + u * 0.12, horizon);
    poly("#4795be", a, b, a + u * 0.12, horizon, a + u * 0.028, horizon);
  }
  gradient(horizon, h, "#18cbdc", "#007aca", "#003d99");
  for (let i = 0; i < 170; i++) {
    const z = ((i * 0.313 + d * 0.083) % 1) ** 2;
    oval(
      i % 3 ? "#aaffff66" : "#ffffffaa",
      x + Math.sin(i * 52) * w * (0.51 + z),
      horizon + z * h * 0.6,
      u * (0.004 + 0.065 * z),
      u * (0.0008 + 0.002 * z),
    );
  }
  function island(a: number, b: number, r: number) {
    c.save();
    c.translate(a, b);
    c.scale(r, r);
    oval("#83ffef", 0, 26, 110, 22);
    oval("#2295a9", 0, 25, 97, 18);
    poly("#944636", -92, 0, -73, 29, -20, 38, 68, 31, 91, 0);
    poly("#dd7043", -92, 0, -73, 29, -39, 35, -51, 0);
    poly("#ffab50", -35, 0, -20, 38, 3, 36, 14, 0);
    oval("#ffcd68", 0, 5, 94, 18);
    oval("#30ae56", 0, -1, 94, 18);
    oval("#a4df3a", 0, -6, 86, 15);
    for (const k of [-68, 57, -47, 73]) {
      c.save();
      c.translate(k, -6 + Math.sin(k) * 6);
      const size = 1 + Math.sin(k) * 0.34;
      c.scale(size, size);
      poly("#794334", -3, 0, -3, -16, 3, -16, 3, 0);
      for (const y of [-6, -18, -28]) {
        poly("#007963", -15, y, 0, y - 29, 15, y);
        poly("#14bd61", -15, y, 0, y - 29, 2, y - 4);
      }
      c.restore();
    }
    c.restore();
  }
  for (let i = 0; i < 6; i++) {
    const z = ((d * 0.052 + i / 6) % 1) ** 2;
    island(x + (i % 2 ? 1 : -1) * w * (0.18 + z * 0.63), horizon + h * z * 0.61, u * (0.00048 + 0.0026 * z));
  }
  const target = heights[f.saved - (f.splash ? 1 : 0)] ?? 0;
  const zoom = f.phase === "practice" ? 1 : f.approach;
  const base = h * 0.39 + zoom * h * 0.075 - target * h * 0.103;
  const r = (u * (0.38 + 0.62 * zoom)) / 520;
  island(x, base, r);
  const aim = h * 0.39 + zoom * h * 0.075 - f.altitude * h * 0.103 - 42 * r;
  c.save();
  c.translate(x, base);
  c.scale(r, r);
  if (!f.splash && f.phase !== "won") {
    for (let i = 0; i < 7; i++) {
      const z = (t * 0.6 + i / 7) % 1;
      oval("#675a7588", Math.sin(8 * z) * 11 + z * 43, -49 - z * 85, 6 + z * 14);
    }
    for (let i = -2; i <= 2; i++) {
      const v = 76 - Math.abs(i) * 16 + Math.sin(t * 9 + i) * 9;
      const a = i * 11;
      oval("#ff4615", a, -23, 16, 20);
      poly("#ff4615", a - 16, -22, a + Math.sin(t * 6 + i) * 10, -v, a + 16, -22);
      oval("#ffb400", a, -19, 11, 15);
      poly("#ffb400", a - 10, -18, a + 4, -v * 0.72, a + 11, -18);
    }
    oval("#fff965", 0, -20, 14, 18);
  } else {
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4,
        b = (1.6 - f.splash) * (65 + (i % 6) * 14);
      oval(["#fff", "#ffeb48", "#16eaff"][i % 3], Math.cos(a) * b, -40 + Math.sin(a) * b + b * b * 0.004, 4);
    }
  }
  c.restore();
  // A segmented sight shows where the forward water jets will land.
  c.strokeStyle = "#fff";
  c.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.arc(x, aim, u * 0.078, (i * Math.PI) / 2 + 0.23, ((i + 1) * Math.PI) / 2 - 0.23);
    c.stroke();
  }
  oval("#fff", x, aim, 3);
  const y = h * 0.67 - f.altitude * h * 0.076 + Math.sin(t * 3) * 3;
  const scale = u / 570;
  if (f.spray) {
    for (const side of [-1, 1])
      for (let i = 0; i < 24; i++) {
        const z = (i / 24 + t * 2.8) % 1;
        const a = x + side * (66 * scale * (1 - z) + Math.sin(i * 4) * 3);
        const b = y + (aim - y) * z;
        oval("#00baff", a, b, scale * (8 - 5 * z), scale * (12 - 8 * z));
        oval("#c9ffff", a - 1, b - 2, scale * (5 - 3 * z), scale * (8 - 6 * z));
      }
  }
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.rotate(0.045 * Math.sin(t * 1.8) + (f.height - f.altitude) * 0.19);
  // Twin tails, swept wings, intake fairings and afterburners.
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    poly("#1a3872", 12, -53, 151, 16, 150, 27, 23, 19);
    poly("#daf4ff", 12, -57, 151, 13, 150, 21, 23, 13);
    poly("#95bade", 27, -34, 145, 18, 26, 11);
    poly("#fa391e", 100, -13, 135, 5, 135, 20, 100, 18);
    poly("#ffb31c", 92, -17, 100, -13, 100, 18, 92, 17);
    poly("#173568", 18, -14, 47, -14, 90, 42, 20, 33);
    poly("#ff4924", 18, -19, 47, -19, 90, 36, 20, 28);
    poly("#14478f", 29, 11, 49, -65, 65, -68, 53, 16);
    poly("#ff3f23", 33, 7, 49, -65, 63, -68, 50, 11);
    poly("#fff6d7", 41, -31, 44, -43, 60, -50, 57, -38);
    oval("#234880", 24, 12, 20, 30);
    oval("#92bbd7", 24, 4, 19, 30);
    const length = 15 + f.speed * 9 + Math.sin(t * 35) * 3;
    poly("#ff6818", 8, 27, 24, 35 + length, 40, 27);
    poly("#ffdc32", 11, 27, 24, 24 + length, 37, 27);
    oval("#172b56", 24, 26, 18, 15);
    oval("#ff7925", 24, 27, 14, 11);
    oval("#fff799", 24, 28, 9, 7);
    c.restore();
  }
  oval("#eefaff", 0, -24, 23, 61);
  poly("#ff4724", -17, -17, 0, 44, 17, -17);
  oval("#133575", 0, -39, 18, 33);
  oval("#008fe1", 0, -46, 14, 24);
  oval("#8bffff", -5, -53, 6, 12);
  poly("#ffe33f", 0, -19, 4, -10, 14, -10, 6, -4, 9, 6, 0, 0, -9, 6, -6, -4, -14, -10, -4, -10);
  c.restore();
}
