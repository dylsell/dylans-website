import { clamp, distance, lerp, type Hole, type Lie, type Point } from "./terrain";

export type Wind = Point; // mph toward +x (right), +y (down the hole)
export type Setup = { club: number; aim: number; power: number; shape: number };
export type Sample = Point & { h: number; t: number };
export type Shot = {
  samples: Sample[];
  end: Point;
  landing: Point;
  holed: boolean;
  penalty: boolean;
  tree: boolean;
  carry: number;
  roll: number;
  apex: number;
};

// Stock launch conditions. Speed in yd/s, launch in degrees, backspin in rpm.
// Carry is the level, still-air reference. The putter's rating is total roll.
export const clubs = [
  { name: "Driver", label: "DR", carry: 265, speed: 78.38, launch: 12, spin: 2550 },
  { name: "3 wood", label: "3W", carry: 238, speed: 67.78, launch: 13, spin: 3150 },
  { name: "5 wood", label: "5W", carry: 222, speed: 63.77, launch: 14, spin: 3800 },
  { name: "4 hybrid", label: "4H", carry: 209, speed: 61.2, launch: 15, spin: 4300 },
  { name: "5 iron", label: "5I", carry: 193, speed: 58.15, launch: 16, spin: 5000 },
  { name: "6 iron", label: "6I", carry: 181, speed: 56.01, launch: 18, spin: 5700 },
  { name: "7 iron", label: "7I", carry: 168, speed: 53.53, launch: 20, spin: 6600 },
  { name: "8 iron", label: "8I", carry: 155, speed: 50.69, launch: 22, spin: 7200 },
  { name: "9 iron", label: "9I", carry: 142, speed: 47.78, launch: 24, spin: 7900 },
  { name: "Pitching wedge", label: "PW", carry: 129, speed: 44.72, launch: 26, spin: 8600 },
  { name: "Gap wedge", label: "GW", carry: 115, speed: 41.33, launch: 29, spin: 9200 },
  { name: "Sand wedge", label: "SW", carry: 101, speed: 37.97, launch: 32, spin: 9600 },
  { name: "Lob wedge", label: "LW", carry: 85, speed: 34.06, launch: 35, spin: 10000 },
  { name: "Putter", label: "PT", carry: 30, speed: 0, launch: 0, spin: 0 },
];

const putter = clubs.length - 1;
const gravity = 10.727;
const mph = 1760 / 3600;
const dt = 1 / 60;
const radians = Math.PI / 180;
export const ballRadius = 0.02333;
const braking: Record<Lie, number> = {
  green: 0.61,
  fringe: 1.02,
  fairway: 1.8,
  tee: 1.45,
  rough: 3.7,
  woods: 5,
  sand: 9,
  out: 0,
  water: 0,
};

export function available(lie: Lie): number[] {
  if (lie === "green") return [putter];
  if (lie === "water" || lie === "out") return [];
  const first = { tee: 0, fairway: 1, rough: 2, woods: 4, sand: 5, fringe: 8 }[lie];
  const last = lie === "fringe" || lie === "fairway" ? putter : putter - 1;
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

function efficiency(lie: Lie, index: number) {
  if (lie === "sand") return 0.53 + index * 0.022;
  if (lie === "woods") return 0.55;
  if (lie === "rough") return Math.max(0.85, 0.8 + index * 0.01);
  return 1;
}

export function clubRange(lie: Lie, index: number) {
  if (index === putter) return clubs[index].carry;
  const factor = lie === "woods" ? 0.46 : efficiency(lie, index);
  return Math.round(clubs[index].carry * factor);
}

function grade(hole: Hole, x: number, y: number) {
  return {
    x: hole.height(x + 0.5, y) - hole.height(x - 0.5, y),
    y: hole.height(x, y + 0.5) - hole.height(x, y - 0.5),
  };
}

// Normal restitution and tangential speed retained on contact. Spin checks a
// wedge quickly on a green, while a low-spin drive has a longer first skip.
function bounce(lie: Lie, rpm: number, skips: number) {
  if (lie === "sand") return { rebound: 0, grip: 0.06 };
  if (lie === "rough" || lie === "woods") return { rebound: 0.08, grip: 0.21 };
  const green = lie === "green" || lie === "fringe";
  if (skips) return { rebound: 0.14, grip: green ? 0.46 : 0.62 };
  const check = rpm / 8000;
  return {
    rebound: 0.22 - 0.12 * check,
    grip: clamp((green ? 0.44 : 0.61) - 0.42 * check, 0.12, 0.62),
  };
}

// The ball can pass over the cup at pace. Test the closest point on the
// segment so results don't depend on whether a sample lands inside the rim.
function drops(pin: Point, x: number, y: number, dx: number, dy: number, speed: number) {
  if (speed >= 1.77 || Math.abs(pin.y - y) > 0.12) return false;
  const u = pin.x - x,
    v = pin.y - y;
  const f = clamp((u * dx + v * dy) / Math.max(1e-9, dx * dx + dy * dy), 0, 1);
  return Math.hypot(u - f * dx, v - f * dy) < 0.075 * Math.sqrt(1 - (speed / 1.77) ** 2);
}

export function shoot(hole: Hole, start: Point, wind: Wind, setup: Setup, error: number): Shot {
  let { x, y } = start;
  const initial = hole.lie(x, y);
  const club = clubs[setup.club];
  const putting = setup.club === putter;
  const miss = clamp(error, -1, 1);
  const shape = putting ? 0 : clamp(setup.shape, -1, 1);
  const power = clamp(setup.power, 0, 1);
  const strength = power * efficiency(initial, setup.club) * (1 - 0.18 * miss ** 2);
  const angle = setup.aim + (putting ? 0.09 : 0.073) * miss - shape * power ** 2 * 0.051;
  const sin = Math.sin(angle),
    cos = Math.cos(angle);
  const loft = (club.launch + (initial === "sand" ? 4 : 0)) * radians;
  const speed = putting
    ? Math.sqrt(2 * braking.green * club.carry) * power * (1 - 0.09 * miss ** 2)
    : club.speed * strength ** 0.75;
  let vx = speed * sin * Math.cos(loft);
  let vy = speed * cos * Math.cos(loft);
  let vz = speed * Math.sin(loft);
  const origin = hole.height(x, y) + ballRadius;
  let ground = origin,
    h = origin,
    t = 0,
    apex = 0;
  let holed = false,
    penalty = false,
    tree = false;
  let rolling = putting,
    bounces = 0,
    roll = 0;
  let landing = { x, y };
  const samples: Sample[] = [{ x, y, h, t }];

  // Tilt the backspin axis toward a draw/fade. The spin vector crossed with
  // the wind-relative velocity supplies lift and curvature in one calculation.
  const tilt = shape * 0.23 + miss * 0.28;
  const ax = cos * Math.cos(tilt),
    ay = -sin * Math.cos(tilt),
    az = -Math.sin(tilt);
  const rpm = club.spin * strength * (initial === "rough" ? 0.88 : 1);

  while (speed > 0 && t < 24 && !penalty && !holed) {
    const oldX = x,
      oldY = y;
    if (rolling) {
      const lie = hole.lie(x, y);
      const slope = grade(hole, x, y);
      // Gravity along the turf also has to accelerate the ball's rotation.
      // On steep banks the grass catches the ball at low speeds.
      const gradient = Math.max(0.0001, Math.hypot(slope.x, slope.y));
      const pull = Math.min((5 / 7) * gravity, (braking[lie] * 0.62) / gradient);
      vx -= pull * slope.x * dt;
      vy -= pull * slope.y * dt;
      const v = Math.hypot(vx, vy);
      const loss = braking[lie] * dt;
      const f = Math.max(0, 1 - loss / Math.max(1e-9, v));
      const dx = (vx * dt * (1 + f)) / 2,
        dy = (vy * dt * (1 + f)) / 2;
      holed = drops(hole.pin, x, y, dx, dy, v);
      x = holed ? hole.pin.x : x + dx;
      y = holed ? hole.pin.y : y + dy;
      h = hole.height(x, y) + ballRadius;
      vx *= f;
      vy *= f;
      t += dt;
      roll += Math.hypot(x - oldX, y - oldY);
      const next = hole.lie(x, y);
      penalty = next === "water" || next === "out";
      samples.push({ x, y, h, t });
      if (v <= loss) break;
      continue;
    }

    const u = vx - wind.x * mph,
      v = vy - wind.y * mph;
    const air = Math.max(0.01, Math.hypot(u, v, vz));
    const spin = Math.min(0.5, (rpm * Math.exp(-t / 26) * ((2 * Math.PI * ballRadius) / 60)) / air);
    // Air density * ball area / (2 * mass), converted to inverse yards.
    const scale = 0.01725 * air;
    const drag = scale * (0.215 + 0.17 * spin + Math.max(0, 0.06 - 0.0015 * air));
    const lift = bounces ? 0 : scale * Math.min(0.327, 0.018 + 1.41 * spin);
    const dvx = (lift * (ay * vz - az * v) - drag * u) * dt;
    const dvy = (lift * (az * u - ax * vz) - drag * v) * dt;
    const dvz = (lift * (ax * v - ay * u) - drag * vz - gravity) * dt;
    const afterLanding = bounces > 0,
      clearance = h - ground;
    x += (vx + dvx / 2) * dt;
    y += (vy + dvy / 2) * dt;
    h += (vz + dvz / 2) * dt;
    vx += dvx;
    vy += dvy;
    vz += dvz;
    t += dt;
    ground = hole.height(x, y) + ballRadius;
    if (h <= ground) {
      // Interpolate first contact rather than burying the ball a step late.
      const f = clearance / Math.max(1e-9, clearance + ground - h);
      if (f > 0 && f < 1) {
        x = lerp(oldX, x, f);
        y = lerp(oldY, y, f);
        t -= (1 - f) * dt;
        ground = hole.height(x, y) + ballRadius;
      }
      h = ground;
      if (!bounces) landing = { x, y };
      const lie = hole.lie(x, y);
      penalty = lie === "water" || lie === "out";
      const slope = grade(hole, x, y);
      const normal = (vz - vx * slope.x - vy * slope.y) / (1 + slope.x ** 2 + slope.y ** 2);
      const { rebound, grip } = bounce(lie, rpm * Math.exp(-t / 26), bounces);
      vx = (vx + normal * slope.x) * grip + rebound * normal * slope.x;
      vy = (vy + normal * slope.y) * grip + rebound * normal * slope.y;
      vz = vx * slope.x + vy * slope.y - rebound * normal;
      bounces++;
      rolling = bounces >= 2 || -rebound * normal < 0.7;
    } else if (
      !tree &&
      h - ground < 16 &&
      hole.lie(x, y) === "woods" &&
      (initial !== "woods" || Math.hypot(x - start.x, y - start.y) > 40)
    ) {
      // Low flights lose energy in the canopy. Give a ball already in
      // the woods room for a recovery shot toward the fairway.
      tree = true;
      vx *= 0.16;
      vy *= 0.16;
      vz = -Math.abs(vz) * 0.2;
    }
    if (afterLanding) {
      roll += Math.hypot(x - oldX, y - oldY);
    }
    apex = Math.max(apex, h - origin);
    samples.push({ x, y, h, t });
  }
  return {
    samples,
    end: { x, y },
    landing,
    holed,
    penalty,
    tree,
    carry: distance(start, landing),
    roll,
    apex,
  };
}

// A stock yardage and a line into the landing area. Keep it approximate:
// leave the player to read the break, choose a landing spot and work the wind.
export function recommend(hole: Hole, start: Point, wind: Wind): Setup {
  const lie = hole.lie(start.x, start.y);
  const toPin = distance(start, hole.pin);
  const bearing = (p: Point) => Math.atan2(p.x - start.x, p.y - start.y);
  const rise = (p: Point) => hole.height(p.x, p.y) - hole.height(start.x, start.y);
  if (lie === "green" || (lie === "fringe" && toPin <= 14)) {
    const pace = toPin + 0.3 + 8 * rise(hole.pin) + (lie === "fringe" ? 0.6 : 0);
    return { club: putter, aim: bearing(hole.pin), power: Math.sqrt(clamp(pace / 30, 0, 1)), shape: 0 };
  }

  const bag = available(lie).filter((i) => i !== putter);
  const longest = bag[0] ?? 6;
  const range = clubRange(lie, longest);
  const tail = (a: number) => wind.x * Math.sin(a) + wind.y * Math.cos(a);
  const playsLike = (p: Point) => distance(start, p) * (1 - 0.006 * tail(bearing(p))) + rise(p);
  const run = (i: number) => Math.max(1.5, (clubs[i].carry - 140) * 0.115);
  function stock(target: Point, club: number, power = 1) {
    const aim = bearing(target);
    const cross = wind.x * Math.cos(aim) - wind.y * Math.sin(aim);
    return { club, aim: aim - cross * 0.0048 * power, power, shape: 0 };
  }

  if (playsLike(hole.pin) > range + run(longest)) {
    // Try full clubs down the dogleg. Leave a margin on both sides of the
    // landing area so a downhill bounce won't carry into a crossing hazard.
    let fallback: Setup | undefined;
    for (const i of bag.slice(0, 4)) {
      const reach = clubRange(lie, i) + run(i) * 1.55;
      let y = Math.min(start.y + reach, hole.length);
      for (let j = 0; j < 3; j++) {
        const p = { x: hole.center(y), y };
        y = clamp(y + reach - playsLike(p), start.y, hole.length);
      }
      const target = { x: hole.center(y), y };
      const shot = stock(target, i);
      const safe = [-run(i) * 2, 0, 12].every((delta) => {
        const surface = hole.lie(hole.center(y + delta), y + delta);
        return surface !== "water" && surface !== "out";
      });
      if (!safe) continue;
      if (hole.lie(target.x, target.y) === "fairway") return shot;
      fallback ??= shot;
    }
    return fallback ?? stock(hole.pin, longest);
  }

  // Favor the middle of the green on full approaches. Chips can take a
  // more direct line. Round to ordinary swing increments.
  const ring = hole.green.points;
  const middle = ring.reduce((p, q) => ({ x: p.x + q.x / ring.length, y: p.y + q.y / ring.length }), {
    x: 0,
    y: 0,
  });
  const weight = clamp((toPin - 25) / 70, 0, 1);
  const target = { x: lerp(hole.pin.x, middle.x, weight), y: lerp(hole.pin.y, middle.y, weight) };
  const need = playsLike(target);
  let club = longest;
  for (const i of bag) {
    if (clubRange(lie, i) + run(i) >= need) club = i;
  }
  const ratio = Math.max(0.005, (need - run(club)) / clubRange(lie, club));
  const steps = toPin > 60 ? 20 : 50;
  const power = Math.round(ratio ** (ratio < 0.8 ? 0.75 : 0.93) * steps) / steps;
  return stock(target, club, clamp(power, 0.04, 1));
}
