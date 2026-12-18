import * as T from "three";
import { Run, clamp, laneWidth, slideTime, boostTime, zoneAt, type Event } from "./run";
import { createHeroes } from "./heroes";
import { createProps } from "./props";
import { createWorld, ground, track } from "./world";

function softTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "white");
  g.addColorStop(0.47, "rgba(255,255,255,.67)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}

function pool<Node extends T.Object3D>(scene: T.Scene, make: () => Node) {
  const nodes: Node[] = [];
  let index = 0;
  return {
    get() {
      if (index === nodes.length) {
        const node = make();
        nodes.push(node);
        scene.add(node);
      }
      const n = nodes[index++];
      n.visible = true;
      return n;
    },
    done() {
      for (let i = index; i < nodes.length; i++) nodes[i].visible = false;
      index = 0;
    },
  };
}

function particles(scene: T.Scene) {
  const count = 140;
  const geo = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), count);
  geo.frustumCulled = false;
  scene.add(geo);
  const buffer = Array.from({ length: count }, () => ({
    x: 0,
    y: 0,
    d: 0,
    vx: 0,
    vy: 0,
    life: 0,
    size: 0,
    color: new T.Color(),
  }));
  const matrix = new T.Matrix4();
  let next = 0,
    last = -1;
  function emit(x: number, y: number, d: number, n: number, colors: number[], power = 1) {
    for (let i = 0; i < n; i++) {
      const p = buffer[next++ % count];
      p.x = x;
      p.y = y;
      p.d = d + Math.random() * 0.5;
      p.life = 0.27 + Math.random() * 0.3;
      p.vx = (Math.random() - 0.5) * 7 * power;
      p.vy = Math.random() * 6 * power;
      p.size = (0.04 + Math.random() * 0.085) * power;
      p.color.set(colors[i % colors.length]);
    }
  }
  const sunny = [0xffffee, 0xffb700, 0xfff464];
  const rainbow = [0xff3355, 0xffea42, 0x2affff, 0xff56fb, 0x64ff43, 0xffffff];
  function update(g: Run, events: Event[]) {
    const dt = clamp(g.time - last, 0, 0.1);
    if (last > g.time) buffer.forEach((p) => (p.life = 0));
    const x = g.x * laneWidth;
    for (const e of events) {
      if (e.type === "coin") emit(x, 1 + g.height, g.distance + 1, 6, sunny, 0.72);
      if (e.type === "slice") emit(x, 1 + g.height, g.distance + 1, 17, sunny);
      if (e.type === "pizza" || e.type === "zone") emit(x, 1, g.distance + 2, 64, rainbow, 2.3);
      if (e.type === "hit" || e.type === "smash")
        emit(x, 0.8, g.distance + 0.3, 22, [0xff8240, 0xffed38, 0xf83245], 1.4);
      if (e.type === "shield" || e.type === "block") emit(x, 1, g.distance + 1, 20, [0x00faff, 0xffffff]);
      if (e.type === "land") emit(x, 0.15, g.distance, 10, [0xfff6d7], 0.65);
    }
    if (dt > 0 && g.boost) emit(x + Math.random() * 1.6 - 0.8, g.height + 0.5, g.distance, 4, rainbow, 1.15);
    if (dt > 0 && !g.jump && Math.floor(g.time * 13) !== Math.floor(last * 13))
      emit(x + (Math.random() - 0.5) * 0.6, 0.08, g.distance, 2, [0xfff3d2], 0.48);
    let shown = 0;
    for (const p of buffer) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vy -= 12 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.d += g.speed * dt * 0.45;
      const s = p.size * clamp(p.life * 5);
      matrix.makeScale(s, s * 1.4, s).setPosition(p.x, p.y, g.distance - p.d);
      geo.setMatrixAt(shown, matrix);
      geo.setColorAt(shown++, p.color);
    }
    geo.count = shown;
    geo.instanceMatrix.needsUpdate = true;
    if (geo.instanceColor) geo.instanceColor.needsUpdate = true;
    last = g.time;
  }
  return update;
}

export function createRenderer(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(54, 1, 0.1, 200);
  const props = createProps();
  const heroes = createHeroes();
  const world = createWorld(scene, props);
  const effects = particles(scene);
  const texture = softTexture();
  const shadowMat = new T.MeshBasicMaterial({
    color: 0x380f22,
    transparent: true,
    map: texture,
    opacity: 0.47,
    depthWrite: false,
  });
  const shadowGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shadows = pool(scene, () => new T.Mesh(shadowGeo, shadowMat));
  const items = pool(scene, () => props.coin.clone());
  const glowMat = new T.SpriteMaterial({
    map: texture,
    blending: T.AdditiveBlending,
    color: 0xffaf29,
    opacity: 0.87,
    transparent: true,
    depthWrite: false,
  });
  const glows = pool(scene, () => new T.Sprite(glowMat));
  const bubble = new T.Mesh(
    new T.SphereGeometry(1.19, 32, 21),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { tint: { value: new T.Color() } },
      vertexShader: `varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform vec3 tint;varying vec3 n;void main(){float rim=pow(1.-abs(normalize(n).z),2.);gl_FragColor=vec4(tint,.05+rim*.93);
    #include <colorspace_fragment>
    }`,
    }),
  );
  scene.add(heroes.boy, heroes.dog, bubble);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let aspect = 1,
    mobile = 0;
  let width = 0,
    height = 0;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    aspect = width / Math.max(1, height);
    mobile = clamp((1.05 - aspect) * 1.85);
    renderer.setPixelRatio(
      Math.min(2, window.devicePixelRatio, Math.sqrt(2250000 / Math.max(1, width * height))),
    );
    renderer.setSize(width, height, false);
    camera.aspect = aspect;
  }
  resize();
  function shadow(x: number, d: number, w: number, l: number) {
    const s = shadows.get();
    s.position.set(x, ground(d) + 0.023, -d);
    s.scale.set(w, 1, l);
  }

  function draw(g: Run, kit: number, events: Event[] = []) {
    if (width !== canvas.clientWidth || height !== canvas.clientHeight) resize();
    const curve = track(g.distance);
    world.update(g.distance, g.time, curve);
    const x = g.x * laneWidth,
      h = g.height;
    const power = clamp(Math.min(g.boost, boostTime - g.boost) * 3);
    const slide = clamp(Math.min(g.slide, slideTime - g.slide) * 10);
    const shake = reduced ? 0 : g.flash * Math.sin(g.time * 53) * 0.083;
    camera.fov = 53 + mobile * 9 + (reduced ? 0 : power * 7);
    camera.position.set(
      x * (0.48 + mobile * 0.29) + shake,
      3.78 + mobile * 0.59 + h * 0.135 + shake,
      6.32 + mobile * 0.57,
    );
    camera.rotation.set(-0.235 - 0.034 * mobile - 0.014 * h, 0, reduced ? 0 : -g.lean * 0.017);
    camera.updateProjectionMatrix();
    heroes.setKit(kit);
    heroes.animate(g.time, g.speed, clamp(h / 1.98), slide, g.lean, g.flash, power);
    heroes.boy.position.set(x - 0.17, h, 0);
    heroes.dog.position.set(x + 0.77, h * 0.89, 0.36 + 0.15 * Math.sin(g.time * 4));
    shadow(x - 0.15, -0.14, 1.57 - h * 0.2, 1.35 - h * 0.17);
    shadow(x + 0.77, -0.43, 1.02 - h * 0.15, 1.35 - h * 0.17);
    bubble.visible = g.shield || g.grace > 0;
    if (bubble.visible) {
      bubble.position.set(x, h + 0.98 - 0.42 * slide, 0);
      bubble.material.uniforms.tint.value.set(g.boost ? 0xffbf17 : g.shield ? 0x16ebff : 0xffeee6);
    }
    for (const item of g.items) {
      const d = item.at - g.distance;
      if (item.gone || d > 71 || d < -4.3) continue;
      const model = items.get();
      const kind = g.boost && item.kind === "slice" ? "coin" : item.kind;
      const zone = zoneAt(item.at);
      const prop = kind === "crate" && zone !== 0 ? (zone === 1 ? props.puck : props.bot) : props[kind];
      model.geometry = prop.geometry;
      model.material = prop.material;
      const pick = kind === "coin" || kind === "shield" || kind === "slice";
      let pos = curve(d) + item.lane * laneWidth;
      if (g.boost && kind === "coin") pos = T.MathUtils.lerp(pos, x, clamp(1 - (d - 2) / 8));
      const y = ground(d) + item.y;
      model.position.set(pos, y, -d);
      model.scale.setScalar(pick ? 1 + clamp(d / 24) * 0.36 : 1);
      model.rotation.set(0, 0, 0);
      if (pick) {
        const phase = g.time * 4.2 + item.at * 0.21;
        model.rotation.set(
          -0.21,
          Math.sin(phase) * (kind === "coin" ? 1.04 : 0.37),
          0.15 * Math.sin(phase * 1.1),
        );
        model.position.y += Math.sin(phase) * 0.075;
        if (kind !== "coin") {
          const glow = glows.get();
          glow.scale.setScalar(2.52);
          glow.position.set(pos, y, -d - 0.22);
        }
        if (d < 18) shadow(pos, d, 0.96, 0.69);
      } else {
        if (prop === props.bot && !reduced) {
          model.position.y += 0.14 + Math.sin(g.time * 4 + item.lane) * 0.13;
          model.rotation.z = Math.sin(g.time * 3 + item.lane) * 0.046;
        }
        if (d < -0.85 && kind === "slide") model.visible = false;
        if (d < 21) shadow(pos, d, kind === "crate" ? 3.1 : 10, kind === "crate" ? 2.93 : 1.4);
      }
    }
    items.done();
    shadows.done();
    glows.done();
    effects(g, events);
    renderer.render(scene, camera);
  }

  function dispose() {
    const materials = new Set<T.Material>([shadowMat, glowMat, ...world.materials]);
    const geometries = new Set<T.BufferGeometry>([shadowGeo]);
    for (const root of [scene, ...world.models, ...Object.values(props).flat()]) {
      root.traverse((obj) => {
        if (obj instanceof T.InstancedMesh) obj.dispose();
        if (obj instanceof T.Mesh || obj instanceof T.Sprite) {
          geometries.add(obj.geometry);
          for (const mat of [obj.material].flat()) materials.add(mat);
        }
      });
    }
    for (const geo of geometries) geo.dispose();
    for (const material of materials) {
      if ("map" in material && material.map instanceof T.Texture) material.map.dispose();
      material.dispose();
    }
    renderer.dispose();
  }
  return { draw, dispose };
}
