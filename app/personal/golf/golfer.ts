import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { type PlayerId, players } from "./players";

type Kit = (typeof players)[PlayerId];

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const X = v(1),
  Y = v(0, 1),
  Z = v(0, 0, 1);
const rad = Math.PI / 180;
const mix = THREE.MathUtils.lerp;
const clamp = (n: number) => THREE.MathUtils.clamp(n, 0, 1);
const between = (a: THREE.Vector3, b: THREE.Vector3, f: number) => a.clone().lerp(b, f);
const tint = (color: number, amount: number) => new THREE.Color(color).multiplyScalar(amount);

const ivory = 0xfff8e8,
  pearl = 0xe1dcce,
  leather = 0x49342b;
const silver = 0xbac6cb,
  rubber = 0x1b2228;
type Point = THREE.Vector3;
type Ring = [height: number, depth: number, width: number, offset?: number, shade?: number];

/** A surface made of elliptical sections. The same buffers follow the joints through the swing. */
function surface(rows: number, n = 20) {
  const geometry = new THREE.BufferGeometry();
  const attr = () => new THREE.BufferAttribute(new Float32Array(rows * n * 3), 3);
  const position = attr(),
    color = attr(),
    index: number[] = [];
  const cos: number[] = [],
    sin: number[] = [];
  for (let i = 0; i < n; i++) {
    cos.push(Math.cos((2 * Math.PI * i) / n));
    sin.push(Math.sin((2 * Math.PI * i) / n));
    for (let j = 0; j < rows - 1; j++) {
      const a = j * n + i,
        b = j * n + ((i + 1) % n);
      index.push(a, a + n, b, b, a + n, b + n);
    }
  }
  geometry.setAttribute("position", position);
  geometry.setAttribute("color", color);
  geometry.setIndex(index);

  function ring(
    j: number,
    center: Point,
    front: Point,
    side: Point,
    depth: number,
    width: number,
    tone: THREE.Color,
    fold = 0,
    seam = false,
  ) {
    for (let i = 0; i < n; i++) {
      const wrinkle = fold * Math.sin((6 * i * Math.PI) / n + j * 1.27);
      const a = cos[i] * (depth + wrinkle),
        b = sin[i] * (width + wrinkle);
      const k = j * n + i;
      position.setXYZ(
        k,
        center.x + front.x * a + side.x * b,
        center.y + front.y * a + side.y * b,
        center.z + front.z * a + side.z * b,
      );
      const shade = seam && Math.abs(cos[i]) < 0.01 ? 0.72 : 1;
      color.setXYZ(k, tone.r * shade, tone.g * shade, tone.b * shade);
    }
  }
  function finish() {
    position.needsUpdate = color.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }
  return { geometry, ring, finish };
}

// Bake rigid parts (including stitching, laces and facial features) into one draw per joint.
class Part {
  private points: number[] = [];
  private normals: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];

  private add(g: THREE.BufferGeometry, tone: number) {
    const offset = this.points.length / 3;
    const { position, normal, color } = g.attributes;
    const c = new THREE.Color(tone);
    for (let i = 0; i < position.count; i++) {
      this.points.push(position.getX(i), position.getY(i), position.getZ(i));
      this.normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      if (color) this.colors.push(color.getX(i), color.getY(i), color.getZ(i));
      else this.colors.push(c.r, c.g, c.b);
    }
    const indices = g.getIndex();
    for (let i = 0; i < (indices?.count ?? position.count); i++)
      this.indices.push(offset + (indices ? indices.getX(i) : i));
    g.dispose();
  }

  oval(c: number, center: Point, x: number, y: number, z: number, tilt = 0, segments = 12) {
    const g = new THREE.SphereGeometry(1, segments, Math.max(6, segments / 2));
    g.scale(x, y, z).rotateZ(tilt).translate(center.x, center.y, center.z);
    this.add(g, c);
  }

  box(c: number, center: Point, x: number, y: number, z: number, tilt = 0, yaw = 0) {
    const g = new THREE.BoxGeometry(x, y, z);
    g.rotateZ(tilt).rotateY(yaw).translate(center.x, center.y, center.z);
    this.add(g, c);
  }

  rounded(c: number, center: Point, x: number, y: number, z: number, radius: number) {
    const g = new RoundedBoxGeometry(x, y, z, 2, radius);
    this.add(g.translate(center.x, center.y, center.z), c);
  }

  line(c: number, a: Point, b: Point, r: number, end = r, sides = 8) {
    const center = between(a, b, 0.5);
    const g = new THREE.CylinderGeometry(end, r, a.distanceTo(b), sides);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, b.clone().sub(a).normalize()));
    this.add(g.translate(center.x, center.y, center.z), c);
  }

  triangle(c: number, a: Point, b: Point, d: Point) {
    const face = new THREE.BufferGeometry().setFromPoints([a, b, d]);
    face.computeVertexNormals();
    this.add(face, c);
  }

  form(c: number, rings: Ring[], n = 20) {
    const s = surface(rings.length, n);
    rings.forEach(([y, depth, width, x = 0, shade = 1], j) =>
      s.ring(j, v(x, y), X, Z, depth, width, tint(c, shade)),
    );
    s.finish();
    this.add(s.geometry, c);
  }

  build(parent: THREE.Object3D, material: THREE.Material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.points, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.normals, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.colors, 3));
    g.setIndex(this.indices);
    const mesh = new THREE.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
}

function portrait(id: PlayerId, kit: Kit) {
  const { skin, hair, cap } = kit;
  const tan = tint(skin, 0.72).getHex();
  const trim = tint(cap, 0.68).getHex();
  const mark = id === "jack" ? kit.accent : ivory;
  const p = new Part();
  p.form(skin, [
    [-0.137, 0.004, 0.005, 0.071, 0.47],
    [-0.129, 0.036, 0.039, 0.056, 0.62],
    [-0.108, 0.063, id === "jack" ? 0.066 : 0.061, 0.033, 0.9],
    [-0.084, 0.081, 0.069, 0.017],
    [-0.049, 0.095, 0.082, 0.005],
    [-0.023, 0.096, 0.087],
    [-0.002, 0.094, 0.085, -0.002, 0.76],
    [0.013, 0.101, 0.089, -0.003, 0.82],
    [0.062, 0.1, 0.09, -0.008, 0.63],
    [0.112, 0.064, 0.054, -0.008],
  ]);
  p.oval(hair, v(-0.053, 0.002), 0.071, 0.104, 0.089, 0.2, 18);
  p.oval(tan, v(0.103, -0.031), 0.014, 0.011, 0.018);
  p.oval(skin, v(0.099, -0.017), 0.014, 0.026, 0.012, 0.33);
  if (id !== "jack") {
    // Follow the line of the jaw. Dylan wears a faint shadow, Romie a trimmed beard.
    const beard = id === "romie";
    const tone = beard ? hair : new THREE.Color(skin).lerp(new THREE.Color(hair), 0.23).getHex();
    p.form(tone, [
      [beard ? -0.155 : -0.14, 0.014, 0.013, 0.059, 0.56],
      [-0.13, 0.049, 0.048, 0.052, 0.74],
      [-0.109, 0.068, 0.066, 0.033],
      [-0.087, 0.083, 0.073, 0.017],
      [-0.067, 0.079, 0.079, 0.009],
      [-0.045, 0.063, 0.084, 0.001],
      [-0.026, 0.043, 0.085, -0.002],
    ]);
    for (const side of [-1, 1]) {
      p.oval(tone, v(0.095, -0.059, side * 0.015), 0.008, beard ? 0.008 : 0.004, 0.02, -0.09);
      if (beard) p.oval(tone, v(0.088, -0.075, side * 0.033), 0.012, 0.021, 0.011, 0.17);
    }
  }
  const lips = id === "romie" ? 0x672c28 : 0x994f44;
  const smile = id === "dylan" ? 0.013 : 0.009;
  p.oval(lips, v(0.098, -0.077), 0.004, 0.005, 0.024);
  p.oval(id === "dylan" ? ivory : 0x602d24, v(0.1, -0.073), 0.003, smile * 0.34, 0.023);
  for (const side of [-1, 1]) {
    p.oval(hair, v(0.002, 0.018, side * 0.08), 0.032, 0.051, 0.012, -0.25);
    p.oval(skin, v(-0.011, -0.022, side * 0.086), 0.019, 0.033, 0.014, 0.13);
    p.oval(tan, v(-0.012, -0.02, side * 0.097), 0.011, 0.018, 0.004, 0.1);
    p.line(lips, v(0.1, -0.074, side * 0.021), v(0.09, -0.073 + smile * 0.5, side * 0.037), 0.004, 0.002);
    p.oval(tint(skin, 1.4).getHex(), v(0.085, -0.009, side * 0.035), 0.006, 0.006, 0.013);
    p.oval(id === "jack" ? 0x385663 : hair, v(0.09, -0.009, side * 0.035), 0.004, 0.006, 0.006);
    p.oval(0x201c1e, v(0.092, -0.009, side * 0.035), 0.003, 0.004, 0.003);
    p.line(hair, v(0.091, -0.005, side * 0.022), v(0.078, -0.005, side * 0.051), 0.0015);
    p.line(hair, v(0.096, 0.006, side * 0.019), v(0.091, 0.009, side * 0.036), 0.0035, 0.004);
    p.line(hair, v(0.091, 0.009, side * 0.036), v(0.079, 0.004, side * 0.055), 0.004, 0.002);
    p.oval(pearl, v(0.095, -0.008, side * 0.035 - 0.002), 0.0009, 0.00125, 0.00125);
  }
  // Baseball cap with a curved, dark-lined peak, crown seams and an embroidered monogram.
  p.form(
    cap,
    [
      [0.023, 0.115, 0.097, -0.008, 0.55],
      [0.026, 0.119, 0.101, -0.008, 0.79],
      [0.043, 0.12, 0.102, -0.008],
      [0.076, 0.117, 0.098, -0.008],
      [0.107, 0.1, 0.084, -0.009],
      [0.133, 0.062, 0.054, -0.012],
      [0.144, 0.002, 0.002, -0.015],
    ],
    28,
  );
  p.oval(0x182125, v(0.121, 0.019), 0.081, 0.006, 0.1, -0.115, 24);
  p.oval(cap, v(0.121, 0.0235), 0.082, 0.006, 0.101, -0.115, 24);
  p.oval(trim, v(-0.014, 0.144), 0.012, 0.006, 0.012);
  for (const side of [-1, 1]) {
    p.line(trim, v(-0.01, 0.026, side * 0.102), v(-0.011, 0.083, side * 0.098), 0.0015);
    p.line(trim, v(-0.011, 0.083, side * 0.098), v(-0.012, 0.129, side * 0.062), 0.0015);
    p.oval(trim, v(-0.048, 0.094, side * 0.087), 0.0035, 0.0035, 0.002);
  }
  const monogram = {
    dylan: [
      [-3, -4],
      [-3, 4],
      [0, 4],
      [3, 2],
      [3, -2],
      [0, -4],
      [-3, -4],
    ],
    jack: [
      [-2, 4],
      [3, 4],
      [2, 4],
      [2, -3],
      [0, -4],
      [-2, -4],
      [-3, -2],
    ],
    romie: [
      [-3, -4],
      [-3, 4],
      [1, 4],
      [3, 2],
      [2, 0],
      [-3, 0],
      [0, 0],
      [3, -4],
    ],
  }[id];
  const stitch = ([x, y]: number[]) => v(0.111 - y * 0.001, 0.071 + y * 0.005, -x * 0.005);
  for (let j = 1; j < monogram.length; j++)
    p.line(mark, stitch(monogram[j - 1]), stitch(monogram[j]), 0.0039);
  return p;
}

function shoe({ accent }: Kit) {
  const p = new Part();
  p.form(
    ivory,
    [
      [0.012, 0.157, 0.057, 0.073, 0.5],
      [0.022, 0.17, 0.065, 0.074, 0.76],
      [0.034, 0.171, 0.066, 0.074],
      [0.04, 0.169, 0.066, 0.074, 0.8],
      [0.061, 0.164, 0.065, 0.074],
      [0.08, 0.143, 0.063, 0.055],
      [0.09, 0.111, 0.062, 0.026],
      [0.111, 0.091, 0.059, 0.009],
      [0.132, 0.077, 0.053, 0.003, 0.75],
      [0.135, 0.002, 0.002],
    ],
    24,
  );
  p.oval(leather, v(0.072, 0.013), 0.166, 0.009, 0.064, 0, 24);
  p.oval(accent, v(-0.073, 0.081), 0.019, 0.04, 0.045, -0.19);
  for (const side of [-1, 1]) {
    p.line(accent, v(0.015, 0.052, side * 0.06), v(0.071, 0.086, side * 0.058), 0.008, 0.004);
    for (let j = 0; j < 4; j++)
      p.line(
        pearl,
        v(0.065 + j * 0.018, 0.12 - j * 0.009, side * 0.028),
        v(0.077 + j * 0.018, 0.117 - j * 0.009, -side * 0.028),
        0.003,
      );
  }
  return p;
}

function belt({ pants }: Kit) {
  const seam = tint(pants, 0.62).getHex();
  const p = new Part();
  p.form(
    pants,
    [
      [-0.106, 0.039, 0.068],
      [-0.081, 0.115, 0.153, -0.006],
      [-0.036, 0.139, 0.188, -0.008],
      [0.018, 0.143, 0.192, -0.008],
      [0.069, 0.134, 0.179],
      [0.111, 0.126, 0.17],
    ],
    28,
  );
  p.form(
    leather,
    [
      [0.068, 0.137, 0.183],
      [0.074, 0.138, 0.183, 0, 1.35],
      [0.102, 0.134, 0.179],
      [0.108, 0.134, 0.18, 0, 1.3],
    ],
    28,
  );
  p.box(0xcdad7c, v(0.138, 0.088), 0.009, 0.038, 0.059);
  p.box(leather, v(0.143, 0.088), 0.002, 0.027, 0.048);
  for (const s of [-1, 1]) {
    for (const a of [0.6, 1.74, 2.66]) {
      p.box(pants, v(0.137 * Math.cos(a), 0.087, s * 0.183 * Math.sin(a)), 0.009, 0.053, 0.017, 0, -s * a);
    }
    p.line(seam, v(-0.149, 0.01, s * 0.029), v(-0.126, 0.006, s * 0.104), 0.004);
    p.line(seam, v(-0.126, 0.006, s * 0.104), v(-0.092, 0.003, s * 0.15), 0.004);
    p.line(seam, v(0.073, 0.067, s * 0.152), v(-0.006, -0.022, s * 0.191), 0.004);
  }
  return p;
}

function collar({ polo, accent }: Kit) {
  const p = new Part();
  const shade = tint(polo, 0.72).getHex();
  p.form(polo, [
    [-0.011, 0.123, 0.115],
    [0.049, 0.111, 0.108, 0, 0.95],
    [0.079, 0.091, 0.099],
    [0.079, 0.081, 0.081, 0, 0.67],
  ]);
  p.form(accent, [
    [0.059, 0.106, 0.106],
    [0.064, 0.104, 0.105],
  ]);
  for (const s of [-1, 1]) {
    const collarTip = v(0.15, -0.032, 0.049 * s);
    const edge = v(0.112, 0.063, 0.015 * s);
    const back = v(0.081, 0.053, 0.099 * s);
    p.triangle(shade, collarTip, s > 0 ? edge : back, s > 0 ? back : edge);
    p.line(polo, edge, collarTip, 0.005, 0.003);
  }
  p.line(shade, v(0.145, -0.015), v(0.157, -0.126), 0.007);
  for (const y of [-0.045, -0.088, -0.118]) p.oval(ivory, v(0.15 - y * 0.111, y), 0.005, 0.005, 0.005);
  // Embroidered flag on the chest.
  p.line(accent, v(0.147, -0.131, -0.092), v(0.146, -0.092, -0.092), 0.0026);
  p.line(accent, v(0.146, -0.097, -0.092), v(0.137, -0.098, -0.113), 0.007, 0.003);
  return p;
}

function gripAndGlove({ accent }: Kit) {
  const p = new Part();
  p.line(rubber, v(0, -0.16), v(0, 0.171), 0.012, 0.017);
  p.line(pearl, v(0, 0.158), v(0, 0.163), 0.0175);
  fingers(p, ivory, 1);
  p.box(accent, v(-0.023, 0.073, -0.048), 0.021, 0.029, 0.006);
  return p;
}

function fingers(p: Part, c: number, s: number) {
  p.oval(c, v(-0.012, 0.049 * s, -0.013 * s), 0.043, 0.062, 0.038, -0.12);
  for (let j = 0; j < 4; j++) {
    p.oval(c, v(0.012, 0.05 * s + (j - 1.5) * 0.023, 0.003 * s), 0.023, 0.013, 0.036, 0.11);
  }
  p.oval(c, v(0.003, 0.045 * s - 0.03, -0.034 * s), 0.019, 0.043, 0.016, -0.35);
}

// Each clubhouse grip is modeled around the object it holds. The wrist is
// the local origin and the front of the lineup faces +X.
function phone(skin: number) {
  const p = new Part();
  p.oval(skin, v(0.025, 0.025), 0.036, 0.065, 0.05, -0.28);
  const frame = 0xa2bbd2;
  p.rounded(frame, v(0.059, 0.073), 0.021, 0.215, 0.112, 0.01);
  p.rounded(0x080e18, v(0.065, 0.073), 0.019, 0.212, 0.109, 0.009);
  p.rounded(0x208ddd, v(0.07, 0.073), 0.012, 0.192, 0.093, 0.005);
  // Lit display, camera cutout, dock and app icons.
  p.rounded(0x091825, v(0.077, 0.159), 0.003, 0.009, 0.033, 0.0015);
  p.box(0xe2f6ff, v(0.077, -0.016), 0.003, 0.004, 0.033);
  const apps = [0xf8fbff, 0x063366, 0xffaa27, 0x26e396, 0xec507a, 0xe4ffff];
  apps.forEach((c, i) => {
    p.rounded(
      c,
      v(0.077, 0.055 - Math.floor(i / 3) * 0.032, ((i % 3) - 1) * 0.028),
      0.007,
      0.021,
      0.021,
      0.003,
    );
  });
  p.box(0xb5f6ff, v(0.077, 0.113), 0.002, 0.005, 0.056);
  p.box(0xeafaff, v(0.077, 0.102), 0.002, 0.005, 0.034);
  for (let i = 0; i < 4; i++) {
    const y = 0.076 - i * 0.023;
    p.line(skin, v(0.029, y - 0.008, 0.035), v(0.064, y, 0.054), 0.012, 0.01);
    p.oval(skin, v(0.068, y, 0.05), 0.014, 0.011, 0.009);
  }
  p.line(skin, v(0.022, 0, -0.024), v(0.066, 0.048, -0.053), 0.022, 0.014);
  p.oval(skin, v(0.07, 0.05, -0.049), 0.015, 0.024, 0.013, -0.35);
  return p;
}

function beer(skin: number) {
  const p = new Part();
  const glass = 0xe4f8fa,
    amber = 0xf59b0a,
    foam = 0xfff7dc;
  const center = (y: number) => v(0.068, y, 0.105);
  // A thick glass base, a golden pint and an uneven head of foam.
  p.line(glass, center(-0.091), center(-0.072), 0.066, 0.07, 24);
  p.line(0xb5600d, center(-0.074), center(-0.049), 0.067, 0.069, 24);
  p.line(amber, center(-0.049), center(0.082), 0.069, 0.075, 24);
  p.line(foam, center(0.081), center(0.118), 0.075, 0.076, 24);
  p.line(glass, center(0.105), center(0.111), 0.079, 0.079, 24);
  p.oval(foam, center(0.118), 0.078, 0.023, 0.078, 0, 20);
  for (let i = 0; i < 9; i++) {
    const a = (i * 2 * Math.PI) / 9;
    p.oval(
      foam,
      v(0.068 + 0.058 * Math.cos(a), 0.115, 0.105 + 0.058 * Math.sin(a)),
      0.025,
      0.019 + 0.008 * Math.cos(3 * a),
      0.026,
    );
  }
  for (const side of [-1, 1]) {
    p.line(
      glass,
      v(0.106, -0.075, 0.105 + side * 0.055),
      v(0.112, 0.101, 0.105 + side * 0.061),
      0.003,
      0.004,
    );
    p.line(glass, v(0.065, 0.016 + side * 0.057, 0.038), v(0.065, 0.016 + side * 0.057, -0.012), 0.011);
  }
  p.line(glass, v(0.065, -0.042, -0.012), v(0.065, 0.073, -0.012), 0.011);
  p.oval(skin, v(0.024, 0.012, -0.008), 0.049, 0.058, 0.04, -0.2);
  for (let i = 0; i < 4; i++) {
    p.oval(skin, v(0.073, 0.041 - i * 0.022, -0.004), 0.025, 0.012, 0.033, 0.04);
  }
  p.oval(skin, v(0.062, 0.063, -0.018), 0.044, 0.018, 0.017, 0.18);
  return p;
}

function clubHead(kind: "driver" | "iron" | "putter") {
  const p = new Part();
  if (kind === "driver") {
    p.oval(0x19242f, v(0.05, 0.001, 0.018), 0.08, 0.04, 0.072, 0.04, 24);
    p.oval(0x475058, v(0.049, 0, -0.047), 0.072, 0.032, 0.01, 0, 20);
    p.oval(0x263842, v(0.052, 0.006, 0.02), 0.077, 0.037, 0.066, 0.04, 24);
    p.line(ivory, v(0.052, 0.043, 0), v(0.052, 0.043, 0.02), 0.002);
    p.line(0xc39950, v(0.02, 0, 0.084), v(0.08, 0, 0.084), 0.0035);
  } else if (kind === "iron") {
    p.box(silver, v(0.046, -0.003), 0.111, 0.052, 0.024, 0.045);
    p.oval(0x68808b, v(0.052, -0.002, 0.012), 0.042, 0.021, 0.006);
    p.line(silver, v(0, -0.023, 0.012), v(0.101, -0.023, 0.012), 0.008);
  } else {
    p.box(silver, v(0.04, -0.004), 0.13, 0.032, 0.037);
    p.box(rubber, v(0.04, -0.009, 0.02), 0.115, 0.024, 0.038);
    p.box(ivory, v(0.04, 0.013), 0.003, 0.001, 0.036);
  }
  p.line(silver, v(), v(-0.028, 0.049), 0.011, 0.008);
  return p;
}

// Club length is from the sole's shaft junction to the center of the two hands.
// The grip extends above that center. Angles are measured from the ground.
function fitClub(name: string, putt: boolean) {
  if (putt) return { length: 0.855, lie: 70, offset: v(-0.04, 0.022, 0.04183), type: "putter" };
  if (/driver|wood/i.test(name)) {
    const driver = /driver/i.test(name);
    return {
      length: driver ? 1.07 : 1.015,
      lie: driver ? 55 : 57,
      offset: v(-0.05, 0.042, 0.07842),
      type: "driver",
    };
  }
  const number = parseInt(name, 10) || 11;
  return {
    length: 0.987 - 0.011 * (number - 3),
    lie: 58 + number * 0.62,
    offset: v(-0.05, 0.032, 0.03533),
    type: "iron",
  };
}

// Time, grip displacement from address, club arc, hip and chest turns, spine
// inclination, side bend, weight transfer toward target, and right heel lift.
// A smooth cubic path lets the wrists retain their angle well into the downswing.
const fullSwing = [
  [0, 0, 0, 0, 0, 0, 0, 27, 3, 0, 0],
  [0.1, -0.03, 0.026, 0.22, 23, 7, 18, 27, 2, -0.01, 0],
  [0.2, -0.073, 0.17, 0.48, 78, 24, 48, 27, 1, -0.028, 0],
  [0.3, -0.155, 0.622, 0.645, 171, 39, 78, 26, 0, -0.033, 0],
  [0.4, -0.345, 0.938, 0.542, 252, 41, 93, 25, -1, -0.017, 0],
  [0.455, -0.23, 0.746, 0.571, 223, 17, 66, 26, 5, 0.034, 2],
  [0.5, -0.06, 0.316, 0.405, 145, -10, 32, 28, 9, 0.065, 6],
  [0.53, -0.008, 0.053, 0.158, 67, -23, 5, 28, 10, 0.084, 9],
  [0.55, 0, 0, 0, 0, -32, -14, 27, 10, 0.097, 12],
  [0.57, -0.022, 0.039, -0.223, -53, -39, -30, 26, 10, 0.111, 17],
  [0.615, -0.091, 0.273, -0.617, -119, -54, -57, 19, 9, 0.14, 26],
  [0.69, -0.33, 0.751, -0.8, -196, -71, -83, 9, 7, 0.175, 38],
  [0.77, -0.645, 0.965, -0.645, -255, -82, -99, 2, 5, 0.201, 48],
  [0.84, -0.728, 0.906, -0.446, -296, -86, -110, -2, 4, 0.212, 54],
  [0.94, -0.689, 0.836, -0.449, -286, -85, -106, 0, 3, 0.213, 53],
  [1, -0.679, 0.832, -0.454, -284, -85, -105, 0, 3, 0.213, 53],
];

function sampleSwing(t: number) {
  let j = 0;
  while (j < fullSwing.length - 2 && t > fullSwing[j + 1][0]) j++;
  const a = fullSwing[Math.max(j - 1, 0)],
    b = fullSwing[j];
  const c = fullSwing[j + 1],
    d = fullSwing[Math.min(j + 2, fullSwing.length - 1)];
  const dt = c[0] - b[0],
    f = clamp((t - b[0]) / dt);
  return b.map((value, k) => {
    const left = (c[k] - a[k]) / (c[0] - a[0]);
    const right = (d[k] - b[k]) / (d[0] - b[0]);
    const m1 = (value - a[k]) * (c[k] - value) > 0 ? left : 0;
    const m2 = (c[k] - value) * (d[k] - c[k]) > 0 ? right : 0;
    return mix(value, c[k], f * f * (3 - 2 * f)) + dt * f * (1 - f) * ((1 - f) * m1 - f * m2);
  });
}

function frame(turn: number, bend: number, lean: number) {
  const orientation = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(rad * lean, -rad * turn, -rad * bend, "XZY"),
  );
  const front = X.clone().applyQuaternion(orientation);
  const up = Y.clone().applyQuaternion(orientation);
  const side = Z.clone().applyQuaternion(orientation);
  return { orientation, front, up, side };
}

function joint(a: Point, b: Point, bias: Point, fraction: number, reach: number, minimum: number) {
  const axis = b.clone().sub(a);
  const length = axis.length();
  axis.normalize();
  bias.addScaledVector(axis, -axis.dot(bias)).normalize();
  const bend = Math.sqrt(Math.max(0, reach * reach - length * length)) * 0.5;
  return between(a, b, fraction).addScaledVector(bias, Math.max(minimum, bend));
}

// Ring coordinates run from ankle/wrist (0) through knee/elbow (1) to hip/shoulder (2).
const trousers: Ring[] = [
  [-0.02, 0.064, 0.057, 0, 0.6],
  [0.015, 0.077, 0.068],
  [0.046, 0.072, 0.067, 0, 0.82],
  [0.11, 0.07, 0.067],
  [0.32, 0.072, 0.065],
  [0.61, 0.082, 0.074, -0.006],
  [0.78, 0.078, 0.073, 0, 0.95],
  [0.91, 0.075, 0.072, 0, 0.8],
  [0.97, 0.079, 0.076],
  [1.05, 0.077, 0.071, 0, 0.92],
  [1.17, 0.085, 0.075],
  [1.46, 0.1, 0.086],
  [1.71, 0.114, 0.096],
  [1.88, 0.124, 0.098],
  [2, 0.121, 0.093],
  [2.1, 0.074, 0.055],
];
// Ankle socks, a tapered calf and a flat hem just above the knee.
const shortsHem = 1.18;
const shorts: Ring[] = [
  [-0.02, 0.047, 0.041, 0, 0.7],
  [0.06, 0.045, 0.04],
  [0.09, 0.046, 0.041, 0, 0.9],
  [0.099, 0.046, 0.041],
  [0.1, 0.042, 0.036, 0, 0.82],
  [0.18, 0.041, 0.036],
  [0.37, 0.052, 0.044, -0.004],
  [0.6, 0.071, 0.058, -0.011],
  [0.72, 0.073, 0.061, -0.012],
  [0.86, 0.063, 0.055, -0.003],
  [0.96, 0.065, 0.056, 0.002],
  [1.02, 0.068, 0.059, 0.005],
  [1.1, 0.07, 0.061, 0, 0.9],
  [shortsHem, 0.075, 0.067, 0, 0.6],
  [shortsHem, 0.096, 0.086, 0, 0.68],
  [shortsHem + 0.009, 0.097, 0.086],
  [shortsHem + 0.04, 0.096, 0.085],
  [shortsHem + 0.045, 0.095, 0.084, 0, 0.84],
  [shortsHem + 0.06, 0.096, 0.085],
  ...trousers.filter(([t]) => t >= 1.46),
];
const arm: Ring[] = [
  [-0.05, 0.026, 0.027],
  [0.045, 0.029, 0.032],
  [0.22, 0.034, 0.038],
  [0.42, 0.044, 0.043],
  [0.68, 0.053, 0.049],
  [0.81, 0.053, 0.05],
  [0.96, 0.046, 0.045],
  [1.025, 0.046, 0.045],
  [1.2, 0.053, 0.05],
  [1.37, 0.061, 0.058],
  [1.38, 0.077, 0.073, 0, 0.69],
  [1.4, 0.077, 0.073],
  [1.424, 0.077, 0.073],
  [1.439, 0.077, 0.073],
  [1.457, 0.076, 0.072],
  [1.6, 0.08, 0.077],
  [1.83, 0.087, 0.083],
  [2, 0.083, 0.08],
  [2.105, 0.071, 0.069],
  [2.169, 0.048, 0.043],
  [2.22, 0.006, 0.006],
];

function drape(
  kit: Kit,
  s: ReturnType<typeof surface>,
  start: Point,
  middle: Point,
  end: Point,
  guide: Point,
  profile: Ring[],
  lead = false,
) {
  const lower = middle.clone().sub(start).normalize(),
    upper = end.clone().sub(middle).normalize();
  const across = new THREE.Vector3().crossVectors(lower, guide).normalize();
  if (Math.abs(lower.dot(guide)) > 0.96) across.crossVectors(lower, X).normalize();
  const axis = v(),
    side = v(),
    front = v();
  const isArm = profile === arm;
  profile.forEach(([t, depth, width, shift = 0, shade = 1], i) => {
    const center = t <= 1 ? between(start, middle, t) : between(middle, end, t - 1);
    axis.lerpVectors(lower, upper, clamp((t - 0.75) * 2)).normalize();
    front.crossVectors(axis, across).normalize();
    side.crossVectors(front, axis);
    center.addScaledVector(front, shift);
    if (profile === shorts && t <= shortsHem) {
      s.ring(i, center, front, side, depth, width, tint(t < 0.1 ? ivory : kit.skin, shade));
      return;
    }
    let color = kit.pants;
    if (isArm) {
      color = t < 1.38 ? kit.skin : t >= 1.424 && t <= 1.439 ? kit.accent : kit.polo;
      if (lead && t <= 0.045) color = ivory;
    }
    const fold = isArm ? (t > 1.45 ? 0.003 : 0) : t < 0.15 || Math.abs(1 - t) < 0.15 ? 0.004 : 0.001;
    s.ring(i, center, front, side, depth, width, tint(color, shade), fold, !isArm);
  });
  s.finish();
}

const polo: Ring[] = [
  [0.075, 0.117, 0.156],
  [0.107, 0.129, 0.171, 0, 0.73],
  [0.12, 0.14, 0.18, 0, 0.84],
  [0.139, 0.148, 0.187],
  [0.156, 0.143, 0.181, 0, 0.9],
  [0.183, 0.149, 0.186],
  [0.226, 0.145, 0.187],
  [0.314, 0.148, 0.198],
  [0.336, 0.15, 0.203],
  [0.338, 0.15, 0.203],
  [0.348, 0.151, 0.206],
  [0.35, 0.151, 0.206],
  [0.362, 0.152, 0.21],
  [0.364, 0.152, 0.21],
  [0.395, 0.155, 0.217],
  [0.397, 0.155, 0.217],
  [0.422, 0.158, 0.223],
  [0.493, 0.153, 0.226],
  [0.538, 0.142, 0.223],
  [0.566, 0.123, 0.188],
  [0.588, 0.111, 0.135],
  [0.615, 0.091, 0.096],
];

export function createGolfer(id: PlayerId = "dylan") {
  const kit = players[id];
  const group = new THREE.Group();
  group.name = kit.name;
  const root = new THREE.Group();
  group.add(root);
  // Local neutral stance, heel to cap. Keep world units in yards.
  const stature = kit.inches / 36;
  const hipHeight = 1.02,
    neckHeight = 0.247;
  const scale = stature / (hipHeight + 0.55 + neckHeight + 0.15);
  root.scale.setScalar(scale);
  const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.29, metalness: 0.37 });
  const head = portrait(id, kit).build(root, cloth);
  head.name = "Head";
  const waist = belt(kit).build(root, cloth);
  const neckline = collar(kit).build(root, cloth);
  const neckPart = new Part();
  neckPart.line(tint(kit.skin, 0.83).getHex(), v(), v(0, 1), 0.073, 0.066, 16);
  const neck = neckPart.build(root, cloth);
  const grip = gripAndGlove(kit).build(root, cloth);
  grip.name = "Grip";
  const handPart = new Part();
  fingers(handPart, kit.skin, -1);
  const rightHand = handPart.build(root, cloth);
  let accessory: THREE.Mesh | undefined;
  const rod = new Part();
  rod.line(silver, v(0, -1), v(), 0.006, 0.009, 10);
  rod.line(rubber, v(0, -0.95), v(0, -0.925), 0.007, 0.007);
  const shaft = rod.build(grip, metal);
  const heads = {
    driver: clubHead("driver").build(grip, metal),
    iron: clubHead("iron").build(grip, metal),
    putter: clubHead("putter").build(grip, metal),
  };

  for (const mesh of Object.values(heads)) mesh.name = "Clubhead";

  function clothSurface(rows: number, sides: number) {
    const s = surface(rows, sides);
    const mesh = new THREE.Mesh(s.geometry, cloth);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    return s;
  }
  // Soft contact under the soles is present even on shadow-map-free devices.
  const shadowMaterial = new THREE.MeshBasicMaterial({
    color: 0x131d0d,
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  const patch = new THREE.PlaneGeometry(0.54, 0.293, 16, 12).rotateX(-Math.PI / 2);
  const fade = new THREE.BufferAttribute(new Float32Array(patch.attributes.position.count * 4), 4);
  for (let i = 0; i < fade.count; i++) {
    const r = Math.hypot(
      patch.attributes.position.getX(i) / 0.27,
      patch.attributes.position.getZ(i) / 0.146,
    );
    fade.setXYZW(i, 1, 1, 1, 0.53 * (1 - THREE.MathUtils.smoothstep(r, 0.12, 1)));
  }
  patch.setAttribute("color", fade);
  const shirt = clothSurface(polo.length, 28);
  const leg = id === "romie" ? shorts : trousers;
  const limbs = [-1, 1].map((sign) => ({
    sign,
    shoe: shoe(kit).build(root, cloth),
    shadow: new THREE.Mesh(patch, shadowMaterial),
    arm: clothSurface(arm.length, 16),
    leg: clothSurface(leg.length, 20),
  }));

  root.add(...limbs.map((limb) => limb.shadow));

  function pose(phase: number, power: number, putt: boolean, club: string, time: number, standing = false) {
    const fit = fitClub(club, putt);
    const length = standing ? 1.02 : fit.length,
      lie = fit.lie * rad;
    const address = fit.offset
      .clone()
      .divideScalar(scale)
      .add(v(-Math.cos(lie) * length, Math.sin(lie) * length));
    const t = clamp(phase);
    const strength = 0.24 + 0.76 * clamp(power);
    // Trim both halves to the same fractional arc and blend the weight
    // transfer at the top. This keeps chips continuous through transition.
    const offset = clamp(t < 0.4 ? t / 0.4 : (0.55 - t) / 0.15);
    const fraction = strength * offset * (1 + offset * (1 - offset));
    const key = sampleSwing(t < 0.55 ? 0.4 * fraction : 0.55 + (t - 0.55) * strength);
    if (t > 0.4 && t < 0.55) {
      const down = sampleSwing(0.55 - 0.15 * fraction);
      const blend = THREE.MathUtils.smoothstep(t, 0.4, 0.48);
      key.forEach((val, i) => {
        key[i] = mix(val, down[i], blend);
      });
    }
    const [, dx, dy, dz, arc, hips, chest, bend, lean, shift, lift] = key;
    const calm = t === 0 ? Math.sin(time * (1.45 + kit.inches * 0.005)) * 0.003 : 0;
    const stroke =
      (0.09 + 0.25 * power) *
      (t < 0.4
        ? (1 - Math.cos((t * Math.PI) / 0.4)) / 2
        : t < 0.7
          ? Math.cos(((t - 0.4) * Math.PI) / 0.3)
          : -1);
    const angle = putt ? stroke : rad * arc;
    const spineTilt = putt ? 40 : bend + (0.918 - address.y) * 86;
    const torso = standing
      ? frame(-4, 1.5, 1)
      : frame(putt ? 0 : chest, spineTilt, putt ? -stroke * 24 : lean);
    const pelvis = standing ? frame(3, 1, -2) : frame(putt ? 0 : hips, putt ? 4 : 6, 0);
    const baseX = address.x - (putt ? 0.55 : 0.46);
    const baseZ = fit.type === "driver" ? 0.081 : 0.012;
    const weight = putt ? 0 : shift;
    const hip = standing
      ? v(0, hipHeight, id === "romie" ? -0.017 : 0.014)
      : v(baseX + weight * 0.23, (putt ? 1.013 : 1.026) + weight * 0.32, baseZ - weight);
    const shoulder = hip.clone().addScaledVector(torso.up, 0.55 + calm);
    waist.position.copy(hip);
    waist.quaternion.copy(pelvis.orientation);
    neckline.position.copy(shoulder);
    neckline.quaternion.copy(torso.orientation);

    polo.forEach(([h, depth, width, offset = 0, shade = 1], j) => {
      const f = clamp((h - 0.1) / 0.41);
      const q = pelvis.orientation.clone().slerp(torso.orientation, f);
      const front = X.clone().applyQuaternion(q),
        side = Z.clone().applyQuaternion(q);
      const center = hip
        .clone()
        .addScaledVector(pelvis.up, h * (1 - f))
        .addScaledVector(torso.up, (h + calm) * f)
        .addScaledVector(front, offset);
      const stripe = id === "jack" && h >= 0.338 && h <= 0.395;
      const tone = stripe ? (h <= 0.348 ? ivory : kit.accent) : kit.polo;
      shirt.ring(
        j,
        center,
        front,
        side,
        depth,
        width,
        tint(tone, shade),
        h >= 0.12 && h < 0.24 ? 0.005 : 0,
      );
    });
    shirt.finish();

    const watch = putt ? 0 : clamp((t - 0.57) / 0.2) * Math.sqrt(strength);
    const headTurn = standing ? 0.035 * Math.sin(time * 0.86 + kit.inches) : mix(0.06, 1.58, watch);
    head.position.copy(shoulder).addScaledVector(torso.up, standing ? neckHeight : 0.198);
    head.position.x += 0.044 * Math.cos(headTurn);
    head.position.z -= 0.044 * Math.sin(headTurn);
    head.rotation.set(0, headTurn, standing ? 0.025 : -mix(0.88, 0.045, watch), "YXZ");
    neck.position.copy(shoulder);
    const neckAxis = head.position.clone().sub(shoulder);
    neck.scale.y = neckAxis.length();
    neck.quaternion.setFromUnitVectors(Y, neckAxis.normalize());

    // The heel is the fixed point of the club fit. At contact the center of
    // each face is tangent to the ball, regardless of shaft length and lie.
    const outward = v(Math.cos(lie), -Math.sin(lie));
    const direction = outward.clone().multiplyScalar(Math.cos(angle)).addScaledVector(Z, Math.sin(angle));
    const tangent = Z.clone().multiplyScalar(Math.cos(angle)).addScaledVector(outward, -Math.sin(angle));
    const handle = address.clone();
    if (putt) handle.add(v(0, 0.55 * (1 - Math.cos(stroke)), 0.55 * Math.sin(stroke)));
    else handle.add(v(dx, dy, dz));
    // Keep the ball in view at address, then return the club to the line.
    const settle = 1 - THREE.MathUtils.smoothstep(t, 0, 0.19);
    handle.x -= (fit.type === "driver" ? 0.103 : 0.081) * settle;
    if (standing) handle.set(0.231, length + 0.04 / scale, id === "romie" ? -0.409 : -0.365);
    grip.position.copy(handle);
    const up = direction.clone().negate();
    grip.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, tangent), up, tangent),
    );
    if (standing) grip.rotation.set(0, Math.PI / 2, 0);
    // Keep the club face and ball the same size in world space, irrespective
    // of stature. Shaft length and grip height follow the golfer.
    shaft.scale.y = length;
    for (const [type, mesh] of Object.entries(heads)) {
      mesh.visible = type === fit.type;
      mesh.position.y = -length;
      mesh.rotation.z = standing ? 0 : lie - Math.PI / 2;
      mesh.scale.setScalar(1 / scale);
    }
    const resting = v(0.081, 1.02, 0.2);
    const holding = standing && id !== "dylan";
    rightHand.visible = !holding;
    if (accessory) accessory.visible = holding;
    if (holding) {
      const hasPhone = id === "romie";
      if (!accessory) {
        accessory = (hasPhone ? phone(kit.skin) : beer(kit.skin)).build(root, cloth);
        accessory.name = hasPhone ? "Phone" : "Beer";
      }
      if (hasPhone) {
        resting.set(0.324, 1.335 + calm, 0.24);
        accessory.rotation.set(0.09, 0.17, -0.08 + calm);
      } else {
        resting.set(0.315, 1.35 + 3 * calm, 0.343);
        accessory.rotation.y = -0.13;
      }
      accessory.position.copy(resting);
    } else if (standing) {
      rightHand.position.copy(resting);
      rightHand.rotation.set(0, -1.52, 0.28);
    } else {
      rightHand.position.copy(handle);
      rightHand.quaternion.copy(grip.quaternion);
    }

    for (const limb of limbs) {
      const s = limb.sign,
        lead = s === -1;
      const yaw = lead ? 0.22 : -0.1;
      const heel = lead || putt ? 0 : lift * rad;
      const foot = limb.shoe;
      const stance = standing
        ? id === "romie"
          ? 0.212
          : 0.171
        : putt
          ? 0.191
          : fit.type === "driver"
            ? 0.281
            : 0.245;
      const ankleBase = standing
        ? v(lead ? 0.021 : -0.047, 0, s * stance)
        : v(baseX + 0.132, 0, baseZ + s * stance);
      limb.shadow.position.copy(ankleBase).add(v(0.066 + heel * 0.135, 0.003).applyAxisAngle(Y, yaw));
      limb.shadow.rotation.y = yaw;
      limb.shadow.scale.x = 1 - heel * 0.55;
      const pivot = v(0.205, 0.016);
      foot.rotation.set(0, yaw + heel * 0.6, -heel, "YXZ");
      foot.position
        .copy(ankleBase)
        .add(pivot.clone().applyAxisAngle(Y, yaw))
        .sub(pivot.clone().applyQuaternion(foot.quaternion));
      const ankle = v(0, 0.105).applyQuaternion(foot.quaternion).add(foot.position);
      const socket = hip.clone().addScaledVector(pelvis.side, s * 0.105);
      const kneeBias = standing
        ? v(1, 0, s * 0.17)
        : v(1, 0, lead ? -0.18 + (putt ? 0 : Math.max(0, hips) * 0.025) : -0.35 - heel * 2);
      const knee = joint(ankle, socket, kneeBias, 0.495, standing ? 0.92 : 0.986, 0.024 + heel * 0.104);
      drape(kit, limb.leg, ankle, knee, socket, pelvis.front, leg);

      const shoulderJoint = shoulder.clone().addScaledVector(torso.side, (standing ? 0.19 : 0.201) * s);
      if (standing) shoulderJoint.addScaledVector(torso.up, -0.057);
      const palm = standing
        ? lead
          ? handle.clone().add(v(0, 0.05))
          : holding
            ? resting
            : resting.clone().add(v(0, -0.032))
        : handle.clone().addScaledVector(direction, 0.051 * s);
      const wrist = between(palm, shoulderJoint, 0.046);
      const folded = putt ? 0 : clamp((Math.abs(arc) - 65) / 135);
      const release = putt ? 0 : THREE.MathUtils.smoothstep(t, 0.54, 0.63);
      const trailing = lead ? release : 1 - release;
      const elbowGuide = standing
        ? v(-0.8, 0, s * (id === "dylan" && !lead ? 0.89 : 0.46))
        : v(-1, -0.15 - folded * 2, 0.53 * s);
      if (holding && !lead) elbowGuide.set(-0.78, -0.9, 0.21);
      elbowGuide.x += trailing * folded * 1.45;
      const elbow = joint(
        wrist,
        shoulderJoint,
        elbowGuide,
        0.48,
        standing ? 0.605 : mix(0.623, 0.674, trailing),
        mix(0.016, 0.053, trailing),
      );
      drape(kit, limb.arm, wrist, elbow, shoulderJoint, torso.front, arm, lead);
    }
  }
  pose(0, 1, false, "Driver", 0);
  function posePortrait(time = 0) {
    pose(0, 1, false, "Driver", time, true);
  }
  return { root: group, pose, posePortrait };
}
