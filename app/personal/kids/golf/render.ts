import { clamp, type Course, type Point, radius } from "./course";
import { dot, landscape, type View, view } from "./landscape";
import type { Shot } from "./physics";
type Context = CanvasRenderingContext2D;
type Drag = { from: Point; to: Point };
const tau = Math.PI * 2;

function pin(ctx: Context, v: View, c: Course, t: number, fade: boolean) {
  const [x, y] = v.project(0, 0),
    r = clamp(v.s * 17, 10, 22);
  ctx.save();
  ctx.translate(x, y);
  dot(ctx, 0, 2, r + 2, "#ffffcf", r * 0.85 + 2);
  dot(ctx, 0, 0, r, "#502c22", r * 0.86);
  dot(ctx, 0, 1.5, r * 0.86, "#162022", r * 0.67);
  ctx.scale(r / 16, r / 16);
  ctx.globalAlpha = fade ? 0.28 : 1;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(38, 9);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#123c214d";
  ctx.stroke();
  ctx.fillStyle = "#79321a";
  ctx.fillRect(-2.6, -72, 5.2, 71);
  ctx.fillStyle = "#fffcdd";
  ctx.fillRect(-1.9, -72, 3.7, 71);
  ctx.fillStyle = "#eb382a";
  for (let i = 0; i < 3; i++) ctx.fillRect(-1.9, -65 + 23 * i, 3.7, 11);
  const phase = Math.sin(t * 0.004);
  ctx.beginPath();
  ctx.moveTo(1, -69);
  ctx.bezierCurveTo(20, -77, 26, -57 + phase * 6, 48, -67 + phase * 5);
  ctx.lineTo(45, -38 + phase * 5);
  ctx.bezierCurveTo(24, -30 + phase * 6, 18, -48, 1, -39);
  ctx.closePath();
  const flag = ctx.createLinearGradient(0, 0, 46, 0);
  flag.addColorStop(0, "#ff3443");
  flag.addColorStop(0.33, "#ff5942");
  flag.addColorStop(0.7, "#d70736");
  flag.addColorStop(1, "#fb413d");
  ctx.fillStyle = flag;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = "#9e1b24";
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "22px Lilita, sans-serif";
  ctx.fillText(String(c.info.number), 21, -52 + phase * 1.2);
  dot(ctx, 0, -72, 4, "#e49918");
  dot(ctx, -1, -73, 3, "#fff698");
  ctx.restore();
}

function ball(ctx: Context, x: number, y: number, r: number, spin: number) {
  dot(ctx, x + 2, y + r * 0.7, r * 1.04, "#15321269", r * 0.55);
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.47, r * 0.1, x, y, r);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.55, "#f1f9ff");
  g.addColorStop(0.88, "#c5dbef");
  g.addColorStop(1, "#7790b6");
  dot(ctx, x, y, r, g);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#536e8e";
  ctx.stroke();
  for (let i = -2; i <= 2; i++)
    for (let j = 0; j < 11; j++) {
      const angle = (j * tau) / 11 + spin + i * 0.28;
      if (Math.cos(angle) < 0) continue;
      const px = x + 0.33 * i * r,
        py = y + Math.sin(angle) * Math.sqrt(1 - i * i * 0.11) * r * 0.84;
      dot(ctx, px, py, r * 0.092, "#708dbf44", r * 0.082 * Math.cos(angle));
    }
  dot(ctx, x - r * 0.28, y - r * 0.39, r * 0.23, "#ffffffdb");
}

function guide(ctx: Context, v: View, shot: Shot, time: number, drag?: Drag) {
  const pts = shot.frames;
  const end = pts[pts.length - 1],
    [x, y] = v.project(end.x, end.y);
  const start = v.project(pts[0].x, pts[0].y);
  const color = shot.outcome === "water" ? "#ff6846" : shot.outcome === "cup" ? "#ffeb4b" : "white";
  const size = clamp(v.s * 3.5, 2.55, 4.6);
  let walked = (-(time % 680) / 680) * size * 4;
  ctx.save();
  ctx.shadowOffsetY = 1;
  ctx.shadowColor = "#14511490";
  ctx.shadowBlur = 2;
  for (let j = 1; j < pts.length; j++) {
    const a = pts[j],
      b = pts[j - 1];
    walked += Math.hypot(a.x - b.x, a.y - b.y) * v.s;
    if (walked > size * 4 || a.impact === "bank") {
      const [px, py] = v.project(a.x, a.y);
      dot(ctx, px, py, a.impact === "bank" ? size * 1.8 : size, a.impact === "bank" ? "#ffdd40" : color);
      walked = 0;
    }
  }
  ctx.beginPath();
  ctx.arc(x, y, clamp(v.s * 14, 8, 19), 0, tau);
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = color;
  ctx.stroke();
  if (shot.outcome === "water") {
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 4);
    ctx.lineTo(x + 4, y + 4);
    ctx.moveTo(x - 4, y + 4);
    ctx.lineTo(x + 4, y - 4);
    ctx.stroke();
  }
  if (drag) {
    ctx.beginPath();
    ctx.moveTo(...drag.from);
    ctx.lineTo(...drag.to);
    ctx.strokeStyle = "#092e3977";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#ffdc3e";
    ctx.stroke();
    dot(ctx, ...drag.to, 13, "#ffd52a66");
  }
  ctx.restore();
  // Putter head sits behind the ball, always perpendicular to the line.
  const [nx, ny] = v.project((pts[1] ?? end).x, (pts[1] ?? end).y);
  const r = clamp(radius * v.s, 7, 16);
  ctx.save();
  ctx.translate(...start);
  ctx.rotate(Math.atan2(ny - start[1], nx - start[0]) + Math.PI / 2);
  ctx.translate(
    0,
    r + 8 + (drag ? Math.min(28, Math.hypot(drag.to[0] - drag.from[0], drag.to[1] - drag.from[1]) * 0.2) : 0),
  );
  ctx.beginPath();
  ctx.roundRect(-17, 0, 34, 8, 3);
  ctx.fillStyle = "#243e50";
  ctx.fill();
  ctx.strokeStyle = "#193342";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#d0e9ef";
  ctx.fillRect(-15, 1, 30, 3);
  ctx.fillStyle = "#fa6331";
  ctx.fillRect(-2, 1, 4, 6);
  ctx.restore();
}

// Leave the painted course in place between strokes on the same canvas.
const backgrounds = new WeakMap<HTMLCanvasElement, string>();
export function renderer(base: HTMLCanvasElement, overlay: HTMLCanvasElement, c: Course) {
  const ctx = overlay.getContext("2d")!;
  let v: View;
  function resize() {
    const w = base.clientWidth,
      h = base.clientHeight;
    if (w === v?.w && h === v?.h) return;
    const dpr = Math.min(2.5, window.devicePixelRatio || 1, Math.sqrt(4000000 / Math.max(1, w * h)));
    v = view(c, w, h);
    const key = [c.info.number, w, h, dpr].join("-");
    if (backgrounds.get(base) === key) return;
    for (const canvas of [base, overlay]) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.getContext("2d")!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    landscape(base.getContext("2d")!, c, v);
    backgrounds.set(base, key);
  }
  resize();
  function draw(shot: Shot, t: number, frame: number, drag?: Drag) {
    ctx.clearRect(0, 0, v.w, v.h);
    const pts = shot.frames;
    const pos = pts[clamp(Math.floor(frame), 0, pts.length - 1)];
    const [x, y] = v.project(pos.x, pos.y);
    const sink = shot.outcome === "cup" && frame >= pts.length - 14;
    const vanish = shot.outcome === "water" && frame >= pts.length - 1;
    const r = clamp(radius * v.s, 7, 16);
    pin(ctx, v, c, t, Math.hypot(pos.x, pos.y) < 65);
    if (frame < 0) guide(ctx, v, shot, t, drag);
    else {
      for (let j = 1; j <= 12 && j <= frame; j++) {
        const p = pts[Math.floor(frame) - j];
        if (!p) continue;
        dot(ctx, ...v.project(p.x, p.y), r * (1 - j / 14), "#ffffff53");
      }
    }
    if (!vanish)
      ball(ctx, x, y, Math.max(0.01, r * (sink ? clamp((pts.length - frame) / 14, 0, 1) : 1)), frame * 0.24);
    for (let i = Math.max(0, Math.trunc(frame) - 63); i <= Math.min(Math.trunc(frame), pts.length - 1); i++) {
      const p = pts[i];
      if (!p.impact) continue;
      const splash = p.impact === "splash",
        won = p.impact === "cup",
        age = (frame - i) / (won ? 61 : 39);
      if (age > 1) continue;
      const [a, b] = v.project(p.x, p.y);
      ctx.save();
      ctx.globalAlpha = 1 - age;
      for (let j = 0; j < (won ? 34 : 12); j++) {
        const angle = j * 2.4,
          length = (0.52 + 0.46 * Math.sin(j * 3.2)) * (won ? 104 : 42) * age;
        const px = a + Math.cos(angle) * length,
          py = b + Math.sin(angle) * length - Math.sin(age * Math.PI) * (won ? 75 : 26);
        dot(
          ctx,
          px,
          py,
          won ? 4 : 2.8,
          splash
            ? j % 2
              ? "#fff"
              : "#62e6ff"
            : won
              ? ["#ff3860", "#fff", "#ffdf21", "#6cdfff"][j % 4]
              : j % 2
                ? "#ffdf7a"
                : "#fff",
        );
      }
      ctx.restore();
    }
  }
  return { resize, draw, view: () => v };
}
