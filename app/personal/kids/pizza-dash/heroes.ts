import * as THREE from "three";

type Point = [number, number, number];
const sides = [-1, 1];
const white = 0xfffdfa;
const blue = 0x1357ec;
const navy = 0x102968;
const red = 0xf52826;
const wine = 0x981331;
const skin = 0xffb179;
const hair = 0x5a2a1b;
const fur = 0x95441e;
const curl = 0xb65a28;
const cocoa = 0x743317;
const mix = THREE.MathUtils.lerp;

const kits = [
  [red, wine, blue, navy],
  [0x36edbd, 0x088c74, 0x009453, 0x003e3c],
  [0xffcc16, 0xe67500, 0x7126da, 0x301274],
  [0x00cdff, 0x0c66b6, 0x162c60, 0x040e2a],
];
type Patch = { start: number; end: number; swatch: number };
const panels = new WeakMap<THREE.BufferGeometry, Patch[]>();

// Bake each rigid part into one indexed, vertex-coloured mesh. The small details
// (tufts, stripes, seams, shoelaces) cost no extra draw calls during a run.
class Part {
  private positions: number[] = [];
  private normals: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];
  private patches: Patch[] = [];

  add(g: THREE.BufferGeometry, color: number) {
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    const base = this.positions.length / 3;
    const tint = new THREE.Color(color);
    const swatch = kits[0].indexOf(color);
    if (swatch >= 0) this.patches.push({ start: base, end: base + p.count, swatch });
    for (let i = 0; i < p.count; i++) {
      this.positions.push(p.getX(i), p.getY(i), p.getZ(i));
      this.normals.push(n.getX(i), n.getY(i), n.getZ(i));
      const light = 0.92 + n.getY(i) * 0.15;
      this.colors.push(tint.r * light, tint.g * light, tint.b * light);
    }
    const index = g.getIndex();
    for (let i = 0; i < (index?.count ?? p.count); i++) {
      this.indices.push(base + (index ? index.getX(i) : i));
    }
    g.dispose();
  }

  ball(color: number, x: number, y: number, z: number, w: number, h = w, d = w, pitch = 0, roll = 0) {
    const seg = w > 0.18 ? 22 : w > 0.07 ? 12 : 8;
    const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.67));
    this.add(g.scale(w, h, d).rotateX(pitch).rotateZ(roll).translate(x, y, z), color);
  }

  band(color: number, y: number, r: number, height: number, depth = r, upper = r) {
    const g = new THREE.CylinderGeometry(upper, r, height, r >= 0.18 ? 28 : 14);
    this.add(g.scale(1, 1, depth / r).translate(0, y, 0), color);
  }

  cord(color: number, radius: number, ...points: Point[]) {
    const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    this.add(new THREE.TubeGeometry(path, points.length * 2, radius, 5), color);
  }

  attach(parent: THREE.Object3D, paint: THREE.Material, x = 0, y = 0, z = 0) {
    const g = new THREE.BufferGeometry();
    g.setIndex(this.indices);
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.positions, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.normals, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.colors, 3));
    if (this.patches.length) panels.set(g, this.patches);
    const mesh = new THREE.Mesh(g, paint);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
}

function eyes(part: Part, x: number, y: number, z: number, size: number) {
  for (const s of sides) {
    part.ball(white, s * x, y, z, 0.063 * size, 0.078 * size, 0.033 * size);
    part.ball(0x522510, s * x, y, z - 0.018 * size, 0.048 * size, 0.063 * size, 0.025 * size);
    part.ball(0x1f1114, s * x, y + 0.006, z - 0.029 * size, 0.039 * size, 0.052 * size, 0.019 * size);
    part.ball(white, s * x + 0.013, y + 0.027 * size, z - 0.046 * size, 0.015 * size);
  }
}

function makeHead() {
  const p = new Part();
  p.ball(skin, 0, -0.036, -0.015, 0.332, 0.31, 0.338);
  p.ball(skin, 0, -0.145, -0.095, 0.273, 0.206, 0.229);
  p.ball(hair, 0, 0.055, 0.035, 0.356, 0.316, 0.345);
  for (const s of sides) {
    p.ball(skin, 0.322 * s, -0.079, -0.01, 0.075, 0.086, 0.058);
    p.ball(0xe66f4d, 0.34 * s, -0.08, -0.047, 0.04, 0.052, 0.025);
    p.ball(hair, 0.295 * s, 0.036, -0.117, 0.052, 0.133, 0.081, -0.3);
    p.ball(0xff926e, s * 0.184, -0.138, -0.27, 0.055, 0.026, 0.02);
    p.cord(hair, 0.014, [s * 0.066, 0.068, -0.323], [s * 0.128, 0.091, -0.305], [s * 0.19, 0.063, -0.261]);
  }
  eyes(p, 0.129, -0.045, -0.318, 1);
  p.ball(0xff955c, 0, -0.11, -0.344, 0.045, 0.036, 0.035);
  p.ball(0x68172c, 0, -0.186, -0.3, 0.11, 0.066, 0.03, 0.29);
  p.ball(white, 0, -0.16, -0.322, 0.088, 0.018, 0.017, 0.33);
  p.ball(0xff6873, 0, -0.215, -0.309, 0.055, 0.023, 0.012, 0.39);
  for (let i = -2; i <= 2; i++) {
    p.ball(hair, i * 0.097, 0.137, -0.295 + i * i * 0.019, 0.079, 0.111, 0.048, 0.25, -0.7);
  }
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.29;
    p.ball(
      i % 2 ? 0x72321c : hair,
      Math.sin(a) * 0.28,
      -0.058,
      Math.cos(a) * 0.29,
      0.073,
      0.126 + 0.014 * Math.cos(i * 3),
      0.074,
      -0.3,
      0.22,
    );
  }

  // A slightly upturned bill keeps the number visible from the chase camera.
  p.ball(wine, 0, 0.077, 0.324, 0.344, 0.037, 0.237, -0.15);
  p.ball(white, 0, 0.087, 0.325, 0.345, 0.03, 0.239, -0.15);
  p.ball(red, 0, 0.101, 0.32, 0.346, 0.032, 0.241, -0.15);
  p.band(wine, 0.085, 0.393, 0.037, 0.407);
  p.band(red, 0.126, 0.397, 0.06, 0.41);
  const crown = new THREE.SphereGeometry(1, 32, 13, 0, 2 * Math.PI, 0, Math.PI / 2);
  p.add(crown.scale(0.397, 0.285, 0.41).translate(0, 0.155, 0), red);
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * Math.PI) / 3;
    const seam: Point[] = [];
    for (let k = 0; k <= 5; k++) {
      const t = (k * Math.PI) / 10;
      seam.push([
        Math.sin(a) * Math.cos(t) * 0.396,
        0.155 + 0.284 * Math.sin(t),
        Math.cos(a) * Math.cos(t) * 0.409,
      ]);
    }
    p.cord(wine, 0.0065, ...seam);
  }
  p.ball(red, 0, 0.444, 0, 0.041, 0.022, 0.041);
  p.ball(hair, 0, 0.134, -0.394, 0.144, 0.1, 0.024);
  p.ball(red, 0, 0.124, -0.414, 0.155, 0.036, 0.019);
  // Embroidered B.
  p.cord(white, 0.023, [-0.059, 0.179, 0.405], [-0.049, 0.268, 0.379], [-0.04, 0.342, 0.307]);
  p.cord(
    white,
    0.022,
    [-0.048, 0.342, 0.304],
    [0.037, 0.342, 0.304],
    [0.068, 0.301, 0.346],
    [0.038, 0.27, 0.376],
    [-0.043, 0.27, 0.378],
  );
  p.cord(
    white,
    0.023,
    [0.024, 0.27, 0.376],
    [0.069, 0.233, 0.392],
    [0.033, 0.18, 0.407],
    [-0.067, 0.18, 0.407],
  );
  return p;
}

function makeJersey() {
  const p = new Part();
  p.band(blue, 0.25, 0.249, 0.411, 0.187, 0.242);
  p.ball(blue, 0, 0.448, 0, 0.255, 0.091, 0.18);
  p.band(white, 0.067, 0.253, 0.048, 0.19);
  p.band(navy, 0.032, 0.253, 0.026, 0.19);
  p.band(white, 0.463, 0.232, 0.03, 0.17);
  p.band(blue, 0.487, 0.206, 0.028, 0.15);
  p.band(white, 0.518, 0.165, 0.042, 0.131);
  p.band(skin, 0.564, 0.119, 0.08);
  const one = new THREE.Shape(
    [
      [-0.101, 0.062],
      [-0.026, 0.148],
      [0.046, 0.148],
      [0.046, -0.085],
      [0.1, -0.085],
      [0.1, -0.145],
      [-0.094, -0.145],
      [-0.094, -0.085],
      [-0.026, -0.085],
      [-0.026, 0.055],
      [-0.064, 0.019],
    ].map((v) => new THREE.Vector2(...v)),
  );
  for (const side of sides) {
    for (const scale of [1.13, 1]) {
      const g = new THREE.ShapeGeometry(one);
      const a = g.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i) * scale;
        a.setXYZ(i, x, 0.274 + a.getY(i) * scale, (scale > 1 ? 0.19 : 0.197) - 0.53 * x * x);
      }
      p.add(g.rotateY(side === 1 ? 0 : Math.PI), scale === 1 ? white : navy);
    }
  }
  return p;
}

function makeRunner(boy: THREE.Group, paint: THREE.Material) {
  const shorts = new Part();
  shorts.ball(0xe8a557, 0, 0.003, 0, 0.22, 0.105, 0.152);
  const hips = shorts.attach(boy, paint);
  const torso = makeJersey().attach(hips, paint);
  const head = makeHead().attach(torso, paint, 0, 0.853, -0.034);
  const limbs = sides.map((s) => {
    const sleeve = new Part();
    sleeve.ball(blue, 0, -0.051, 0, 0.109, 0.127, 0.116);
    sleeve.band(blue, -0.138, 0.101, 0.148, 0.107);
    sleeve.band(white, -0.157, 0.105, 0.04, 0.11);
    sleeve.band(navy, -0.208, 0.104, 0.018, 0.11);
    const arm = sleeve.attach(torso, paint, s * 0.25, 0.439);
    const cuff = new Part();
    cuff.ball(blue, 0, -0.037, 0, 0.093, 0.125, 0.096);
    cuff.band(white, -0.109, 0.091, 0.033, 0.094);
    cuff.band(blue, -0.144, 0.084, 0.047, 0.086);
    cuff.ball(skin, 0, -0.221, 0, 0.086, 0.103, 0.085);
    cuff.ball(skin, -0.043 * s, -0.205, -0.056, 0.044, 0.057, 0.047);
    const forearm = cuff.attach(arm, paint, 0, -0.218);
    const pants = new Part();
    pants.band(0xe8a557, -0.072, 0.122, 0.184, 0.148, 0.107);
    pants.band(0xffc97e, -0.159, 0.129, 0.051, 0.151);
    pants.ball(skin, 0, -0.193, 0, 0.087, 0.126, 0.091);
    const thigh = pants.attach(hips, paint, s * 0.112, 0);
    const sock = new Part();
    sock.ball(skin, 0, -0.034, 0, 0.084, 0.115, 0.084);
    sock.band(white, -0.17, 0.069, 0.18, 0.072, 0.088);
    sock.band(blue, -0.115, 0.086, 0.029, 0.089);
    sock.band(red, -0.146, 0.082, 0.015, 0.085);
    const shin = sock.attach(thigh, paint, 0, -0.264);
    const shoe = new Part();
    shoe.ball(navy, 0, -0.076, -0.064, 0.102, 0.037, 0.188);
    for (const z of [-0.15, -0.093, 0.005]) {
      shoe.ball(white, 0, -0.106, z, 0.067, 0.009, 0.012);
    }
    shoe.ball(white, 0, -0.05, -0.066, 0.108, 0.046, 0.193);
    shoe.ball(red, 0, -0.014, -0.045, 0.105, 0.081, 0.165);
    shoe.ball(red, 0, 0.022, 0.008, 0.102, 0.079, 0.099);
    shoe.ball(white, 0, -0.026, -0.19, 0.09, 0.051, 0.077);
    shoe.ball(white, 0, 0.024, 0.104, 0.041, 0.024, 0.01);
    for (const z of [-0.088, -0.129]) shoe.ball(white, 0, 0.079 + z * 0.23, z, 0.071, 0.013, 0.015);
    shoe.ball(0xffbf15, s * 0.098, 0.009, -0.032, 0.013, 0.022, 0.081, -0.32);
    const foot = shoe.attach(shin, paint, 0, -0.264);
    return { s, arm, forearm, thigh, shin, foot };
  });

  return { hips, torso, head, limbs };
}

function makePup(dog: THREE.Group, paint: THREE.Material) {
  const coat = new Part();
  coat.ball(fur, 0, 0, 0, 0.176, 0.172, 0.336);
  coat.ball(0xffe9c9, 0, -0.003, -0.213, 0.135, 0.156, 0.132);
  for (const s of sides) {
    for (let i = -2; i <= 2; i++) {
      coat.ball(i % 2 ? fur : curl, s * 0.105, 0.055, i * 0.094, 0.076, 0.093, 0.075);
    }
  }
  // Fold the checked cloth to a point over the shoulders.
  for (let row = 0; row < 4; row++) {
    for (let col = -3; col < 3; col++) {
      const patch = new THREE.PlaneGeometry(1, 1);
      const p = patch.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const v = row + 0.5 - p.getY(i);
        const x = (col + 0.5 + p.getX(i)) * 0.075 * (1 - v / 4);
        p.setXYZ(i, x, 0.203 - v * 0.005 - x * x * 2.4, -0.143 + v * 0.086);
      }
      patch.computeVertexNormals();
      coat.add(patch, row % 2 ? (col % 2 ? wine : 0x340e20) : col % 2 ? red : wine);
    }
  }
  const body = coat.attach(dog, paint);
  const paws = [-1, 1].flatMap((end) =>
    sides.map((s) => {
      const leg = new Part();
      leg.ball(fur, 0, -0.071, 0, 0.082, 0.147, 0.089);
      leg.ball(curl, 0, -0.187, 0, 0.069, 0.115, 0.066);
      leg.ball(fur, 0, -0.259, -0.025, 0.079, 0.075, 0.097);
      leg.ball(0x45202a, 0, -0.32, -0.018, 0.055, 0.017, 0.054);
      return { end, s, paw: leg.attach(body, paint, s * 0.091, -0.059, end * 0.208) };
    }),
  );
  const plume = new Part();
  for (let i = 0; i < 7; i++) {
    plume.ball(
      i % 2 ? curl : fur,
      0,
      i * 0.052,
      Math.sin(i * 0.5) * 0.103,
      0.042 + 0.027 * Math.sin(i * 0.55),
    );
  }
  const tail = plume.attach(body, paint, 0, 0.044, 0.27);

  const face = new Part();
  face.ball(fur, 0, 0, 0, 0.243, 0.227, 0.225);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    face.ball(i % 2 ? curl : fur, Math.sin(a) * 0.168, 0.132, Math.cos(a) * 0.154, 0.074, 0.083, 0.087);
  }
  face.ball(curl, -0.032, 0.185, -0.056, 0.108, 0.073, 0.121);
  eyes(face, 0.099, 0.021, -0.193, 0.79);
  face.ball(0x421020, 0, -0.088, -0.201, 0.088, 0.075, 0.053);
  face.ball(0xff627c, 0, -0.149, -0.244, 0.056, 0.075, 0.027, -0.375);
  for (const s of sides) {
    face.ball(0xd17a39, s * 0.046, -0.038, -0.217, 0.091, 0.07, 0.079);
  }
  face.ball(0x231521, 0, -0.017, -0.293, 0.063, 0.049, 0.045);
  face.ball(0xa49292, 0.017, 0.008, -0.327, 0.016, 0.009, 0.008);

  // Plaid scarf wraps around the neck, with a knot and two tails at the back.
  face.ball(wine, 0, -0.17, 0.025, 0.227, 0.067, 0.22);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    for (const s of sides) {
      face.ball(
        i % 2 ? (s < 0 ? 0x480f22 : wine) : s < 0 ? wine : red,
        Math.sin(a) * 0.211,
        -0.173 + s * 0.024,
        0.025 + Math.cos(a) * 0.209,
        0.048,
        0.03,
        0.048,
      );
    }
  }
  face.ball(red, 0, -0.153, 0.268, 0.069, 0.059, 0.059);
  for (const s of sides) {
    face.ball(red, s * 0.071, -0.166, 0.328, 0.062, 0.024, 0.084, 0.25, s * 0.3);
    face.ball(0x761126, s * 0.071, -0.154, 0.33, 0.063, 0.018, 0.022, 0.25, s * 0.3);
  }
  const muzzle = face.attach(body, paint, 0, 0.21, -0.279);
  const ears = sides.map((s) => {
    const ear = new Part();
    ear.ball(cocoa, s * 0.034, -0.1, 0.021, 0.078, 0.167, 0.129);
    for (let i = -1; i <= 1; i++) {
      ear.ball(fur, s * 0.067, -0.173, 0.025 + i * 0.07, 0.066, 0.094, 0.069);
    }
    return { s, flap: ear.attach(muzzle, paint, s * 0.196, 0.108, 0.016) };
  });
  return { body, tail, paws, muzzle, ears };
}

export function createHeroes() {
  const paint = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x201718, shininess: 21 });
  const boy = new THREE.Group();
  const dog = new THREE.Group();
  const { hips, torso, head, limbs } = makeRunner(boy, paint);
  const { body, tail, paws, muzzle, ears } = makePup(dog, paint);
  let last = 0;
  let stride = 0;
  let currentKit = 0;

  function setKit(index: number) {
    if (index === currentKit || !kits[index]) return;
    currentKit = index;
    const palette = kits[index].map((color) => new THREE.Color(color));
    boy.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const g = node.geometry;
      const patches = panels.get(g);
      if (!patches) return;
      const { color, normal } = g.attributes;
      for (const { start, end, swatch } of patches) {
        const c = palette[swatch];
        for (let i = start; i < end; i++) {
          const light = 0.92 + normal.getY(i) * 0.15;
          color.setXYZ(i, c.r * light, c.g * light, c.b * light);
        }
      }
      color.needsUpdate = true;
    });
  }

  function animate(
    time: number,
    speed: number,
    jump: number,
    slide: number,
    lean: number,
    stumble: number,
    boost: number,
  ) {
    // Advance phase rather than multiplying the absolute time by the changing speed.
    const dt = THREE.MathUtils.clamp(time - last, 0, 0.1);
    last = time;
    const run = Math.min(1, speed / 6);
    stride = (stride + dt * run * (9.5 + speed * 0.28)) % (Math.PI * 2);
    const step = Math.cos(stride);
    const air = Math.sqrt(jump);
    const ground = run * (1 - air) * (1 - slide);
    const bob = step * step * ground;
    const breath = Math.sin(time * 4) * (1 - run);
    const trip = Math.sin(time * 24) * stumble;
    const turn = lean * (1 - slide);

    hips.position.y = mix(
      0.637 + 0.115 * bob - 0.019 * ground + 0.01 * breath - 0.055 * stumble,
      0.239,
      slide,
    );
    hips.rotation.set(0, 0.145 * step * ground - 0.35 * turn, -0.22 * turn + 0.105 * trip);
    torso.rotation.set(
      mix(-0.205 * run - 0.11 * boost + 0.042 * bob - 0.32 * stumble, 1.12, slide),
      -0.31 * step * ground - 0.19 * air,
      -0.083 * step * ground - 0.11 * turn,
    );
    head.rotation.set(
      mix(0.115 * run + 0.04 * bob + 0.035 * breath, -0.65, slide),
      0.18 * step * ground - 0.19 * turn + 0.31 * Math.sin(time * 1.84) * (1 - run),
      0.066 * step * ground + 0.09 * turn + 0.052 * breath,
    );
    for (const { s, arm, forearm, thigh, shin, foot } of limbs) {
      const swing = s * step;
      const reach = s * Math.sin(stride);
      const hipAngle = mix((0.205 + 0.975 * swing) * run, s > 0 ? 1.58 : -0.55, air);
      const knee = mix(-(0.28 + 0.72 * (1 - reach)) * run, s > 0 ? -1.28 : -1.06, air);
      thigh.rotation.x = mix(hipAngle, 1.48 - 0.13 * s, slide);
      shin.rotation.x = mix(knee, -0.28 + 0.27 * s, slide);
      foot.rotation.x = mix(0.3 * run - 0.34 * swing * ground, 0.06, slide);
      arm.rotation.x =
        mix(mix(-0.34 - 0.96 * swing, -1.25, boost) * run, -0.49 * s, air) * (1 - slide) + 0.58 * trip * s;
      arm.rotation.z = s * (0.14 + 0.09 * run + 0.96 * air + 0.83 * stumble + 0.5 * slide) - turn * 0.29;
      forearm.rotation.x = mix(0.21 + 1.17 * ground - 0.93 * boost * ground, 0.64, air);
    }

    const gallop = Math.sin(stride);
    body.position.y = mix(0.391 + 0.107 * bob + 0.031 * gallop * ground + 0.009 * breath, 0.205, slide);
    body.rotation.set(-0.21 * gallop * ground, -0.29 * turn, -0.2 * turn);
    muzzle.rotation.set(0.124 * gallop * ground - 0.1 * slide, -0.31 * (1 - run), 0.145 * breath);
    tail.rotation.set(0.19 + 0.29 * bob + 0.57 * slide, 0, 0.81 * Math.sin(time * 12));
    for (const { end, s, paw } of paws) {
      paw.rotation.x =
        -end * ((0.85 * step + 0.18) * ground + 1.08 * air + 1.16 * slide) + s * 0.29 * gallop * ground;
    }
    for (const { s, flap } of ears) {
      flap.rotation.set(-0.19 - 0.39 * run, 0, s * (0.16 + 0.65 * bob + 0.96 * air + 0.2 * slide));
    }
  }

  animate(0, 0, 0, 0, 0, 0, 0);
  return { boy, dog, animate, setKit };
}
