// The map is drawn once per hole. Use local coordinates for canopy shading
// and a seed per tree so a resize keeps exactly the same skyline.
type Brush = CanvasRenderingContext2D;
type Point = [number, number];
const foliage = {
  pine: ["#bcf579", "#6cce67", "#268a59", "#0a5648", "#103b3c"],
  maple: ["#ecfb7b", "#bde84d", "#76bc37", "#308038", "#144d36"],
  birch: ["#fff890", "#d6ef60", "#9acb3f", "#4b932d", "#1c5930"],
  gold: ["#fff78d", "#ffdb46", "#f39a1e", "#cc5918", "#7d3d1e"],
  red: ["#ffde66", "#ff963b", "#fa5a2d", "#c62e27", "#712334"],
};

function polygon(c: Brush, color: string | CanvasGradient, ...points: Point[]) {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

function shadow(c: Brush, x: number, y: number, w: number, h: number) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const shade = c.createRadialGradient(0, 0, 0.28, 0, 0, 1);
  shade.addColorStop(0, "rgba(7,44,32,.53)");
  shade.addColorStop(0.72, "rgba(7,44,32,.27)");
  shade.addColorStop(1, "rgba(7,44,32,0)");
  c.fillStyle = shade;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

export function tree(c: Brush, x: number, y: number, r: number, seed: number, kind: keyof typeof foliage) {
  if (!(r > 0)) return;
  let state = Math.imul(Math.floor(seed * 65537), 2654435761);
  const random = () => ((state = (Math.imul(1664525, state) + 1013904223) | 0) >>> 0) / 4294967296;
  const [glint, lit, middle, dark, deep] = foliage[kind];
  c.save();
  c.translate(x, y);
  c.scale(r / 100, r / 100);
  shadow(c, 46, 71, 116, 76);
  shadow(c, 9, 71, 75, 45);
  polygon(
    c,
    kind === "birch" ? "#e9cd98" : "#8e4e2b",
    [-8, 55],
    [7, 55],
    [9, 101],
    [14, 105],
    [0, 109],
    [-12, 104],
    [-8, 100],
  );
  polygon(c, "#472922", [1, 56], [7, 56], [9, 101], [14, 105], [0, 109]);
  if (kind === "pine") {
    // Tapered whorls of evergreen boughs. Each bough arches from
    // the central leader to a point on the projected outer ellipse.
    const lean = (random() - 0.5) * 20;
    const rise = 33 + random() * 6;
    for (let i = 0; i < 4; i++) {
      const w = [96, 79, 58, 35][i] * (0.91 + 0.13 * random());
      const cy = 36 - i * rise,
        cx = (lean * i) / 3;
      const n = 9 - i,
        phase = random() * 0.14 - 0.07;
      const crown: Point = [cx, cy - w * 0.85 - 19];
      const shade = c.createLinearGradient(cx - w * 0.57, cy - w * 0.68, cx + w * 0.43, cy + w * 0.51);
      shade.addColorStop(0, lit);
      shade.addColorStop(0.38, middle);
      shade.addColorStop(0.86, dark);
      shade.addColorStop(1, deep);
      const tip = (j: number, scale: number): Point => {
        const a = phase + (j * Math.PI) / n;
        return [cx + w * scale * Math.cos(a), cy + w * scale * 0.62 * Math.sin(a) - (1 - scale) * w * 0.8];
      };
      const tips = Array.from({ length: n + 1 }, (_, j) => tip(j, 0.86 + 0.18 * random()));
      c.beginPath();
      c.moveTo(...crown);
      c.lineTo(...tips[0]);
      for (let j = 0; j < n; j++) {
        c.quadraticCurveTo(...tip(j + 0.5, 0.76), ...tips[j + 1]);
      }
      c.closePath();
      c.fillStyle = shade;
      c.fill();
      for (let j = 0; j <= n; j++) {
        const [tx, ty] = tips[j];
        const left = tx < cx;
        polygon(c, "#00353945", crown, tip(j - 0.48, 0.85), [tx, ty]);
        c.beginPath();
        c.moveTo(...crown);
        c.quadraticCurveTo(cx * 0.6 + tx * 0.4 - 5, cy - w * 0.32, ...tip(j + 0.22, 0.58));
        c.lineTo(...tip(j + 0.36, 0.75));
        c.lineTo(...tip(j + 0.15, 0.72));
        c.lineTo(tx, ty);
        c.fillStyle = left ? "#dfff89a1" : "#c3f88950";
        c.fill();
      }
    }
  } else {
    // An uneven rim of leaf clusters surrounds the sunlit upper crown.
    const tuft = (cx: number, cy: number, size: number, brightness: number) => {
      const shade = c.createRadialGradient(
        cx - size * 0.36,
        cy - size * 0.59,
        0,
        cx - size * 0.21,
        cy - size * 0.25,
        size * 1.27,
      );
      shade.addColorStop(0, brightness > 0.5 ? lit : middle);
      shade.addColorStop(0.54, brightness > 0.8 ? lit : brightness > 0.29 ? middle : dark);
      shade.addColorStop(1, brightness > 0.71 ? dark : deep);
      const n = 8,
        start = random(),
        dt = (Math.PI * 2) / n;
      const lobe = (a: number, d: number): Point => [
        cx + size * d * Math.cos(a),
        cy + size * d * Math.sin(a),
      ];
      c.beginPath();
      c.moveTo(...lobe(start, 0.81));
      for (let k = 0; k < n; k++) {
        const a = start + k * dt;
        c.quadraticCurveTo(...lobe(a + dt * 0.5, 1.06 + random() * 0.27), ...lobe(a + dt, 0.81));
      }
      c.closePath();
      c.fillStyle = shade;
      c.fill();
      if (r > 18) {
        c.fillStyle = brightness > 0.5 ? "#465f292e" : "#1c2b3230";
        for (let k = 0; k < 4; k++) {
          const [lx, ly] = lobe(1.25 + Math.sin(k * 4.7), 0.55 + Math.sin(k * 5.8) * 0.21);
          const d = size * 0.14;
          polygon(c, c.fillStyle, [lx - d, ly], [lx, ly + d], [lx + d, ly - d * 0.45], [lx, ly + d * 0.27]);
        }
      }
      if (brightness > 0.4) {
        c.fillStyle = brightness > 0.75 ? glint : lit;
        for (let k = 0; k < 3; k++) {
          const [lx, ly] = lobe(3.55 + random() * 0.93, 0.48 + random() * 0.23);
          c.beginPath();
          const d = size * 0.185,
            h = d * (0.6 + random());
          c.moveTo(lx - d, ly + h * 0.5);
          c.quadraticCurveTo(lx - d * 0.4, ly - h, lx + d, ly - h * 0.65);
          c.quadraticCurveTo(lx + 0.25 * d, ly + 0.3 * h, lx - d, ly + h * 0.5);
          c.fill();
        }
      }
    };
    const start = random() * Math.PI;
    tuft(0, 2, 88, 0.3);
    for (let j = 0; j < 8; j++) {
      const a = start + (j * Math.PI) / 4;
      const dx = Math.cos(a),
        dy = Math.sin(a);
      tuft(dx * 59, dy * 63 - 4, 31 + random() * 14, 0.44 - 0.27 * dx - 0.24 * dy);
    }
    for (let j = 0; j < 4; j++) {
      const a = start + (j * Math.PI) / 2;
      const dx = Math.cos(a),
        dy = Math.sin(a);
      tuft(dx * 32 - 9, dy * 30 - 18, 38 + random() * 13, 0.72 - 0.16 * dx - 0.15 * dy);
    }
  }
  c.restore();
}

export function barn(c: Brush, x: number, y: number, w: number) {
  if (!(w > 0)) return;
  c.save();
  c.translate(x, y);
  c.scale(w / 100, w / 100);
  shadow(c, 9, 19, 53, 26);
  polygon(c, "#15372f66", [-41, 17], [-3, 39], [55, 20], [55, 3], [41, -6]);
  const white = "#fff5cd",
    slate = "#243451";
  const windowPane = (x: number, y: number, s: number) => {
    c.fillStyle = white;
    c.fillRect(x, y, s, s);
    c.fillStyle = slate;
    c.fillRect(x + 0.7, y + 0.7, s - 1.4, s - 1.4);
    c.fillStyle = white;
    c.fillRect(x + s * 0.5 - 0.24, y, 0.48, s);
    c.fillRect(x, y + s * 0.5 - 0.24, s, 0.48);
  };
  // Barn-red clapboards in the two wall planes.
  c.save();
  c.transform(1, -0.44, 0, 1, -5, 16);
  c.fillStyle = "#9b2924";
  c.fillRect(0, 0, 50, 20);
  c.fillStyle = "#c83f2e";
  for (let i = 2; i < 50; i += 2.5) c.fillRect(i, 1, 1.3, 18);
  c.fillStyle = "#5d212799";
  c.fillRect(0, 0, 50, 4);
  c.fillStyle = "#f3cc9c";
  for (const i of [0, 48]) c.fillRect(i, 0, 2, 20);
  c.fillRect(0, 18.6, 50, 1.4);
  for (const i of [6, 17, 28, 39]) windowPane(i, 6, 5.4);
  c.restore();
  c.save();
  c.transform(1, 0.45, 0, 1, -45, -2);
  polygon(c, "#f85336", [0, 20], [0, 0], [20, -17], [40, 0], [40, 20]);
  c.fillStyle = "#cf3426";
  for (let i = 2; i < 40; i += 2.5) c.fillRect(i, 0, 1, 20);
  c.fillStyle = white;
  c.fillRect(0, 0, 2, 20);
  c.fillRect(38, 0, 2, 20);
  c.fillRect(0, -0.5, 40, 1.5);
  c.fillRect(9, 2, 22, 18);
  c.fillStyle = "#af211b";
  c.fillRect(10.5, 3.5, 19, 16.5);
  c.strokeStyle = white;
  c.lineWidth = 1.2;
  c.beginPath();
  for (const i of [10.5, 20]) {
    c.moveTo(i, 3.5);
    c.lineTo(i + 9.5, 20);
    c.moveTo(i + 9.5, 3.5);
    c.lineTo(i, 20);
  }
  c.moveTo(20, 3.5);
  c.lineTo(20, 20);
  c.stroke();
  windowPane(16.5, -10.2, 7);
  c.restore();
  // Standing-seam slate roof, white rake boards, and a vented cupola.
  const roof = c.createLinearGradient(0, -22, 18, 3);
  roof.addColorStop(0, "#516680");
  roof.addColorStop(1, "#243951");
  polygon(c, slate, [-47, -1], [-25, -12], [25, -34], [49, -5], [-5, 19], [-25, -8]);
  polygon(c, roof, [-26, -11], [26, -34], [49, -6], [-5, 17]);
  for (let i = 0; i < 9; i++) {
    const u = i * 6;
    polygon(
      c,
      "#cadffc42",
      [-26 + u, -11 - u * 0.44],
      [-25 + u, -11 - u * 0.44],
      [-4 + u, 17 - u * 0.44],
      [-5 + u, 17 - u * 0.44],
    );
  }
  polygon(c, "#8fa8b9", [-26, -11], [26, -34], [27, -33], [-25, -10]);
  polygon(c, white, [-48, -1], [-25, -12], [-3, 17], [-5, 18], [-25, -9], [-48, 1]);
  polygon(c, "#11213e70", [-6, -19], [7, -25], [19, -18], [5, -13]);
  polygon(c, white, [-7, -30], [0, -27], [0, -17], [-7, -21]);
  polygon(c, "#dcb792", [0, -27], [7, -30], [7, -20], [0, -17]);
  for (let i = 0; i < 3; i++) {
    const v = -28 + i * 2;
    polygon(c, slate, [-5, v], [-1.5, v + 1.5], [-1.5, v + 2.5], [-5, v + 1]);
    polygon(c, slate, [1.5, v + 1.5], [5, v], [5, v + 1], [1.5, v + 2.5]);
  }
  polygon(c, slate, [-9, -30], [0, -38], [9, -30], [0, -26]);
  polygon(c, "#698497", [-9, -30], [0, -38], [0, -26]);
  c.fillStyle = "#ffd257";
  c.fillRect(-0.55, -42, 1.1, 5);
  c.beginPath();
  c.arc(0, -42, 1.5, 0, 2 * Math.PI);
  c.fill();
  c.restore();
}
