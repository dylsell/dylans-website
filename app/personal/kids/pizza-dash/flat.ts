import { kits, type Run } from "./run";

// Same lanes, pickups and collision timing when the browser can't create WebGL 2.
export function flatCourse(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const c = ctx;
  function sprite(name: string) {
    const image = new Image();
    image.src = "/arcade/" + name + ".webp";
    return image;
  }
  const skies = ["alphabet-stage", "creek", "nebula"].map(sprite);
  const dog = sprite("fetch"),
    pizza = sprite("pizza");
  function box(color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color;
    c.fillRect(x - w / 2, y, w, h);
  }
  function oval(color: string, x: number, y: number, w: number, h = w) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fill();
  }
  function draw(game: Run, kit: number) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const ratio = Math.min(2, devicePixelRatio);
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    c.setTransform(ratio, 0, 0, ratio, (w * ratio) / 2, 0);
    const sky = skies[game.zone];
    box(["#11b9ef", "#93d9ff", "#251253"][game.zone], 0, 0, w, h);
    if (sky.naturalWidth) c.drawImage(sky, -w / 2, 0, w, h * 0.54);
    const lane = Math.min(w * 0.29, h * 0.32);
    const scale = (d: number) => 10 / (10 + d);
    const y = (d: number) => h * (0.27 + 0.52 * scale(d));
    function strip(color: string, left: number, right: number, near: number, far: number) {
      c.fillStyle = color;
      c.beginPath();
      for (const [x, d] of [
        [left, near],
        [right, near],
        [right, far],
        [left, far],
      ])
        c.lineTo(x * lane * scale(d), y(d));
      c.fill();
    }
    strip("#ffe6a3", -1.62, 1.62, -3, 64);
    strip(["#d98943", "#599ecb", "#4849a1"][game.zone], -1.5, 1.5, -3, 64);
    for (let d = -4 - (game.distance % 2); d < 63; d += 2) {
      if (d < -3) continue;
      strip("#ffffff36", -1.5, 1.5, d, d + 0.11);
      for (const x of [-0.5, 0.5]) strip("white", x - 0.014, x + 0.014, d, d + 1);
    }
    const unit = Math.min(lane, h * 0.23);
    for (const item of game.items.slice().reverse()) {
      const d = item.at - game.distance;
      if (item.gone || d < -2 || d > 60) continue;
      const s = scale(d);
      c.save();
      c.translate(item.lane * lane * s, y(d) - item.y * unit * s * 0.46);
      c.scale(s * unit, s * unit);
      if (item.kind === "crate") {
        box("#86401c", 0, -0.92, 0.94, 0.92);
        box("#fe8523", 0, -0.87, 0.83, 0.82);
        c.translate(0, -0.46);
        c.rotate(Math.PI / 4);
        box("#ffec9f", 0, -0.055, 1, 0.11);
        box("#ffec9f", 0, -0.5, 0.11, 1);
      } else if (item.kind === "jump" || item.kind === "slide") {
        const slide = item.kind === "slide";
        const width = (3 * lane) / unit;
        if (slide) for (const x of [-1, 1]) box("#133c96", x * width * 0.49, -1.1, 0.08, 1.1);
        const top = slide ? -1.26 : -0.47;
        box("#fff", 0, top, width, 0.47);
        box(slide ? "#1477ff" : "#f32927", 0, top + 0.03, width, 0.41);
        c.fillStyle = "white";
        c.font = "bold .32px sans-serif";
        c.textAlign = "center";
        for (const x of [-1, 0, 1]) c.fillText(slide ? "↓" : "↑", (x * width) / 3, top + 0.33);
      } else if (item.kind === "shield") {
        oval("#fff", 0, 0, 0.33);
        oval("#10dfff", 0, 0, 0.28);
        oval("#fff", -0.1, -0.1, 0.07);
      } else if (item.kind === "slice" && !game.boost && pizza.naturalWidth) {
        c.drawImage(pizza, -0.36, -0.36, 0.72, 0.72);
      } else {
        oval("#ed8100", 0, 0, 0.19, 0.23);
        oval("#fff391", 0, -0.02, 0.17, 0.21);
        oval("#ffba02", 0, -0.02, 0.12, 0.16);
      }
      c.restore();
    }
    c.save();
    c.translate(lane * game.x, y(0));
    c.scale(unit, unit);
    oval("#23134a55", 0, 0, 0.46, 0.08);
    const stride = Math.sin(game.time * 17) * 0.07;
    c.translate(0, -game.height * 0.46);
    if (game.slide) c.scale(1, 0.52);
    if (game.grace || game.shield) oval("#a4faff88", 0, -0.51, 0.69);
    if (dog.naturalWidth) c.drawImage(dog, 0.18, -0.45 + stride, 0.5, 0.46);
    for (const side of [-1, 1]) {
      box("#132864", side * 0.1, -0.32, 0.14, 0.26 + side * stride);
      oval("#ff352f", side * 0.1, -0.08 + side * stride, 0.1, 0.08);
      oval("#ffcb94", side * 0.22, -0.43 - side * stride, 0.08);
    }
    box(kits[kit].shirt, 0, -0.68, 0.4, 0.43);
    box("#fff", 0, -0.58, 0.06, 0.24);
    oval("#69371d", 0, -0.76, 0.265, 0.23);
    oval(kits[kit].cap, 0, -0.92, 0.29, 0.19);
    box("#fff", 0, -0.91, 0.19, 0.045);
    c.restore();
  }
  return {
    draw,
    dispose() {
      c.clearRect(-canvas.width, 0, canvas.width * 2, canvas.height);
    },
  };
}
