import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { laneWidth } from "./run";

// Bake the painted pieces of a prop together once. Every copy in the level
// shares its geometry and material, including the markings on the front.
class Prop {
  private pieces: T.BufferGeometry[] = [];
  add(shape: T.BufferGeometry, color: number, x = 0, y = 0, z = 0, angle = 0) {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    geo.rotateZ(angle).translate(x, y, z);
    const tint = new T.Color(color);
    const arr = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < arr.length; i += 3) tint.toArray(arr, i);
    geo.setAttribute("color", new T.BufferAttribute(arr, 3));
    geo.deleteAttribute("uv");
    this.pieces.push(geo);
  }
  box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, a = 0, r = 0) {
    this.add(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z, a);
  }
  disc(c: number, x: number, y: number, z: number, r: number, d: number) {
    this.add(new T.CylinderGeometry(r, r, d, 20).rotateX(Math.PI / 2), c, x, y, z);
  }
  done(shiny = false) {
    const geo = mergeGeometries(this.pieces);
    this.pieces.forEach((p) => p.dispose());
    return new T.Mesh(
      geo,
      new T.MeshPhongMaterial({
        vertexColors: true,
        specular: shiny ? 0x998568 : 0x222222,
        shininess: shiny ? 26 : 12,
      }),
    );
  }
}
const cream = 0xfff9d9,
  gold = 0xffbd09,
  red = 0xf3242b,
  blue = 0x0666cf,
  dark = 0x392643;
const sides = [-1, 1];

function crate() {
  const p = new Prop();
  p.box(0x843726, 0, 1.18, 0, 2.18, 2.36, 1.62, 0, 0.13);
  for (let j = 0; j < 5; j++) p.box(j % 2 ? 0xc3642b : 0xd97832, 0, 0.36 + j * 0.41, 0.8, 1.97, 0.37, 0.08);
  for (const s of sides) {
    p.box(0xf99740, s * 0.976, 1.18, 0.82, 0.23, 2.29, 0.18, 0, 0.045);
    p.box(0xffb752, 0, 1.18 + s * 1.04, 0.83, 2.14, 0.23, 0.18, 0, 0.045);
    p.box(0xffa852, 0, 1.18, 0.87, 2.58, 0.22, 0.12, s * 0.81);
    for (const j of sides) {
      p.box(0xffa149, 0, 1.18 + s * 1.05, j * 0.72, 2.09, 0.22, 0.21);
      p.disc(dark, s * 0.967, 1.18 + j * 1.04, 0.936, 0.056, 0.02);
    }
    p.box(0xea8033, s * 1.09, 1.18, 0, 0.07, 0.18, 1.52);
  }
  warning(p);
  return p.done();
}

function warning(p: Prop, y = 1.18) {
  p.box(cream, 0, y, 0.98, 1.12, 1.12, 0.12, Math.PI / 4, 0.1);
  p.box(red, 0, y, 1.05, 0.965, 0.965, 0.1, Math.PI / 4, 0.1);
  p.box(cream, 0, y, 1.12, 0.83, 0.22, 0.045, 0, 0.05);
}

function puck() {
  const p = new Prop();
  const rubber = 0x151930;
  const ice = 0xe3fbff;
  // Rounded rubber edges and a double stripe on each of the three pucks.
  const profile = [
    [0, -0.39],
    [0.95, -0.39],
    [1.04, -0.36],
    [1.08, -0.29],
    [1.08, 0.29],
    [1.04, 0.36],
    [0.95, 0.39],
    [0, 0.39],
  ].map(([x, y]) => new T.Vector2(x, y));
  for (let i = 0; i < 3; i++) {
    const x = i === 1 ? 0.065 : -0.035;
    const y = 0.39 + i * 0.78;
    p.add(new T.LatheGeometry(profile, 24).scale(1, 1, 0.86), rubber, x, y);
    for (const [offset, height, color] of [
      [0, 0.16, 0x007bff],
      [-0.115, 0.07, ice],
      [0.115, 0.07, ice],
    ]) {
      p.add(new T.CylinderGeometry(1.09, 1.09, height, 24, 1, true).scale(1, 1, 0.86), color, x, y + offset);
    }
  }
  // Paw crest on top, visible from the high chase camera.
  p.add(new T.TorusGeometry(0.67, 0.032, 5, 24).rotateX(Math.PI / 2), blue, -0.035, 2.34);
  p.add(new T.SphereGeometry(1, 12, 6).scale(0.25, 0.025, 0.18), ice, -0.035, 2.344, 0.14);
  for (const s of sides) {
    p.add(new T.CylinderGeometry(0.12, 0.12, 0.018, 10), ice, -0.035 + s * 0.15, 2.345, -0.24);
    p.add(new T.CylinderGeometry(0.1, 0.1, 0.018, 10), ice, -0.035 + s * 0.37, 2.345, -0.04);
  }
  warning(p);
  return p.done();
}

function bot() {
  const p = new Prop();
  const purple = 0x883dff,
    plum = 0x442287,
    visor = 0x121337,
    cyan = 0x44fffc;
  p.box(plum, 0, 0.85, 0, 1.75, 1.12, 1.52, 0, 0.24);
  p.box(purple, 0, 0.91, 0.25, 1.64, 1.11, 1.26, 0, 0.22);
  p.box(0xbe8dff, 0, 1.79, 0, 2.01, 1.03, 1.63, 0, 0.26);
  p.box(plum, 0, 1.8, 0.68, 1.88, 0.86, 0.42, 0, 0.19);
  p.box(visor, 0, 1.8, 0.81, 1.78, 0.73, 0.24, 0, 0.115);
  for (const s of sides) {
    p.box(cyan, s * 0.418, 1.84, 0.943, 0.17, 0.33, 0.05, 0, 0.025);
    p.box(cream, s * 0.418, 1.93, 0.969, 0.106, 0.105, 0.012);
    p.box(0xff4697, s * 0.68, 1.65, 0.94, 0.17, 0.06, 0.04);
    p.box(purple, s * 1.014, 1.77, 0, 0.26, 0.65, 0.76, 0, 0.105);
    p.disc(gold, s * 1.014, 1.77, 0.386, 0.095, 0.045);
    p.box(plum, s * 0.94, 0.82, 0.14, 0.39, 0.61, 0.9, -s * 0.12, 0.125);
    p.box(cyan, s * 0.94, 0.81, 0.59, 0.195, 0.095, 0.032, -s * 0.12);
    p.add(new T.CylinderGeometry(0.29, 0.34, 0.24, 12), visor, s * 0.49, 0.32);
    p.add(new T.CylinderGeometry(0.26, 0.21, 0.13, 12), cyan, s * 0.49, 0.146);
  }
  warning(p, 0.9);
  return p.done();
}

function gate(low: boolean) {
  const p = new Prop();
  const main = low ? red : blue;
  const y = low ? 0.58 : 2.14;
  const h = low ? 0.66 : 1.55;
  for (const s of sides) {
    const x = s * 3.8;
    p.box(dark, x, y / 2, 0, 0.28, y + 0.5, 0.48);
    p.box(main, x, 0.25, 0, 0.47, 0.5, 0.67, 0, 0.065);
    p.box(gold, x, y + h / 2 + 0.1, 0, 0.26, 0.28, 0.27, 0, 0.095);
  }
  p.box(dark, 0, y, 0, 7.96, h + 0.16, 0.54, 0, 0.08);
  p.box(main, 0, y, 0.21, 7.86, h, 0.29, 0, 0.08);
  for (let i = -7; i <= 7; i++) {
    if (i % 5 === 0) continue;
    p.box(cream, i * 0.505, y, 0.36, 0.23, h * 0.86, 0.025, -0.35);
  }
  for (let i = -1; i <= 1; i++) {
    const x = i * laneWidth;
    p.box(dark, x, y, 0.4, 1.16, h + 0.14, 0.08, 0, 0.075);
    for (const s of sides) {
      p.box(0xffec58, x + s * 0.175, y, 0.47, 0.51, 0.17, 0.09, (low ? -1 : 1) * s * 0.65, 0.03);
      if (!low) p.box(0xfff8dc, x + s * 0.175, y + 0.43, 0.47, 0.51, 0.17, 0.09, s * 0.65, 0.03);
    }
  }
  return p.done();
}

function coin() {
  const p = new Prop();
  p.disc(0xff9811, 0, 0, 0, 0.365, 0.128);
  p.disc(0xffdb24, 0, 0, 0.06, 0.355, 0.04);
  p.disc(0xffa000, 0, 0, 0.085, 0.285, 0.025);
  p.add(new T.TorusGeometry(0.32, 0.027, 5, 24), 0xffef66, 0, 0, 0.087);
  p.add(new T.SphereGeometry(1, 10, 6).scale(0.149, 0.109, 0.034), 0xfff27c, 0, -0.074, 0.11);
  for (const s of sides) {
    p.disc(0xfff686, s * 0.066, 0.118, 0.117, 0.055, 0.025);
    p.disc(0xfff686, s * 0.176, 0.036, 0.117, 0.046, 0.025);
  }
  return p.done(true);
}

function pizza() {
  const p = new Prop();
  const shape = new T.Shape();
  shape.moveTo(0, -0.65);
  shape.lineTo(0.55, 0.4);
  shape.quadraticCurveTo(0, 0.59, -0.55, 0.4);
  shape.closePath();
  for (const layer of [0, 1]) {
    p.add(
      new T.ExtrudeGeometry(shape, { depth: 0.088, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }),
      layer ? 0xffd233 : 0xef7c13,
      0,
      0,
      (layer - 1) * 0.128,
    );
  }
  const curve = new T.QuadraticBezierCurve3(
    new T.Vector3(-0.51, 0.37, 0.09),
    new T.Vector3(0, 0.59, 0.09),
    new T.Vector3(0.51, 0.37, 0.09),
  );
  p.add(new T.TubeGeometry(curve, 10, 0.115, 8), 0xff9935);
  for (const s of sides) p.add(new T.SphereGeometry(0.114, 10, 6), 0xff9c2a, s * 0.51, 0.37, 0.09);
  for (const [x, y, r] of [
    [0, -0.24, 0.106],
    [0.195, 0.149, 0.133],
    [-0.174, 0.166, 0.134],
  ]) {
    p.disc(0xc02b13, x, y, 0.121, r, 0.034);
    p.disc(0xff3a23, x, y, 0.149, r * 0.9, 0.021);
    p.disc(0xff8c44, x - 0.025, y + 0.024, 0.161, 0.021, 0.008);
  }
  return p.done();
}

function shield() {
  const p = new Prop();
  const s = new T.Shape();
  s.moveTo(0, -0.61);
  s.quadraticCurveTo(0.53, -0.38, 0.53, 0.32);
  s.lineTo(0, 0.56);
  s.lineTo(-0.53, 0.32);
  s.quadraticCurveTo(-0.53, -0.38, 0, -0.61);
  for (const i of [0, 1])
    p.add(
      new T.ExtrudeGeometry(s, { depth: 0.1, bevelThickness: 0.04, bevelSize: 0.035 }),
      i ? 0x008af9 : 0x80fcff,
      0,
      0,
      i * 0.14,
    );
  p.box(cream, 0, 0, 0.3, 0.16, 0.65, 0.06, -0.63, 0.05);
  return p.done(true);
}

function piers(zone: number, flag: boolean) {
  const p = new Prop();
  const base = [0x975034, 0x197bd6, 0x372377][zone],
    trim = [0xffd78a, 0xebffff, 0xff4ca2][zone];
  for (const s of sides) {
    const x = 4.2 * s;
    p.box(base, x, -0.23, 0, 0.32, 2.55, 0.34);
    p.box(trim, x, 1, 0, 0.4, 0.175, 0.42);
    p.box(trim, x, 0.71, 0, 0.355, 0.1, 0.38);
    p.box(base, x, 0.17, 0, 0.39, 0.19, 0.44);
    p.box(zone === 2 ? 0x49fcf2 : trim, x, 0.63, 0, 0.09, 0.1, 3.06);
    p.box(base, x, 0.13, 0, 0.24, 0.27, 3.06);
    p.box(trim, x, 0.274, 0, 0.26, 0.048, 3.06);
    if (flag) {
      p.box(dark, x, 1.66, 0, 0.068, 1.4, 0.068);
      const f = new T.Shape();
      f.moveTo(0, 0);
      f.lineTo(s * 0.98, -0.31);
      f.lineTo(0, -0.64);
      f.closePath();
      p.add(new T.ShapeGeometry(f), s > 0 ? red : gold, x, 2.31, 0);
      p.add(new T.ShapeGeometry(f).rotateY(Math.PI), s > 0 ? gold : red, x, 2.31, 0);
      p.add(new T.SphereGeometry(0.095, 8, 5), gold, x, 2.38, 0);
    }
  }
  return p.done();
}

export function createProps() {
  return {
    coin: coin(),
    slice: pizza(),
    shield: shield(),
    crate: crate(),
    puck: puck(),
    bot: bot(),
    jump: gate(true),
    slide: gate(false),
    rails: [0, 1, 2].flatMap((zone) => [piers(zone, false), piers(zone, true)]),
  };
}
