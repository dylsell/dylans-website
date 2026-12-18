export type Direction = "left" | "right" | "up" | "down";
export type Pick = "coin" | "slice" | "shield";
export type Hazard = "crate" | "jump" | "slide";
export type Item = {
  at: number;
  lane: number;
  y: number;
  kind: Pick | Hazard;
  gone?: boolean;
};
export type Row = { at: number; action: Hazard; clear: number; blocked: number[] };
export type Event =
  { type: Pick | "pizza" | "smash" | "hit" | "block"; item: Item } | { type: "zone" | "land" | "over" };
export const zones = ["Tampa Bay", "Hockey Harbor", "Rocket Reef"];
export const zoneLength = 240;
export const laneWidth = 2.55;
export const boostTime = 4.6;
export const jumpTime = 1.06;
export const slideTime = 1.12;
export const kits = [
  { name: "Captain", cap: "#ff342c", shirt: "#1678fb", cost: 0 },
  { name: "Mint", cap: "#56fbca", shirt: "#00a670", cost: 40 },
  { name: "Comet", cap: "#ffc623", shirt: "#842ded", cost: 150 },
  { name: "Midnight", cap: "#24e6ff", shirt: "#162670", cost: 400 },
];
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const zoneAt = (distance: number) => Math.floor(Math.max(0, distance) / zoneLength) % 3;
export const speedAt = (at: number) => 9 + 10 * (1 - Math.exp(-at / 650));

// The first four bends teach one gesture each. Every later row leaves a
// reachable trail, even across a change of scenery or a speed increase.
const lesson: [Hazard, number][] = [
  ["crate", -1],
  ["crate", 0],
  ["jump", 0],
  ["slide", 0],
];
const lanes = [-1, 0, 1];

export class Run {
  time = 0;
  distance = 0;
  speed = 9;
  lane = 0;
  x = 0;
  lean = 0;
  jump = 0;
  slide = 0;
  hearts = 3;
  coins = 0;
  streak = 0;
  slices = 0;
  pizzas = 0;
  boost = 0;
  shield = false;
  grace = 0;
  flash = 0;
  rows: Row[] = [];
  items: Item[] = [];
  private next = 32;
  private count = 0;
  private trail = 0;
  private buffer = 0;
  private seed: number;

  constructor(seed = Math.floor(Math.random() * 0xffffffff)) {
    this.seed = seed;
    for (const at of [5, 7.5, 10, 13, 16, 19])
      this.items.push({ at, lane: 0, y: 0.83, kind: at === 13 ? "slice" : "coin" });
    this.fill();
  }

  private random() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  private fill() {
    while (this.next < this.distance + 105) {
      const at = this.next,
        n = this.count++;
      const difficulty = clamp((at - 120) / 850);
      let action: Hazard, clear: number;
      if (n < lesson.length) [action, clear] = lesson[n];
      else {
        const pick = this.random();
        action = pick < 0.47 ? "crate" : pick < 0.74 ? "jump" : "slide";
        // Never force a two-lane cut. Mixed gates leave a second way through.
        clear = this.trail;
        if (action === "crate" || (at >= zoneLength && this.random() < 0.45 * difficulty)) {
          clear = this.trail ? 0 : this.random() < 0.5 ? -1 : 1;
        }
      }
      const blocked =
        action === "crate"
          ? lanes.filter(
              (l) => l !== clear && (n < 4 || l === this.trail || this.random() < 0.35 + difficulty * 0.55),
            )
          : lanes;
      const row = { at, action, clear, blocked };
      this.rows.push(row);
      if (action === "crate") {
        blocked.forEach((lane) => this.items.push({ at, lane, y: 0, kind: "crate" }));
      } else {
        this.items.push({ at, lane: 0, y: 0, kind: action });
      }
      // The coin arc telegraphs the jump. A low string leads under the arch.
      for (let i = -2; i <= 2; i++) {
        const y = action === "jump" ? 2.1 - i * i * 0.3 : action === "slide" ? 0.4 : 0.83;
        const kind = i !== 0 ? "coin" : n % 10 === 8 ? "shield" : "slice";
        this.items.push({ at: at + i * 2.35, lane: clear, y, kind });
      }
      this.trail = clear;
      this.next += n < 3 ? 27 : speedAt(at) * (1.93 - difficulty * 0.7 + this.random() * 0.32);
    }
  }

  get height() {
    const phase = this.jump / jumpTime;
    return 1.98 * 4 * phase * (1 - phase);
  }

  get zone() {
    return zoneAt(this.distance);
  }

  get hint(): Direction | null {
    const row = this.rows[0];
    // Coach through the first pizza. The next two worlds are unassisted.
    if (!row || this.boost || this.grace > 0 || row.at < this.distance || row.at > zoneLength || this.pizzas)
      return null;
    const eta = (row.at - this.distance) / speedAt(this.distance);
    if (row.action === "crate") {
      if (eta > 1.55 || row.clear === this.lane) return null;
      return row.clear < this.lane ? "left" : "right";
    }
    if (eta > 0.76) return null;
    if (row.action === "jump") return this.jump >= 0.22 || this.buffer > 0 || this.jump > eta ? null : "up";
    return this.slide > eta ? null : "down";
  }

  move(direction: Direction) {
    if (!this.hearts) return;
    if (direction === "left" || direction === "right") {
      const next = clamp(this.lane + (direction === "left" ? -1 : 1), -1, 1);
      if (next === this.lane) return;
      this.lane = next;
      return "lane";
    }
    if (direction === "up") {
      if (this.jump > 0) {
        if (this.jump < 0.22) this.buffer = 0.24;
        return;
      }
      this.slide = 0;
      this.jump = jumpTime;
      return "jump";
    }
    this.jump = this.buffer = 0;
    this.slide = slideTime;
    return "slide";
  }

  step(dt: number): Event[] {
    const events: Event[] = [];
    // Fixed upper bound keeps the hit windows stable on slow phones.
    while (dt > 0 && this.hearts > 0) {
      const step = Math.min(1 / 60, dt);
      this.tick(step, events);
      dt -= step;
    }
    return events;
  }

  private tick(dt: number, events: Event[]) {
    const prior = this.zone;
    const hint = this.hint;
    // Give a young player extra time to react, then release on the swipe.
    if (hint) dt *= hint === "up" || hint === "down" ? 0.46 : 0.73;
    this.speed = speedAt(this.distance) * (1 + 0.42 * clamp(this.boost * 2)) * (1 - this.flash * 0.68);
    this.time += dt;
    this.distance += this.speed * dt;
    if (prior !== this.zone) events.push({ type: "zone" });
    const delta = clamp(this.lane - this.x, -5.9 * dt, 5.9 * dt);
    this.x += delta;
    this.lean += (Math.sign(delta) - this.lean) * (1 - Math.exp(-dt * 13));
    const airborne = this.jump > 0;
    this.jump = Math.max(0, this.jump - dt);
    this.buffer = Math.max(0, this.buffer - dt);
    if (airborne && !this.jump) {
      events.push({ type: "land" });
      if (this.buffer) this.move("up");
    }
    this.slide = Math.max(0, this.slide - dt);
    this.flash = Math.max(0, this.flash - dt * 2.35);
    this.grace = Math.max(0, this.grace - dt);
    this.boost = Math.max(0, this.boost - dt);
    for (const item of this.items) {
      if (item.gone) continue;
      const d = item.at - this.distance;
      const dx = Math.abs(this.x - item.lane);
      const kind = item.kind;
      if (kind === "coin" || kind === "slice" || kind === "shield") {
        const magnet = this.boost > 0 && kind !== "shield";
        if (d < -1) {
          if (kind === "coin") this.streak = 0;
          item.gone = true;
          continue;
        }
        if (
          d > (magnet ? 2.7 : 0.83) ||
          (!magnet && (dx > 0.57 || this.height > item.y + 0.9 || item.y > this.height + 1.8))
        )
          continue;
        item.gone = true;
        if (kind === "coin" || (kind === "slice" && this.boost)) {
          this.coins++;
          this.streak++;
          events.push({ type: "coin", item });
        } else if (kind === "slice") {
          this.slices++;
          events.push({ type: "slice", item });
          if (this.slices === 8) {
            this.slices = 0;
            this.pizzas++;
            this.boost = boostTime;
            this.grace = boostTime + 0.85;
            events.push({ type: "pizza", item });
          }
        } else {
          this.shield = true;
          events.push({ type: "shield", item });
        }
        continue;
      }
      if (d > 0.4 || d < -0.4) continue;
      if (kind === "crate" && dx > 0.51) continue;
      if (kind === "jump" && this.height > 0.42) continue;
      if (kind === "slide" && this.slide > 0) continue;
      item.gone = true;
      if (this.grace > 0) {
        events.push({ type: "smash", item });
      } else if (this.shield) {
        this.shield = false;
        this.grace = 1.4;
        events.push({ type: "block", item });
      } else {
        this.hearts--;
        this.grace = 2.25;
        this.flash = 1;
        this.streak = 0;
        events.push({ type: "hit", item });
        if (!this.hearts) {
          events.push({ type: "over" });
          break;
        }
      }
    }
    if (this.rows[0]?.at < this.distance - 0.5) this.rows.shift();
    if (this.items[0]?.at < this.distance - 6) {
      this.items = this.items.filter((o) => !o.gone && o.at > this.distance - 6);
    }
    this.fill();
  }
}
