import * as T from "three";

type Point = [number, number, number];
const { sin, cos, PI } = Math;
const TAU = 2 * PI;
const cream = 0xfff1ca,
  snow = 0xfaffff,
  navy = 0x172957,
  sky = 0x56d9ff,
  gold = 0xffbd27,
  red = 0xff3034,
  blue = 0x1361e9,
  pink = 0xff4587;
const leaf = 0x13bc63,
  mint = 0x46fabc,
  emerald = 0x008673,
  wood = 0xab512f,
  brown = 0x642e30;
const violet = 0x8655ec,
  plum = 0x4e2784;
const cube = new T.BoxGeometry();
const bead = new T.SphereGeometry(1, 8, 5);
const globe = new T.SphereGeometry(1, 18, 12);

// Reuse unit shapes and bake all the little parts of a landmark into a
// single indexed mesh. Tint the lower vertices to suggest bounced light.
class Model {
  private positions: number[] = [];
  private normals: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];
  private origin = new T.Matrix4();

  private transform(p: Point, size: Point, rotation: Point) {
    return new T.Matrix4()
      .compose(
        new T.Vector3(...p),
        new T.Quaternion().setFromEuler(new T.Euler(...rotation, "YXZ")),
        new T.Vector3(...size),
      )
      .premultiply(this.origin);
  }

  local(at: Point, rot: Point, scale: number, draw: () => void) {
    const prev = this.origin;
    this.origin = this.transform(at, [scale, scale, scale], rot);
    draw();
    this.origin = prev;
  }

  private add(shape: T.BufferGeometry, tint: number, p: Point, size: Point, rot: Point) {
    const mat = this.transform(p, size, rot);
    const normal = new T.Matrix3().getNormalMatrix(mat);
    const v = new T.Vector3();
    const color = new T.Color(tint);
    const { position } = shape.attributes;
    const start = this.positions.length / 3;
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i);
      const ao = Math.max(0.53, Math.min(1, 0.86 + 0.31 * v.y));
      this.colors.push(color.r * ao, color.g * ao, color.b * (0.26 + ao * 0.74));
      v.applyMatrix4(mat);
      this.positions.push(v.x, v.y, v.z);
      v.fromBufferAttribute(shape.attributes.normal, i).applyNormalMatrix(normal);
      this.normals.push(v.x, v.y, v.z);
    }
    const n = shape.index?.count ?? position.count;
    for (let i = 0; i < n; i++) this.indices.push(start + (shape.index ? shape.index.getX(i) : i));
  }

  box(tint: number, p: Point, size: Point, rot: Point = [0, 0, 0]) {
    this.add(cube, tint, p, size, rot);
  }

  ball(tint: number, p: Point, x: number, y = x, z = x, rot: Point = [0, 0, 0]) {
    this.add(Math.max(x, y, z) > 1.25 ? globe : bead, tint, p, [x, y, z], rot);
  }

  drum(tint: number, p: Point, r: number, h: number, top = r, rot: Point = [0, 0, 0], faces = 14) {
    this.add(new T.CylinderGeometry(top / r, 1, 1, faces), tint, p, [r, h, r], rot);
  }

  ring(tint: number, p: Point, r: number, tube: number, rot: Point = [PI / 2, 0, 0]) {
    this.add(new T.TorusGeometry(1, tube / r, 6, 22), tint, p, [r, r, r], rot);
  }

  rod(tint: number, a: Point, b: Point, r: number) {
    const d = new T.Vector3(...b).sub(new T.Vector3(...a));
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
    const rot = new T.Euler().setFromQuaternion(q, "YXZ");
    this.drum(
      tint,
      [a[0] + d.x / 2, a[1] + d.y / 2, a[2] + d.z / 2],
      r,
      d.length(),
      r,
      [rot.x, rot.y, rot.z],
      7,
    );
  }

  cutout(tint: number, p: Point, points: number[][], depth: number, tilt = 0) {
    const path = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
    const bevel = Math.min(0.065, depth * 0.26);
    this.add(
      new T.ExtrudeGeometry(path, { depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1 }),
      tint,
      p,
      [1, 1, 1],
      [0, 0, tilt],
    );
  }

  star(p: Point, r: number, rot = 0, tint = gold) {
    const pts = Array.from({ length: 10 }, (_, i) => {
      const a = (i * PI) / 5,
        s = i % 2 ? r * 0.55 : r;
      return [s * sin(a), s * cos(a)];
    });
    this.cutout(tint, p, pts, r * 0.2, rot);
  }

  build() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(this.normals, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    g.setIndex(this.indices);
    const group = new T.Group();
    group.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true })));
    return group;
  }
}

// Shared island shelf, scalloped shore and small offshore rocks.
function island(m: Model, r: number, zone: number) {
  const [foam, base, cap] = [
    [0x9fffee, 0xffb253, 0xffdc87],
    [0xabf9ff, 0x54b5f2, snow],
    [0xd887ff, plum, 0xb579ff],
  ][zone];
  m.drum(foam, [0, 0.015, 0], r * 1.13, 0.11, r * 1.12);
  m.drum(base, [0, 0.26, 0], r * 1.025, 0.72, r * 0.91);
  m.drum(cap, [0, 0.65, 0], r, 0.4, r * 0.88);
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4,
      s = 0.18 + ((i * 7) % 5) * 0.068;
    const x = r * cos(a),
      z = r * sin(a);
    m.ball(i % 3 ? base : cap, [x, 0.16, z], s * 1.7, s, s * 1.2);
    if (i % 4 === 1) m.ball(foam, [x * 1.19, 0.04, z * 1.19], s, 0.065, s);
  }
}

function palm(m: Model, x: number, z: number, scale = 1, lean = 1) {
  m.local([x, 0.83, z], [0, 0, 0], scale, () => {
    const offset = (i: number) => lean * (0.22 * i - 0.01 * i * i);
    m.ball(0xe6a44e, [0, 0, 0], 0.88, 0.05, 0.55);
    for (let i = 0; i < 9; i++) {
      m.drum(
        i % 2 ? 0xb76237 : 0xd98039,
        [offset(i + 0.5), i * 0.63 + 0.3, 0],
        0.37 - i * 0.017,
        0.74,
        0.31 - i * 0.017,
        [0, 0, lean * (-0.31 + i * 0.03)],
        8,
      );
    }
    m.local([offset(9), 5.65, 0], [0, x, 0], 1, () => {
      // Cascades of broad overlapping leaflets give the canopy a curved silhouette.
      for (let i = 0; i < 9; i++)
        m.local([0, 0, 0], [0, i * 2.4, i < 6 ? -0.16 : 0.41], i < 6 ? 1 : 0.8, () => {
          const c = [0x16c75e, 0x72e02a, 0x00a65b, 0x33d943][i % 4];
          m.ball(c, [0.95, 0.34, 0], 1.25, 0.24, 0.58, [0, 0, 0.32]);
          m.ball(c, [2, 0.37, 0], 1.04, 0.215, 0.55, [0, 0, -0.35]);
          m.ball(c, [2.85, -0.18, 0], 0.77, 0.16, 0.32, [0, 0, -0.86]);
        });
      for (let i = 0; i < 3; i++)
        m.ball(i === 0 ? wood : brown, [sin(i * 2.1) * 0.35, -0.36, cos(i * 2.1) * 0.4], 0.32, 0.4, 0.33);
    });
  });
}

function flag(m: Model, x: number, y: number, z: number, tint: number) {
  m.rod(navy, [x, y - 2.1, z], [x, y, z], 0.065);
  m.ball(gold, [x, y, z], 0.17);
  m.cutout(
    tint,
    [x, y - 0.2, z],
    [
      [0, 0],
      [1.85, -0.5],
      [0, -0.98],
    ],
    0.06,
  );
}

function beach(m: Model) {
  island(m, 3, 0);
  palm(m, -0.7, -0.6, 1, -1);
  palm(m, 0.65, -1, 0.68);
  m.local([1.24, 0.86, 0.85], [0, 0.3, -0.22], 0.85, () => {
    m.drum(cream, [0, 1.2, 0], 0.066, 2.6);
    m.drum(red, [0, 2.6, 0], 1.6, 0.73, 0);
    for (let i = 0; i < 12; i++)
      m.local([0, 0, 0], [0, (i * TAU) / 12, 0], 1, () => {
        m.ball(i % 2 ? cream : red, [0, 2.52, 0.93], 0.415, 0.22, 0.92, [0.43, 0, 0]);
      });
    m.ball(gold, [0, 3, 0], 0.12);
  });
  for (let i = 0; i < 2; i++)
    m.local([-1.17 + i * 0.7, 1.9, 1.15], [0, 0.16, 0.34 - i * 0.24], 1, () => {
      m.ball(i ? pink : sky, [0, 0, 0], 0.39, 1.34, 0.13);
      m.box(cream, [0, 0.06, 0.13], [0.1, 2, 0.014]);
    });
  m.star([0.2, 1.08, 2.12], 0.33, 0.33, red);
}

function cabin(m: Model, wall: number, roof: number, trim: number) {
  m.box(wall, [0, 1.27, 0], [3.94, 2.54, 3.3]);
  m.cutout(
    wall,
    [0, 2.54, -1.64],
    [
      [-1.95, 0],
      [0, 1.74],
      [1.95, 0],
    ],
    3.28,
  );
  m.box(trim, [0, 0.07, 0], [4.4, 0.22, 3.9]);
  for (const s of [-1, 1]) {
    m.box(roof, [s * 1.15, 3.3, 0], [3.23, 0.3, 4], [0, 0, -s * 0.73]);
    m.box(trim, [s * 1.15, 3.3, 2], [3.23, 0.22, 0.19], [0, 0, -s * 0.73]);
    m.box(trim, [s * 1.85, 1.24, 1.66], [0.2, 2.37, 0.19]);
    m.box(trim, [s * 1.15, 1.54, 1.68], [0.97, 1.2, 0.14]);
    m.box(navy, [s * 1.15, 1.54, 1.76], [0.76, 0.97, 0.09]);
    m.box(gold, [s * 1.15, 1.51, 1.82], [0.59, 0.76, 0.055]);
    m.box(trim, [s * 1.15, 1.54, 1.86], [0.07, 0.96, 0.045]);
  }
  m.box(trim, [0, 1.05, 1.72], [1.06, 2.05, 0.18]);
  m.box(navy, [0, 1.02, 1.83], [0.8, 1.87, 0.13]);
  m.ball(gold, [0.26, 1.07, 1.92], 0.08);
  m.ring(trim, [0, 3, 1.74], 0.37, 0.085, [0, 0, 0]);
  m.ball(sky, [0, 3, 1.75], 0.33, 0.33, 0.04);
}

function hut(m: Model) {
  island(m, 3.4, 0);
  palm(m, 1.72, -0.88, 0.91);
  for (const x of [-1.77, 1]) for (const z of [-1.37, 0.85]) m.drum(wood, [x, 1.29, z], 0.17, 0.96);
  m.local([-0.39, 1.74, -0.25], [0, -0.19, 0], 0.93, () => cabin(m, 0x12cdd4, 0xff5e39, cream));
  for (let i = 0; i < 4; i++)
    m.box(i % 2 ? wood : 0xd78449, [-0.67, 1.58 - 0.2 * i, 1.53 + i * 0.29], [1.44, 0.21, 0.46]);
  flag(m, -0.75, 7, 0.12, pink);
}

function lighthouse(m: Model) {
  island(m, 5.4, 0);
  palm(m, -3.03, 0.2, 1, -1);
  palm(m, 3.38, 0.77, 0.76);
  m.local([0.1, 0.84, -0.65], [0, -0.17, 0], 1, () => {
    m.drum(navy, [0, 0.27, 0], 2.62, 0.58, 2.4);
    for (let i = 0; i < 5; i++) {
      const r = 2.3 - i * 0.19;
      m.drum(i % 2 ? red : snow, [0, 1.54 + i * 2, 0], r, 2, r - 0.19);
      if (i % 2 === 0) {
        m.ball(navy, [0, 1.59 + i * 2, r - 0.09], 0.51, 0.54, 0.14);
        m.ring(gold, [0, 1.59 + i * 2, r - 0.01], 0.47, 0.085, [0, 0, 0]);
      }
    }
    m.drum(navy, [0, 10.56, 0], 1.66, 0.52, 2.25);
    m.ring(red, [0, 11.65, 0], 2.06, 0.085);
    m.drum(gold, [0, 11.91, 0], 1.24, 2.21);
    m.drum(cream, [0, 12.15, 0], 1.25, 1.08);
    for (let i = 0; i < 10; i++) {
      const x = sin((i * TAU) / 10),
        z = cos((i * TAU) / 10);
      m.drum(navy, [2.05 * x, 11.19, 2.05 * z], 0.065, 0.87, 0.065, [0, 0, 0], 6);
      if (i % 2) m.drum(navy, [1.25 * x, 11.89, 1.25 * z], 0.102, 2.3, 0.102, [0, 0, 0], 6);
    }
    m.drum(red, [0, 13.64, 0], 1.93, 1.49, 0.24);
    m.ball(gold, [0, 14.58, 0], 0.38);
  });
  m.local([-1.82, 0.82, 2.24], [0, -0.17, 0], 0.73, () => cabin(m, cream, red, snow));
}

function pizza(m: Model) {
  island(m, 5.4, 0);
  palm(m, -3.78, -0.5, 0.73, -1);
  palm(m, 3.65, -0.86, 0.96);
  m.box(0xffbf54, [0, 3, -0.52], [6.2, 4.3, 4.6]);
  m.box(red, [0, 5.24, -0.52], [6.72, 0.58, 5.14]);
  m.box(cream, [0, 4.81, -0.52], [6.44, 0.33, 4.96]);
  m.box(brown, [0, 2.71, 1.84], [5.35, 2.42, 0.19]);
  m.box(navy, [0, 2.71, 1.96], [4.97, 2.09, 0.09]);
  for (let i = -5; i <= 5; i++) {
    const c = i % 2 ? red : cream;
    m.box(c, [i * 0.57, 4.06, 2.41], [0.57, 0.17, 1.7], [0.44, 0, 0]);
    m.ball(c, [i * 0.57, 3.68, 3.14], 0.297, 0.3, 0.16);
  }
  m.box(cream, [0, 1.81, 2.18], [5.37, 0.26, 0.89]);
  for (let i = -1; i <= 1; i++) {
    m.drum(navy, [i * 1.55, 1.12, 3.12], 0.12, 0.58);
    m.drum(red, [i * 1.55, 1.46, 3.12], 0.48, 0.17);
  }
  m.local([0, 6.2, 0.27], [0, 0, -0.24], 1, () => {
    const slice = [
      [0, 0],
      [-2.7, 4.35],
      [-1.58, 4.77],
      [0, 4.9],
      [1.58, 4.77],
      [2.7, 4.35],
    ];
    m.cutout(0xec6c24, [0, 0, -0.36], slice, 0.56);
    m.cutout(0xffdf3b, [0, 0.07, 0.21], slice, 0.17);
    m.ball(0xff9532, [0, 4.69, 0.31], 2.96, 0.55, 0.49);
    for (const [x, y] of [
      [0, 1.3],
      [-0.76, 2.55],
      [0.65, 2.77],
      [-1.51, 3.77],
      [1.47, 3.72],
      [-0.17, 3.7],
    ]) {
      m.ball(red, [x, y, 0.41], 0.47, 0.47, 0.14);
    }
  });
  for (const s of [-1, 1]) m.star([s * 2.1, 7.27, 0.41], 0.69, s * 0.3);
  m.drum(navy, [0, 6.25, 0], 0.2, 1.52);
}

function ship(m: Model) {
  m.local([0, 0, 0], [0, -0.25, 0], 1, () => {
    m.ball(0xb2feff, [0, 0.04, 0], 6.45, 0.12, 2.92);
    m.ball(wood, [0, 1.86, 0], 6.21, 2.57, 2.72);
    m.ball(gold, [0, 2.66, 0], 6.31, 1.48, 2.74);
    m.ball(brown, [0, 2.93, 0], 6.37, 1.2, 2.73);
    for (let i = -2; i <= 2; i++) {
      const z = 2.69 - 0.148 * i * i;
      m.ball(navy, [i * 1.87, 1.73, z], 0.42, 0.42, 0.19);
      m.ring(gold, [i * 1.87, 1.73, z + 0.08], 0.4, 0.085, [0, 0, 0]);
    }
    m.rod(wood, [4, 2.4, 0], [7.26, 5, 0], 0.17);
    m.box(wood, [-4.19, 3.81, 0], [2.5, 1.98, 2.63]);
    m.box(gold, [-4.19, 4.87, 0], [2.96, 0.32, 3.08]);
    for (const x of [-4.79, -3.6]) m.box(sky, [x, 4.21, 1.35], [0.84, 0.76, 0.1]);
    for (const x of [-3.6, 0.16, 3.65]) {
      const high = x === 0.16;
      const top = high ? 12 : 9.39,
        w = high ? 4.24 : 2.82,
        h = high ? 6.74 : 4.51;
      m.drum(wood, [x, top / 2 + 1, 0], 0.21, top - 1, 0.15);
      m.box(brown, [x, top, 0], [w + 0.6, 0.25, 0.25]);
      // Overlapping strips bow out from the spar in the wind.
      for (let j = 0; j < 5; j++) {
        const a = (j - 2) * 0.36;
        m.box(
          high ? cream : red,
          [x, top - h * 0.1 - j * h * 0.185, 0.49 + 1.37 * cos(a)],
          [w + 0.21 * cos(a), h * 0.239, 0.4],
          [a, 0, 0],
        );
      }
      m.star([x, top - h * 0.47, 2.05], w * 0.39, 0, high ? red : cream);
    }
    flag(m, 0.16, 13.92, 0, navy);
  });
}

function balloon(m: Model) {
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10;
    m.ball([red, gold, sky, snow, pink][i % 5], [sin(a) * 1.32, 1.32, cos(a) * 1.32], 1.05, 2.86, 1.45, [
      0.17,
      a,
      0,
    ]);
  }
  m.drum(red, [0, -1.45, 0], 0.77, 1, 1.32);
  m.ring(gold, [0, -1.91, 0], 0.79, 0.1);
  for (const s of [-1, 1])
    for (const t of [-1, 1]) m.rod(brown, [s * 0.53, -1.9, t * 0.53], [s * 0.68, -3.21, t * 0.68], 0.046);
  m.box(wood, [0, -3.74, 0], [1.46, 1.09, 1.46]);
  m.box(gold, [0, -3.21, 0], [1.56, 0.23, 1.56]);
}

function fir(m: Model, x: number, z: number, s = 1) {
  m.local([x, 0.81, z], [0, x, 0], s, () => {
    m.drum(wood, [0, 0.95, 0], 0.34, 2);
    for (let i = 0; i < 3; i++) {
      const r = 1.64 - 0.26 * i,
        y = 2.51 + i * 1.28;
      m.drum([0x136e73, emerald, leaf][i], [0, y, 0], r, 2.93, 0, [0, 0, 0], 9);
      m.drum(snow, [0, y + 0.41, 0], r * 0.89, 2.57, 0, [0, 0, 0], 9);
      for (let j = 0; j < 4; j++) {
        const a = (j * PI) / 2 + i;
        m.ball(j % 2 ? gold : red, [r * 0.84 * sin(a), y - 0.95, r * 0.84 * cos(a)], 0.18);
      }
    }
  });
}

function snowman(m: Model, x: number, z: number, s: number, hockey = false) {
  m.local([x, 0.81, z], [0, -0.26, 0], s, () => {
    const accent = hockey ? blue : red;
    m.ball(0xafd7ff, [0, 0.05, 0], 1.14, 0.07, 0.99);
    m.ball(hockey ? blue : snow, [0, 1.05, 0], 1.13, 1.25, 1.08);
    m.ball(snow, [0, 2.71, 0], 0.98, 0.95, 0.98);
    m.ring(hockey ? snow : red, [0, 1.92, 0], 0.81, 0.21);
    for (const sign of [-1, 1]) {
      m.ball(navy, [sign * 0.38, 2.81, 0.885], 0.112);
      m.rod(hockey ? blue : wood, [0, 1.32, 0], [1.57 * sign, 1.94, 0.15], hockey ? 0.3 : 0.076);
      m.ball(accent, [1.58 * sign, 1.94, 0.15], 0.314, 0.37, 0.28);
      m.ball(pink, [sign * 0.57, 2.51, 0.76], 0.129, 0.082, 0.067);
    }
    m.drum(0xff7521, [0, 2.65, 1.18], 0.145, 0.76, 0, [PI / 2, 0, 0]);
    for (let i = -2; i <= 2; i++) m.ball(navy, [0.136 * i, 2.33 + 0.026 * i * i, 0.918], 0.046);
    m.ball(accent, [0, 3.34, -0.03], 0.95, 0.76, 0.95);
    m.ring(hockey ? navy : gold, [0, 3.25, 0], 0.915, 0.132);
    if (hockey) {
      m.box(snow, [0, 1.21, 1.08], [0.26, 0.92, 0.095]);
      m.box(snow, [-0.144, 1.52, 1.04], [0.43, 0.22, 0.095], [0, 0, 0.63]);
      m.ring(snow, [0, 0.67, 0], 1.04, 0.08);
      m.rod(navy, [1.23, 0.14, 0.79], [1.86, 3, -0.14], 0.11);
      m.box(gold, [0.66, 0.19, 0.86], [1.32, 0.37, 0.2]);
    } else {
      m.ball(gold, [0, 4.1, 0], 0.29);
      for (let i = 0; i < 3; i++) m.ball(navy, [0, 0.84 + 0.32 * i, 1.07], 0.107);
      m.box(red, [-0.41, 1.43, 1], [0.34, 1, 0.14], [0, 0, -0.28]);
    }
  });
}

function grove(m: Model) {
  island(m, 3.08, 1);
  fir(m, -0.92, -0.62, 1.03);
  fir(m, 1.46, -0.76, 0.69);
  snowman(m, 0.53, 1.23, 0.81);
}

function chalet(m: Model) {
  island(m, 3.55, 1);
  fir(m, 2, -1.2, 0.88);
  m.local([-0.56, 0.81, 0], [0, 0.18, 0], 1, () => {
    cabin(m, wood, snow, cream);
    m.box(red, [-1.18, 3.74, -0.66], [0.81, 2.4, 0.8]);
    m.box(snow, [-1.18, 4.95, -0.66], [1, 0.29, 0.98]);
    for (let i = 0; i < 3; i++) m.ball(0xccf0ff, [-1.18 - i * 0.37, 5.57 + i * 0.96, -0.66], 0.37 + i * 0.15);
    for (let i = -4; i <= 4; i++)
      m.ball([gold, pink, mint, sky][(i + 4) & 3], [i * 0.49, 4.14 - Math.abs(i) * 0.45, 2.12], 0.13);
    m.ring(leaf, [0, 1.62, 1.93], 0.23, 0.093, [0, 0, 0]);
  });
}

function barn(m: Model) {
  island(m, 5.84, 1);
  m.local([-0.7, 0.85, -0.5], [0, 0.16, 0], 1.67, () => {
    cabin(m, red, snow, cream);
    m.box(red, [0, 1.16, 1.99], [2, 2.2, 0.16]);
    for (const s of [-1, 1]) {
      m.box(cream, [s, 1.19, 2.07], [0.14, 2.31, 0.11]);
      m.box(cream, [0, 1.21, 2.14], [0.125, 2.88, 0.09], [0, 0, s * 0.735]);
    }
    m.box(cream, [0, 2.31, 2.13], [2.12, 0.18, 0.12]);
    m.star([0, 3.05, 1.92], 0.49);
  });
  m.drum(0x8eb6e5, [3.19, 4.87, -1.88], 1.58, 8.13);
  for (let i = 0; i < 5; i++) m.ring(cream, [3.19, 2.73 + i * 1.48, -1.88], 1.57, 0.083);
  m.ball(red, [3.19, 8.91, -1.88], 1.78, 1.86, 1.78);
  m.ball(snow, [3.19, 9.5, -1.88], 1.63, 1.52, 1.63);
  fir(m, -4.4, 1.08, 0.95);
  fir(m, 3.88, 1.74, 0.7);
}

// Oversized crossed sticks and puck above the rink.
function arena(m: Model) {
  island(m, 5.93, 1);
  m.drum(navy, [0, 2.56, 0], 4, 3.6, 5.51);
  for (let i = 0; i < 16; i++)
    m.local([0, 0, 0], [0, (TAU * i) / 16, 0], 1, () => {
      m.box(blue, [0, 2.41, 4.76], [1.76, 2.41, 0.22], [0.38, 0, 0]);
      m.box(sky, [0, 2.81, 4.99], [1.37, 0.84, 0.18], [0.38, 0, 0]);
    });
  m.drum(snow, [0, 4.47, 0], 5.68, 0.32);
  m.drum(blue, [0, 4.99, 0], 5.61, 0.82);
  m.ball(snow, [0, 5.41, 0], 5.45, 1.31, 5.45);
  for (const s of [-1, 1]) {
    m.local([0, 9.35, 0], [0, 0, 0.69 * s], 1, () => {
      m.box(gold, [0, 0, 0], [0.55, 10, 0.45]);
      m.box(red, [0, 4.39, 0], [0.64, 1.63, 0.49]);
      m.box(navy, [0, -3.91, 0], [0.63, 2.34, 0.49]);
      m.box(navy, [s * 1.31, -4.67, 0], [3.06, 1.19, 0.54], [0, 0, 0.25 * s]);
    });
    flag(m, s * 4, 8.08, 1.6, red);
  }
  m.drum(navy, [0, 9.44, 0.87], 2.41, 1.07, 2.41, [PI / 2, 0, 0], 24);
  m.ring(sky, [0, 9.44, 1.42], 2.14, 0.16, [0, 0, 0]);
  m.star([0, 9.44, 1.52], 1.72);
}

function goal(m: Model) {
  island(m, 5.62, 1);
  fir(m, -3.36, -2.62, 1.39);
  fir(m, 2.22, -2.78, 1.52);
  for (let i = -6; i <= 6; i++) m.rod(0xa5d8ff, [i * 0.65, 0.85, -1.31], [i * 0.65, 5.49, -0.76], 0.04);
  for (let i = 1; i <= 6; i++)
    m.rod(
      snow,
      [-3.95, 0.85 + i * 0.67, -1.31 + i * 0.079],
      [3.95, 0.85 + i * 0.67, -1.31 + i * 0.079],
      0.05,
    );
  for (const s of [-1, 1]) {
    m.drum(red, [s * 4, 3.09, -0.73], 0.23, 4.83);
    m.ball(red, [s * 4, 5.5, -0.73], 0.23);
  }
  m.rod(red, [-4, 5.5, -0.73], [4, 5.5, -0.73], 0.23);
  snowman(m, -0.58, 1.2, 1.82, true);
  m.drum(navy, [2.53, 1.11, 2.83], 0.81, 0.53);
}

function blimp(m: Model) {
  m.local([0, 0, 0], [0, 0.08, 0.12], 1, () => {
    m.ball(blue, [0, 0, 0], 4.29, 1.97, 1.94);
    m.ball(snow, [0, -0.19, 0], 4.28, 1.7, 1.98);
    m.ball(blue, [0, -0.5, 0], 4.1, 1.51, 1.88);
    m.box(navy, [0, -2, 0], [2.48, 0.95, 1.1]);
    for (let i = -1; i <= 1; i++) m.box(sky, [i * 0.71, -2, 0.57], [0.49, 0.58, 0.08]);
    m.cutout(
      red,
      [-3.45, 0, -0.14],
      [
        [-0.8, 0],
        [-1, 2.28],
        [-0.15, 2.28],
        [1.21, 0],
        [-0.22, -2.23],
        [-1.05, -2.23],
      ],
      0.24,
    );
    m.star([0, 0.12, 1.91], 1.31, 0.12);
  });
}

function shroom(m: Model, x: number, z: number, s: number, tint: number) {
  m.local([x, 0.8, z], [0, 0.11, x * 0.089], s, () => {
    m.drum(0x72e1f5, [0, 1.91, 0], 0.66, 4, 0.39);
    m.ball(mint, [0, 3.77, 0], 1.88, 0.52, 1.88);
    m.ball(tint, [0, 4.23, 0], 2.12, 1.28, 2.12);
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      m.ball(cream, [1.87 * sin(a), 4.67, 1.87 * cos(a)], 0.34, 0.39, 0.32);
    }
    m.ball(pink, [0.78, 0.45, 0.52], 0.48, 0.51, 0.54);
    m.ball(0x32cfeb, [-0.53, 0.26, 0.41], 0.41, 0.38, 0.43);
  });
}

function groveMoon(m: Model) {
  island(m, 3.14, 2);
  shroom(m, -0.86, -0.72, 1.05, pink);
  shroom(m, 1.32, 0.65, 0.68, violet);
  shroom(m, -1.53, 1.11, 0.4, 0x19bfdb);
  m.star([1.34, 5.55, 0.54], 0.63, 0.34);
}

function robot(m: Model) {
  island(m, 3.22, 2);
  m.local([0, 0.84, 0], [0, -0.18, 0], 1, () => {
    for (const s of [-1, 1]) {
      m.ball(0xa198ed, [0.67 * s, 0.39, 0], 0.62, 0.43, 0.87);
      m.drum(navy, [0.67 * s, 0.98, 0], 0.29, 0.92);
      const y = s === 1 ? 3.49 : 1.57;
      m.rod(navy, [s, 2.5, 0], [2.02 * s, y, 0.29], 0.19);
      m.ball(gold, [s * 1.46, (y + 2.5) / 2, 0.14], 0.32);
      m.ball(mint, [s * 2.02, y, 0.29], 0.46);
    }
    m.ball(sky, [0, 2, 0], 1.35, 1.28, 1.21);
    m.star([0, 2.08, 1.16], 0.61, 0, pink);
    m.local([0, 4.01, 0], [0, 0, -0.18], 1, () => {
      m.drum(navy, [0, 1.57, 0], 0.078, 1.42);
      m.ball(pink, [0, 2.22, 0], 0.35);
      m.ball(snow, [0, 0, 0], 2.19, 1.42, 1.41);
      m.ball(navy, [0, 0, 0.77], 1.87, 1.12, 0.93);
      for (const s of [-1, 1]) {
        m.ball(gold, [s * 2.07, 0, 0], 0.32, 0.76, 0.74);
        m.ball(mint, [s * 0.77, 0.09, 1.65], 0.27, 0.46, 0.13);
        m.ball(pink, [s * 1.12, -0.37, 1.49], 0.22, 0.11, 0.09);
      }
      m.ball(mint, [0, -0.4, 1.62], 0.32, 0.2, 0.099);
      m.box(navy, [0, -0.22, 1.7], [0.66, 0.21, 0.22]);
    });
  });
}

function launch(m: Model) {
  island(m, 5.67, 2);
  m.drum(navy, [0, 1.45, 0], 4.39, 1.3, 3.93);
  m.ring(sky, [0, 1.63, 0], 4.16, 0.14);
  m.drum(0x89a4ff, [0, 2.17, 0], 3.73, 0.28);
  m.drum(navy, [0, 3.26, 0], 1.84, 2, 1.25);
  m.ring(gold, [0, 3.03, 0], 1.69, 0.21);
  m.ball(snow, [0, 8.21, 0], 2.52, 5.96, 2.52);
  m.drum(red, [0, 12.94, 0], 2.42, 3.94, 0.48, [0, 0, 0], 22);
  m.ball(red, [0, 14.88, 0], 0.47);
  m.ring(red, [0, 6.15, 0], 2.34, 0.2);
  for (let i = 0; i < 4; i++)
    m.local([0, 0, 0], [0, (i * PI) / 2, 0], 1, () => {
      m.ring(gold, [0, 9, 2.39], 1.24, 0.25, [0, 0, 0]);
      m.ball(navy, [0, 9, 2.3], 1.22, 1.22, 0.48);
      m.ball(0x38cdee, [0, 9.02, 2.53], 0.94, 0.94, 0.31);
      m.ball(snow, [-0.27, 9.36, 2.81], 0.31, 0.21, 0.09);
      m.cutout(
        red,
        [0, 2.36, -0.23],
        [
          [1.11, 3.04],
          [1.82, 5.23],
          [3.43, 2.92],
          [3.51, 0.05],
          [3.18, 0.05],
          [2.32, 1.85],
          [1.22, 1.85],
        ],
        0.48,
      );
    });
  for (let i = 0; i < 9; i++)
    m.ball(i % 2 ? 0xcec3ff : snow, [cos(i * 2.41) * 4.49, 1.08, sin(i * 2.41) * 4.49], 0.68 + i * 0.043);
}

function observatory(m: Model) {
  island(m, 5.54, 2);
  m.drum(0x684eb4, [0, 2.57, 0], 4.19, 3.49, 3.49);
  for (let i = 0; i < 10; i++)
    m.local([0, 0, 0], [0, (i * TAU) / 10, 0], 1, () => {
      m.ball(navy, [0, 2.71, 3.84], 0.83, 0.71, 0.23);
      m.ball(gold, [0, 2.71, 3.96], 0.62, 0.49, 0.19);
    });
  m.drum(snow, [0, 4.13, 0], 4.22, 0.81, 5.04);
  m.ring(mint, [0, 4.65, 0], 4.93, 0.23);
  m.ball(sky, [0, 4.64, 0], 4.21, 4.29, 4.21);
  m.ring(snow, [0, 4.72, 0], 4.28, 0.19, [0, 0.54, 0]);
  m.ring(snow, [0, 4.72, 0], 4.28, 0.2, [0, -1.04, 0]);
  m.local([0, 7.95, 0], [0.62, 0, -0.66], 1, () => {
    m.drum(navy, [0, 1.91, 0], 1.13, 5.28, 1.69);
    for (const y of [0.86, 3.22, 4.61]) m.drum(gold, [0, y, 0], 1.26 + 0.13 * y, 0.49);
    m.drum(sky, [0, 4.91, 0], 1.52, 0.32);
    m.drum(mint, [0, 5.14, 0], 1.11, 0.17);
  });
  flag(m, -4.1, 6.87, 1, pink);
  shroom(m, -3.05, 2.92, 0.58, pink);
}

function orbit(m: Model) {
  island(m, 4.45, 2);
  m.drum(navy, [0, 1.15, 0], 2.73, 0.61);
  m.ring(sky, [0, 1.56, 0], 2.2, 0.18);
  m.ring(mint, [0, 2.42, 0], 1.34, 0.12);
  m.local([0, 7.52, 0], [0.26, -0.24, 0.39], 1, () => {
    m.ball(0xff526d, [0, 0, 0], 4.22);
    m.drum(0xff9c38, [0, 0.41, 0], 4.35, 1.19, 4.24, [0, 0, 0], 24);
    m.drum(gold, [0, 0.22, 0], 4.39, 0.31, 4.39, [0, 0, 0], 24);
    m.drum(0xff9c38, [0, -2.47, 0], 3.22, 0.92, 3.89, [0, 0, 0], 24);
    m.ring(cream, [0, 0, 0], 5.11, 0.21);
    m.ring(gold, [0, 0, 0], 5.73, 0.32);
    m.ring(0xfb75cf, [0, 0, 0], 6.4, 0.1);
    m.ball(sky, [5.53, 0.16, 1.51], 0.88);
    m.ball(pink, [-5.11, -0.04, 1.1], 0.68);
  });
  m.star([-3.12, 11.74, 1.81], 0.93, 0.43);
  m.star([4.02, 3.64, 1.22], 0.76, -0.29);
}

function saucer(m: Model) {
  m.local([0, 0, 0], [0.17, -0.17, -0.24], 1, () => {
    m.ball(sky, [0, 0.37, 0], 1.79, 1.69, 1.79);
    m.ball(cream, [-0.75, 1.33, 0.99], 0.51, 0.24, 0.35);
    m.ball(violet, [0, 0, 0], 3.25, 0.91, 3.25);
    m.ring(pink, [0, 0, 0], 3.03, 0.29);
    for (let i = 0; i < 12; i++)
      m.ball(i % 2 ? gold : mint, [2.93 * sin((i * TAU) / 12), 0.36, 2.93 * cos((i * TAU) / 12)], 0.25);
    m.ball(mint, [0, -0.72, 0], 1.39, 0.55, 1.39);
  });
}

const models = [
  [beach, hut, lighthouse, pizza, ship, balloon],
  [grove, chalet, barn, arena, goal, blimp],
  [groveMoon, robot, launch, observatory, orbit, saucer],
];

// Kind 5 is airborne. All other models meet the water at y = 0.
export function scenery(zone: number, kind: number): T.Group {
  const m = new Model();
  models[zone][kind](m);
  return m.build();
}
