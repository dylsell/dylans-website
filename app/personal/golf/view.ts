import * as T from "three";
import { createGolfer } from "./golfer";
import { type PlayerId, players } from "./players";
import { addScenery } from "./scenery";
import { addGround } from "./ground";
import { type Hole, type Point, clamp, smooth, tees, distance, lerp } from "./terrain";
import { clubs, type Shot, type Setup, type Sample, type Wind } from "./shots";

export type ViewFrame = {
  start: Point;
  setup: Setup;
  preview: Shot;
  scout: boolean;
  wind: Wind;
  clock: number;
  phase: number;
  flight?: Shot;
  elapsed: number;
  grid: boolean;
  quiet: boolean;
};
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export function sampleAt(shot: Shot, t: number): Sample {
  const path = shot.samples;
  let low = 0,
    high = path.length - 1;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (path[mid].t <= t) low = mid;
    else high = mid;
  }
  const a = path[low],
    b = path[high],
    f = clamp((t - a.t) / Math.max(1e-6, b.t - a.t), 0, 1);
  return { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f), h: lerp(a.h, b.h, f), t };
}
export function release(root: T.Object3D) {
  const textures = new Set<T.Texture>(),
    materials = new Set<T.Material>(),
    geos = new Set<T.BufferGeometry>();
  root.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points) {
      geos.add(o.geometry);
      if (o instanceof T.InstancedMesh) o.dispose();
      for (const m of [o.material].flat()) materials.add(m);
    }
  });
  for (const m of materials) {
    for (const v of Object.values(m)) if (v instanceof T.Texture) textures.add(v);
    if (m instanceof T.ShaderMaterial)
      for (const u of Object.values(m.uniforms)) if (u.value instanceof T.Texture) textures.add(u.value);
    m.dispose();
  }
  for (const t of textures) t.dispose();
  for (const g of geos) g.dispose();
}

export function createView(
  canvas: HTMLCanvasElement,
  renderer: T.WebGLRenderer,
  hole: Hole,
  player: PlayerId,
) {
  const scene = new T.Scene(),
    root = new T.Group(),
    camera = new T.PerspectiveCamera(39, 1, 0.04, 2400);
  scene.fog = new T.Fog(0xc1d6df, 350, 1100);
  scene.background = new T.Color(0xbcd5e0);
  scene.add(root);
  const light = new T.DirectionalLight(0xfff4dd, 2.18);
  light.castShadow = true;
  Object.assign(light.shadow.camera, { left: -3, right: 3, bottom: -3, top: 3, near: 0.5, far: 15 });
  light.shadow.mapSize.set(512, 512);
  light.shadow.bias = -0.00075;
  light.shadow.normalBias = 0.008;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  root.add(new T.HemisphereLight(0xeaf6ff, 0xd5daac, 1.76), light, light.target);
  const { field, u } = addGround(root, hole);
  const shadow = new T.Mesh(
    field.geometry,
    new T.ShadowMaterial({
      color: 0x071e24,
      opacity: 0.48,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetUnits: -1,
      polygonOffsetFactor: -1,
    }),
  );
  shadow.receiveShadow = true;
  root.add(shadow);
  addScenery(root, hole);
  const golfer = createGolfer(player);
  const build = players[player].inches / 70;
  root.add(golfer.root);
  const marker = new T.MeshStandardMaterial({ color: tees[hole.teeBox].color, roughness: 0.25 });
  for (const side of [-1, 1]) {
    const post = new T.Mesh(new T.CylinderGeometry(0.087, 0.1, 0.18, 24), marker);
    post.position.set(
      hole.tee.x + 3.25 * side * Math.cos(hole.teeAngle),
      0.09,
      -hole.tee.y + 3.25 * side * Math.sin(hole.teeAngle),
    );
    post.castShadow = true;
    root.add(post);
  }
  const ground = (p: Point, lift = 0) => vec(p.x, hole.height(p.x, p.y) + lift, -p.y);
  const ball = new T.Mesh(
    new T.SphereGeometry(1, 22, 14),
    new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0x737573 }),
  );
  const shade = new T.Mesh(
    new T.CircleGeometry(1, 24),
    new T.MeshBasicMaterial({
      color: 0x112019,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetUnits: -1,
      polygonOffsetFactor: -1,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  root.add(ball, shade);
  const pin = new T.Group(),
    pole = new T.Mesh(
      new T.CylinderGeometry(0.011, 0.014, 2.47, 10),
      new T.MeshBasicMaterial({ color: 0xfffbee }),
    );
  pole.position.y = 1.225;
  pin.position.copy(ground(hole.pin));
  pin.add(pole);
  for (let i = 0; i < 4; i++) {
    const band = new T.Mesh(
      new T.CylinderGeometry(0.014, 0.015, 0.29, 10),
      new T.MeshBasicMaterial({ color: 0x222823 }),
    );
    band.position.y = 0.145 + i * 0.585;
    pin.add(band);
  }
  const cloth = new T.PlaneGeometry(0.68, 0.44, 12, 4);
  cloth.translate(0.34, 0, 0);
  const flag = new T.Mesh(
    cloth,
    new T.MeshStandardMaterial({ color: 0xe83820, emissive: 0x741408, side: T.DoubleSide }),
  );
  flag.position.y = 2.23;
  pin.add(flag);
  root.add(pin);
  // World-space ribbon with a fixed apparent stroke width.
  const line = new T.BufferGeometry(),
    points = new T.BufferAttribute(new Float32Array(162 * 3), 3);
  const faces = [],
    colors = [];
  for (let i = 0; i <= 80; i++) {
    const j = 2 * i;
    if (i) faces.push(j - 2, j - 1, j, j, j - 1, j + 1);
    for (let k = 0; k < 2; k++) colors.push(1, 0.75 + i / 320, 0.28 + i / 116, (i / 80) ** 0.68);
  }
  line.setAttribute("position", points);
  line.setAttribute("color", new T.Float32BufferAttribute(colors, 4));
  line.setIndex(faces);
  const trail = new T.Mesh(
    line,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  trail.frustumCulled = false;
  root.add(trail);
  const dots = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 5),
    new T.MeshBasicMaterial({ color: 0xfff5c4, transparent: true, opacity: 0.85 }),
    50,
  );
  dots.frustumCulled = false;
  root.add(dots);
  const landing = new T.Mesh(
    new T.RingGeometry(0.87, 1, 64),
    new T.MeshBasicMaterial({
      color: 0xffeb9a,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthTest: false,
    }),
  );
  landing.rotation.x = -Math.PI / 2;
  landing.renderOrder = 5;
  root.add(landing);
  let width = 0,
    height = 0,
    oldTime = 0,
    scoutBlend = 0;
  const ray = new T.Raycaster();
  function target(x: number, y: number) {
    ray.setFromCamera(new T.Vector2((2 * x) / width - 1, 1 - (2 * y) / height), camera);
    const p = ray.intersectObject(field, false)[0]?.point;
    return p ? { x: p.x, y: -p.z } : null;
  }
  function draw({
    start,
    setup,
    preview,
    scout,
    wind,
    clock,
    phase,
    flight,
    elapsed,
    grid,
    quiet,
  }: ViewFrame) {
    if (width !== canvas.clientWidth || height !== canvas.clientHeight) {
      width = canvas.clientWidth || 1;
      height = canvas.clientHeight || 1;
      renderer.setPixelRatio(
        Math.min(1.75, window.devicePixelRatio, Math.sqrt(2350000 / (width * height))),
      );
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.fov = width < 600 ? 49 : height < 540 ? 51 : 40;
      camera.updateProjectionMatrix();
    }
    const dt = clamp(clock - oldTime, 0, 0.12);
    oldTime = clock;
    const putt = setup.club === 13;
    const path = flight || preview,
      sample = sampleAt(path, elapsed);
    const airborne = !!flight && elapsed > 0;
    const end = path.samples.at(-1)!.t;
    const t = quiet ? 0 : clock;
    const axis = vec(Math.sin(setup.aim), 0, -Math.cos(setup.aim)),
      right = vec(-axis.z, 0, axis.x);
    const origin = ground(start),
      coord = vec(sample.x, sample.h, -sample.y);
    const aimSpot = putt ? preview.end : preview.landing;
    const aimPos = ground(aimSpot, 0.09);
    const far = distance(start, hole.pin);
    const mobile = width < 600;
    const narrow = clamp((0.52 - camera.aspect) * 3, 0, 0.58);
    // Leave room for the tallest golfer, especially in portrait and on the green.
    // Keep most of the distance fixed so the players still read at different sizes.
    const back =
      (putt ? 3.92 + narrow : mobile ? 5 + narrow : 5.15) *
      (1 + (build - 1) * (putt || mobile ? 0.64 : 0.25));
    const pos = origin
      .clone()
      .addScaledVector(axis, -back)
      .addScaledVector(right, mobile ? -0.35 * build : 0.32);
    pos.y = Math.max(
      origin.y + (putt ? 1.66 : 1.44) * (1 + 0.52 * (build - 1)),
      hole.height(pos.x, -pos.z) + 1.04,
    );
    const look = origin
      .clone()
      .addScaledVector(right, mobile ? -0.35 * build : 0)
      .addScaledVector(axis, putt ? 2.5 : 6);
    look.y = origin.y + (putt ? -0.12 : mobile ? -0.35 : 0.37);
    if (!putt)
      look.y += clamp(((aimPos.y - origin.y) * 9) / Math.max(25, distance(aimSpot, start)), -0.56, 0.65);
    // Keep the ball above the swing controls, even on uphill shots.
    const pitch = Math.atan2(pos.y - origin.y, back);
    const room = clamp((height - (width <= 760 ? 210 : 203)) / height - 0.5, 0.08, 0.215);
    const visiblePitch = pitch - Math.atan(2 * room * Math.tan((camera.fov * Math.PI) / 360));
    look.y = Math.min(look.y, pos.y - (back + (putt ? 2.5 : 6)) * Math.tan(visiblePitch));
    if (airborne) {
      // Hold the broadcast camera through impact. Blend into a chase, then
      // close up behind the ball as it runs out toward the cup.
      const follow = smooth((elapsed - (putt ? 0.02 : 0.39)) / (putt ? 0.9 : 1.24));
      const scale = clamp(path.carry / 90, 0.16, 1);
      const high = smooth((end - elapsed) / 4.6) * scale;
      const back = putt ? 2.8 : 4.1 + high * 19;
      const followPos = coord
        .clone()
        .addScaledVector(axis, -back)
        .addScaledVector(right, putt ? 0.36 : 1.34 + high * 4);
      followPos.y = Math.max(
        coord.y + (putt ? 1.38 : 2.7 + high * 8),
        hole.height(followPos.x, -followPos.z) + 2,
      );
      const track = coord.clone().addScaledVector(axis, putt ? 0.42 : 0.6 + high * 2);
      track.y += putt ? 0.02 : 0.27 + high * 1.1;
      pos.lerp(followPos, follow);
      // Blend viewing directions instead of distances at the camera cut.
      const pre = look.clone().sub(pos).normalize();
      const toward = track.clone().sub(pos).normalize();
      look.copy(pos).add(pre.lerp(toward, smooth(elapsed / (putt ? 0.8 : 0.62))));
    }
    scoutBlend = clamp(scoutBlend + dt * (scout && !flight ? 1 : -1) * (quiet ? 200 : 3), 0, 1);
    if (scoutBlend) {
      const focus = putt ? ground(hole.pin) : aimPos.clone();
      const rise = putt ? Math.min(19, far * 0.78 + 4) : clamp(distance(start, aimSpot) * 0.33, 24, 86);
      const above = focus.clone().addScaledVector(axis, -rise * 0.74);
      above.y += rise;
      pos.lerp(above, smooth(scoutBlend));
      look.lerp(focus, smooth(scoutBlend));
    }
    camera.position.copy(pos);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    const base = coord.distanceTo(pos);
    ball.position.copy(coord);
    ball.scale.setScalar(Math.max(0.026, base * 0.0044));
    ball.visible = !(airborne && elapsed >= end && path.holed);
    shade.visible = ball.visible;
    shade.position.copy(ground(sample, 0.005));
    shade.scale.setScalar(Math.max(0.042, base * 0.005));
    golfer.root.position.copy(origin);
    golfer.root.rotation.y = -setup.aim;
    golfer.root.visible = (!airborne || elapsed < 0.86) && scoutBlend < 0.48;
    shadow.visible = golfer.root.visible;
    light.position.copy(origin).add(vec(-4.2, 4.8, -1.5));
    light.target.position.copy(origin);
    if (golfer.root.visible) golfer.pose(phase, setup.power, putt, clubs[setup.club].name, t);
    pin.visible = !(putt && (airborne || far < 2.4));
    const size = clamp(pin.position.distanceTo(pos) / 68, 1, 3.3);
    pin.scale.set(size, 1, size);
    flag.rotation.y = Math.atan2(wind.y, wind.x) + Math.sin(t) * 0.14;
    const fabric = cloth.attributes.position;
    for (let i = 0; i < fabric.count; i++) {
      const x = fabric.getX(i);
      fabric.setZ(i, 0.16 * x * Math.sin(11 * x - 5 * t + fabric.getY(i)));
    }
    fabric.needsUpdate = true;
    trail.visible = airborne && elapsed < end;
    if (trail.visible) {
      const span = putt ? 1.2 : 2.7;
      for (let i = 0; i <= 80; i++) {
        const p = sampleAt(path, Math.max(0, elapsed - (1 - i / 80) * span));
        const at = vec(p.x, p.h, -p.y),
          w = at.distanceTo(pos) * 0.0018;
        points.setXYZ(i * 2, at.x - w * right.x, at.y, at.z - w * right.z);
        points.setXYZ(i * 2 + 1, at.x + w * right.x, at.y, at.z + w * right.z);
      }
      points.needsUpdate = true;
    }
    dots.visible = !flight && (putt || scout || grid);
    if (dots.visible) {
      const steps = scout && !putt ? 50 : putt ? 15 : 10;
      dots.count = steps;
      for (let i = 0; i < steps; i++) {
        const s = sampleAt(
          path,
          ((i + 1) / steps) * (putt ? Math.min(end * 0.56, 1.6) : scout ? end : Math.min(end * 0.4, 0.39)),
        );
        const dot = vec(s.x, s.h, -s.y),
          r = dot.distanceTo(pos) * (putt ? 0.0018 : 0.0021);
        dots.setMatrixAt(i, new T.Matrix4().makeScale(r, r, r).setPosition(dot));
      }
      dots.instanceMatrix.needsUpdate = true;
    }
    landing.visible = !flight && !putt;
    landing.position.copy(aimPos);
    landing.scale.setScalar(Math.max(0.28, aimPos.distanceTo(pos) * 0.023));
    u.grid.value = putt && grid ? 1 : 0;
    u.clock.value = t;
    renderer.render(scene, camera);
    const project = (p: T.Vector3) => {
      const screen = p.clone().project(camera);
      return {
        x: ((screen.x + 1) * width) / 2,
        y: ((1 - screen.y) * height) / 2,
        visible: screen.z < 1 && screen.z > 0,
      };
    };
    return { pin: project(ground(hole.pin, 2.52)), spot: project(aimPos), sample };
  }
  function dispose() {
    release(root);
    light.shadow.dispose();
    scene.clear();
  }
  return { draw, dispose, target };
}
