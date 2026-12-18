import { type Course, type Point, inside, slope } from "./course";
import { barn, tree } from "./woods";

type Ctx = CanvasRenderingContext2D;
export function view(c: Course, w: number, h: number) {
  const wide = w / h > 1.22,
    short = h <= 500;
  const top = short ? 50 : 72,
    bottom = short ? 59 : 102;
  const breadth = c.wall.right - c.wall.left,
    depth = c.length + 192;
  const scale = wide
    ? Math.min((w - 60) / depth, (h - top - bottom) / (breadth + 26))
    : Math.min((w - 38) / (breadth + 12), (h - top - bottom) / depth);
  const s = Math.max(0.12, scale);
  const mid = (c.wall.right + c.wall.left) / 2,
    d = c.length / 2 - 13;
  const ox = w / 2 + (wide ? d : -mid) * s,
    oy = (h + top - bottom) / 2 - (wide ? mid : d) * s;
  const world = (x: number, y: number): Point =>
    wide ? [(y - oy) / s, (ox - x) / s] : [(x - ox) / s, (y - oy) / s];
  const project = (x: number, y: number): Point =>
    wide ? [ox - y * s, oy + x * s] : [ox + x * s, oy + y * s];
  return { w, h, s, ox, oy, wide, project, world };
}
export type View = ReturnType<typeof view>;
export function seedRandom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function dot(ctx: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient, ry = r) {
  ctx.beginPath();
  ctx.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
function shape(points: Point[], round = false) {
  const p = new Path2D();
  if (round) {
    let prev = points[points.length - 1];
    p.moveTo((prev[0] + points[0][0]) / 2, (prev[1] + points[0][1]) / 2);
    for (let i = 0; i < points.length; i++) {
      prev = points[i];
      const next = points[(i + 1) % points.length];
      p.quadraticCurveTo(prev[0], prev[1], (prev[0] + next[0]) / 2, (prev[1] + next[1]) / 2);
    }
  } else for (const pt of points) p.lineTo(...pt);
  p.closePath();
  return p;
}
function stroke(ctx: Ctx, p: Path2D, width: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(p);
}
function fill(ctx: Ctx, p: Path2D, color: string | CanvasGradient) {
  ctx.fillStyle = color;
  ctx.fill(p);
}
function gradient(ctx: Ctx, x: number, y: number, dx: number, dy: number, ...colors: string[]) {
  const g = ctx.createLinearGradient(x, y, x + dx, y + dy);
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
  return g;
}
function stream(
  ctx: Ctx,
  p: Path2D,
  x: number,
  y: number,
  width: number,
  height: number,
  rand: () => number,
) {
  ctx.save();
  stroke(ctx, p, 12, "#3c7e39");
  stroke(ctx, p, 6, "#ccda73");
  fill(ctx, p, gradient(ctx, x, y, 0, height, "#057d95", "#07bad3", "#57e7d1", "#139dc0"));
  ctx.clip(p);
  stroke(ctx, p, 9, "#115c7766");
  stroke(ctx, p, 3, "#0a616f");
  ctx.fillStyle = "#ffffff7a";
  for (let j = 0; j < 55; j++) {
    const px = x + rand() * width,
      py = y + height * rand();
    ctx.fillRect(px, py, 4 + rand() * 14, 1.6);
    if (j % 6 === 0) {
      dot(ctx, px + 5, py + 5, 6, "#449843", 4);
      dot(ctx, px + 5, py + 4, 5, "#b5ec5c", 3.7);
    }
  }
  ctx.restore();
}

function plant(ctx: Ctx, x: number, y: number, r: number, rand: () => number, flower: boolean) {
  const col = ["#fffce1", "#ff86b2", "#ffb828", "#fffdf3"][Math.floor(rand() * 4)];
  dot(ctx, x + 2, y + 2, r, "#194a3944", r * 0.6);
  for (let k = 0; k < 4; k++) {
    const a = k * 2.4;
    dot(ctx, x + Math.sin(a) * r * 0.5, y + Math.cos(a) * r * 0.4, r * 0.45, k < 2 ? "#489639" : "#a0d847");
  }
  if (flower) {
    for (let k = 0; k < 5; k++) {
      const a = k * Math.PI * 0.4;
      dot(ctx, x + r * 0.44 * Math.sin(a), y - r * 0.45 + r * 0.44 * Math.cos(a), r * 0.33, col);
    }
    dot(ctx, x, y - r * 0.45, r * 0.32, "#ffad11");
  }
}

export function landscape(ctx: Ctx, c: Course, v: View) {
  const { w, h, s, ox, oy, wide, project, world } = v;
  const rand = seedRandom(4413 * c.info.number);
  const n = c.info.number;
  ctx.fillStyle = gradient(ctx, 0, 0, w * 0.3, h, "#4b9b4a", "#87c63b", "#4a9e40");
  ctx.fillRect(0, 0, w, h);
  // A clearing surrounded by a mixed stand of pines and maples. Canopies
  // remain upright even when the course is turned for landscape play.
  const unit = Math.max(0.68, s);
  for (let i = 0; i < 650; i++) {
    const x = rand() * w,
      y = rand() * h;
    dot(ctx, x, y, rand() * 55 * unit, i % 2 ? "#1657360c" : "#e4ff810e");
  }
  const clubhouse = n === 1 || n === 9 || n === 10 || n === 18;
  const [bx, by] = project((n === 1 || n === 10 ? -1 : 1) * 156, n === 1 || n === 10 ? c.length - 60 : 28);
  const pond = c.water[0];
  const trees: { x: number; y: number; r: number }[] = [];
  for (let y = -25; y < h + 45; y += 42 * unit)
    for (let x = -30; x < w + 40; x += 39 * unit) {
      const a = x + rand() * 34 * unit,
        b = y + rand() * 34 * unit;
      const [u, t] = world(a, b);
      if (inside(c.wall, u, t) || (pond && inside(pond, u, t))) continue;
      const dist = Math.max(Math.abs(u - c.at(t)) - 100, -t - 95, t - c.length - 78);
      if (dist < 65 && rand() < 0.58) continue;
      if (clubhouse && Math.hypot(a - bx, b - by) < 63 * unit) continue;
      trees.push({ x: a, y: b, r: unit * (19 + rand() * 23) });
    }
  for (let i = 0; i < Math.min(2900, (w * h) / 205); i++) {
    const x = rand() * w,
      y = rand() * h;
    const [u, t] = world(x, y);
    if (inside(c.wall, u, t)) continue;
    plant(ctx, x, y, (2 + rand() * 5) * unit, rand, rand() < (n === 17 ? 0.69 : 0.26));
  }
  trees
    .sort((a, b) => a.y - b.y)
    .forEach(({ x, y, r }, j) => {
      const a = rand(),
        autumn = n > 12 ? 0.24 : 0.12;
      tree(
        ctx,
        x,
        y,
        r,
        j * 7 + n,
        a < autumn * 0.4 ? "red" : a < autumn ? "gold" : a < 0.55 ? "pine" : a < 0.84 ? "maple" : "birch",
      );
    });
  if (clubhouse) barn(ctx, bx, by, 103 * unit);
  const vignette = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) * 0.59);
  vignette.addColorStop(0, "#01371d00");
  vignette.addColorStop(0.56, "#02382f12");
  vignette.addColorStop(1, "#022b2fc7");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(s, s);
  if (wide) ctx.rotate(Math.PI / 2);
  const rail = shape(c.wall.shape),
    { left, right, top, bottom } = c.wall;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // A beveled edge sits just outside the collision wall.
  ctx.save();
  ctx.translate(wide ? 8 : 2, wide ? -2 : 8);
  ctx.shadowColor = "#153123a8";
  ctx.shadowOffsetY = 7;
  ctx.shadowBlur = 12;
  stroke(ctx, rail, 29, "#523019");
  fill(ctx, rail, "#523019");
  ctx.restore();
  stroke(ctx, rail, 29, "#613414");
  stroke(ctx, rail, 24, "#ffed99");
  stroke(ctx, rail, 20, "#eca85c");
  ctx.save();
  ctx.setLineDash([2, 41]);
  stroke(ctx, rail, 21, "#925126");
  ctx.restore();
  stroke(ctx, rail, 7, "#a15623");
  fill(
    ctx,
    rail,
    gradient(ctx, 0, top, 0, bottom - top, "#79cd45", "#9fdd47", "#70ca46", "#93db46", "#75c745"),
  );
  ctx.save();
  ctx.clip(rail);
  const breadth = right - left;
  for (let y = top; y <= bottom; y += 46) {
    ctx.fillStyle = "#3e9d3240";
    ctx.fillRect(left, y, breadth, 23);
  }
  for (let j = 0; j < 5300; j++) {
    const x = left + rand() * breadth,
      y = top + rand() * (bottom - top);
    ctx.fillStyle = j % 3 ? "#256b2b17" : "#ffffba4a";
    ctx.fillRect(x, y, 1 + rand() * 2, 1.3);
  }
  stroke(ctx, rail, 36, "#22773842");
  stroke(ctx, rail, 20, "#12602c3d");
  stroke(ctx, rail, 8, "#0b452c44");
  // Soft sun across turf and a few discreet chevrons indicating downhill.
  const g = shape(c.green.shape, true);
  stroke(ctx, g, 9, "#316d2544");
  stroke(ctx, g, 5, "#67af35");
  fill(ctx, g, gradient(ctx, -20, -55, 40, 105, "#e2fc6f", "#bce952", "#a0db39"));
  ctx.save();
  ctx.clip(g);
  for (let x = -200; x < 200; x += 24) {
    ctx.strokeStyle = "#ffffff16";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(x, -120);
    ctx.lineTo(x + 120, 120);
    ctx.stroke();
  }
  ctx.restore();
  if (n === 9) {
    for (const y of [15, 39, 63]) {
      ctx.beginPath();
      ctx.moveTo(-80, y);
      ctx.quadraticCurveTo(0, y - 9, 90, y);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#568e2c77";
      ctx.stroke();
      ctx.translate(0, 2);
      ctx.strokeStyle = "#efffc372";
      ctx.stroke();
      ctx.translate(0, -2);
    }
  }
  for (let y = 112; y < c.length - 52; y += 108) {
    const [, dy] = slope(c, 0, y);
    if (Math.abs(dy) < 22) continue;
    ctx.save();
    ctx.translate(c.at(y), y);
    if (dy > 0) ctx.rotate(Math.PI);
    ctx.strokeStyle = "#eaffb267";
    ctx.lineWidth = 3;
    for (let j = 0; j < 2; j++) {
      ctx.beginPath();
      ctx.moveTo(-8, j * 8);
      ctx.lineTo(0, j * 8 - 4);
      ctx.lineTo(8, j * 8);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const p of c.sand) {
    const bunker = shape(p.shape, true);
    ctx.save();
    stroke(ctx, bunker, 8, "#517d29");
    stroke(ctx, bunker, 4, "#b58337");
    fill(
      ctx,
      bunker,
      gradient(ctx, 0, p.top, 0, p.bottom - p.top, "#d79237", "#ffce69", "#ffe89b", "#ffda7e"),
    );
    ctx.clip(bunker);
    for (let k = 0; k < 160; k++) {
      const a = p.left + rand() * (p.right - p.left),
        b = p.top + rand() * (p.bottom - p.top);
      dot(ctx, a, b, rand() * 0.95 + 0.36, k % 2 ? "#aa632b66" : "#fff9bfaa");
    }
    stroke(ctx, bunker, 6, "#9c4b183d");
    ctx.restore();
  }
  for (const b of c.bridges) {
    const p = new Path2D();
    p.rect(left - 5, b.top, breadth + 10, b.bottom - b.top);
    stream(ctx, p, left, b.top, breadth, b.bottom - b.top, rand);
    for (const y of [b.top, b.bottom])
      for (let j = 0; j < 32; j++) {
        const x = c.at(y) + rand() * 172 - 86;
        plant(ctx, x, y + (rand() - 0.5) * 8, rand() * 6 + 3, rand, n === 17);
      }
    ctx.save();
    const skew = (b.x2 - b.x1) / (b.bottom - b.top);
    ctx.transform(1, 0, skew, 1, b.x1 - skew * b.top, 0);
    const steps = Math.round((b.bottom - b.top + 10) / 12);
    const plank = (b.bottom - b.top + 10) / steps;
    for (let j = 0; j < steps; j++) {
      const y = b.top - 5 + j * plank,
        x = 0;
      ctx.fillStyle = "#7f4022";
      ctx.fillRect(x - b.half, y, 2 * b.half, plank + 2);
      ctx.fillStyle = j % 2 ? "#e99b4f" : "#f6b463";
      ctx.fillRect(x - b.half, y, 2 * b.half, plank - 1);
      ctx.fillStyle = "#ffe29b";
      ctx.fillRect(x - b.half, y, 2 * b.half, 1.7);
      for (let k = -1; k <= 1; k += 2) dot(ctx, x + k * (b.half - 6), y + plank * 0.5, 1.8, "#835132");
    }
    ctx.restore();
  }
  dot(ctx, 0, c.length, 39, "#35834166", 29);
  dot(ctx, 0, c.length - 1, 36, "#b6e867", 26);
  for (const x of [-45, 45]) {
    dot(ctx, x + 2, c.length + 3, 7, "#174c3344");
    dot(ctx, x, c.length, 6, "#c46d10");
    dot(ctx, x, c.length - 2, 6, "#ffd944");
    dot(ctx, x - 1, c.length - 4, 3, "#fff9c7");
  }
  ctx.restore();
  // The rails stop at the ponds. A ball rolling into the blue splashes.
  for (const p of c.water) {
    stream(ctx, shape(p.shape), p.left, p.top, p.right - p.left, p.bottom - p.top, rand);
  }
  ctx.restore();
}
