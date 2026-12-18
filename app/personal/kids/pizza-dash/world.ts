import * as T from "three";
import { scenery } from "./scenery";
import { clamp, zoneAt, zoneLength } from "./run";
import { createProps } from "./props";

const palettes = [
  [0x1294fc, 0xfffee3, 0x06bddb, 0x52ffe3, 0x85ddff],
  [0x408fff, 0xffdee6, 0x4094db, 0x97e9ff, 0xbbebff],
  [0x1d1163, 0xec77fc, 0x362781, 0x9163ef, 0xff91f2],
].map((p) => p.map((c) => new T.Color(c)));
const { sin, cos, PI } = Math;

// A curved centerline expressed in the runner's moving frame. Removing the
// local tangent makes the chase camera naturally look into each bend.
export function track(d: number) {
  const a = d * 0.022,
    b = d * 0.042;
  const origin = 13 * sin(a) + 3 * sin(b);
  const slope = 0.286 * cos(a) + 0.126 * cos(b);
  return (ahead: number) => 13 * sin(a + ahead * 0.022) + 3 * sin(b + ahead * 0.042) - origin - slope * ahead;
}
export const ground = (z: number) => -0.0016 * Math.max(0, z - 20) ** 2;

function paintRoad(zone: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext("2d")!;
  let seed = 777;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const palette = [
    ["#efac65", "#ffbf7c", "#f9b871", "#fdb979", "#ffca81"],
    ["#89e4ff", "#a0eaff", "#adeeff", "#9fe4ff", "#a1eaff"],
    ["#5a56a9", "#5651ac", "#5a55a4", "#514da6", "#524aa0"],
  ][zone];
  c.fillStyle = ["#ac6032", "#509ecc", "#242766"][zone];
  c.fillRect(0, 0, 1024, 1024);
  const height = zone === 0 ? 64 : 128;
  for (let y = 0; y < 1024; y += height) {
    c.fillStyle = palette[Math.floor(rand() * palette.length)];
    c.fillRect(0, y + 2, 1024, height - 3);
    c.fillStyle = "#ffffff55";
    c.fillRect(0, y + 2, 1024, 3);
    for (let i = 0; i < 24; i++) {
      const x = rand() * 1024,
        y0 = y + 6 + (height - 15) * rand();
      c.fillStyle = rand() < 0.5 ? "#7d392612" : "#ffffff23";
      c.beginPath();
      c.ellipse(x, y0, rand() * 127 + 8, rand() * 2.5, zone === 0 ? 0 : -0.13, 0, 2 * PI);
      c.fill();
    }
    for (const x of [48, 976]) {
      c.fillStyle = "#44222b44";
      c.beginPath();
      c.arc(x, y + height * 0.5, 4, 0, PI * 2);
      c.fill();
    }
  }
  for (const x of [356, 668]) {
    c.fillStyle = zone === 2 ? "#98fdff" : "#fffbe6cf";
    for (let y = 0; y < 1024; y += 256) c.fillRect(x - 6, y + 34, 12, 136);
  }
  const shade = c.createLinearGradient(0, 0, 1024, 0);
  for (const [f, v] of [
    [0, 0.5],
    [0.12, 0.07],
    [0.3, 0],
    [0.7, 0],
    [0.88, 0.07],
    [1, 0.5],
  ])
    shade.addColorStop(f, "rgba(49,17,61," + v + ")");
  c.fillStyle = shade;
  c.fillRect(0, 0, 1024, 1024);
  for (const x of [87, 937]) {
    c.fillStyle = ["#fff2bf", "#f9fbff", "#ff7ac4"][zone];
    c.fillRect(x, 0, 6, 1024);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return new T.MeshBasicMaterial({ map: tex });
}

function environment(scene: T.Scene) {
  const tones = palettes[0].map((v) => ({ value: v.clone() }));
  const u = {
    topSky: tones[0],
    horizon: tones[1],
    sea: tones[2],
    foam: tones[3],
    mist: tones[4],
    shift: { value: 0 },
    night: { value: 0 },
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(145, 32, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: u,
      vertexShader: `varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `
      varying vec3 v;
      uniform vec3 topSky,horizon;
      uniform float night;
      float hash(vec2 p){return fract(sin(dot(p,vec2(112.32,43.9)))*42534.3516);}
      void main(){
        vec3 ray=normalize(v);
        float t=smoothstep(-0.07,0.35,ray.y);
        vec3 col=mix(horizon,topSky,pow(t,0.53));
        vec2 xy=ray.xy*58.;
        float star=hash(floor(xy));
        col+=night*step(.91,star)*(1.-smoothstep(.01,.105,length(fract(xy)-.5)));
        float s=length(ray-normalize(vec3(-.46,.165,-1.)));
        col+=vec3(1.,.89,.45)*(1.-night)*(.22/(s*9.+.3)+1.-smoothstep(.045,.047,s));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  sky.renderOrder = -2;
  const water = new T.Mesh(
    new T.PlaneGeometry(400, 300).rotateX(-PI / 2),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
      varying vec3 v;
      uniform float shift;
      uniform vec3 sea,foam,horizon;
      void main(){
        vec2 p=vec2(v.x*1.2,(v.z-shift)*5.);
        float w=sin(p.x+cos(p.y))+sin(p.y*1.58+3.*sin(p.x*.24))+sin(p.y*.72+p.x*.37);
        float f=smoothstep(2.15,2.48,w);
        vec3 col=mix(sea,foam,.16+.068*w+.46*f);
        col+=vec3(.46)*step(2.72,w);
        gl_FragColor=vec4(mix(col,horizon,smoothstep(18.,94.,length(v))),1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  water.position.y = -1.48;
  water.renderOrder = -1;
  const clouds = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 7),
    new T.MeshLambertMaterial({ color: 0xfffcff, fog: false }),
    60,
  );
  const mat = new T.Matrix4();
  for (let i = 0; i < 60; i++) {
    const a = Math.floor(i / 5) * 0.24 - 1.32;
    const r = 4 + 2 * sin(i * 21);
    mat
      .makeScale(r * 1.4, r * 0.69, r)
      .setPosition(91 * sin(a) + ((i % 5) - 2) * 4, 7 + 8 * cos(a * 10) + 3 * sin(i * 17), -91 * cos(a));
    clouds.setMatrixAt(i, mat);
  }
  const fog = (scene.fog = new T.Fog(0x99dfff, 19, 76));
  const light = new T.HemisphereLight(0xfffaff, 0xffdcc3, 1.85);
  const sun = new T.DirectionalLight(0xfff1d7, 2.05);
  sun.position.set(-6, 9, 4);
  const rim = new T.DirectionalLight(0xffefca, 1.55);
  rim.position.set(3, 3, -6);
  const flakes = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }),
    320,
  );
  flakes.frustumCulled = false;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const purple = new T.Color(0x582286);
  scene.add(water, sky, clouds, light, sun, rim, flakes);
  return (distance: number, time: number) => {
    const t = clamp(((distance + 15) % zoneLength) / 30);
    const a = zoneAt(distance - 15),
      b = zoneAt(distance + 15);
    tones.forEach(({ value }, i) => value.copy(palettes[a][i]).lerp(palettes[b][i], t));
    u.shift.value = distance;
    u.night.value = T.MathUtils.lerp(+(a === 2), +(b === 2), t);
    clouds.visible = u.night.value < 0.98;
    clouds.material.color.set(0xfffffe).lerp(purple, u.night.value);
    clouds.position.x = sin(distance * 0.015) * 9;
    const winter = T.MathUtils.lerp(+(a === 1), +(b === 1), t);
    flakes.visible = !reduced && winter > 0;
    if (flakes.visible) {
      flakes.material.opacity = 0.83 * winter;
      for (let i = 0; i < flakes.count; i++) {
        const d = ((i * 19.387 + distance) % 34) - 31;
        const x = 11 * sin(i * 8.32) + cos(time * 1.9 + i);
        const y = 10 - ((i * 1.783 + time * 1.12) % 10);
        const r = (0.025 + 0.017 * sin(i * 24)) * clamp((3 - d) / 3);
        flakes.setMatrixAt(i, mat.makeScale(r, r, r).setPosition(x, y, d));
      }
      flakes.instanceMatrix.needsUpdate = true;
    }
    fog.color.copy(u.mist.value);
  };
}

export function createWorld(scene: T.Scene, props: ReturnType<typeof createProps>) {
  const sky = environment(scene);
  const surface = [0, 1, 2].map(paintRoad);
  const road = Array.from({ length: 11 }, () => {
    const geo = new T.PlaneGeometry(8.4, 9, 1, 9).rotateX(-PI / 2);
    const section = new T.Mesh(geo, surface[0]);
    section.frustumCulled = false;
    const rails = Array.from({ length: 3 }, () => props.rails[0].clone());
    scene.add(section, ...rails);
    return { section, rails };
  });
  const models = Array.from({ length: 18 }, (_, i) => scenery(Math.floor(i / 6), i % 6));
  // No per-frame creation. Recycle each chunk just after it leaves the camera.
  const slots = Array.from({ length: 16 }, () => ({ id: -1, mesh: new T.Group() }));
  function update(distance: number, time: number, curve: ReturnType<typeof track>) {
    sky(distance, time);
    road.forEach(({ section, rails }, i) => {
      const start = (Math.floor(distance / 9) + i - 1) * 9;
      const z = start - distance;
      const zone = zoneAt(start + 4.5);
      const p = section.geometry.attributes.position;
      for (let j = 0; j < 10; j++) {
        const d = z + 9 - j;
        const x = curve(d);
        p.setXYZ(j * 2, x - 4.2, ground(d), -d);
        p.setXYZ(j * 2 + 1, x + 4.2, ground(d), -d);
      }
      p.needsUpdate = true;
      section.material = surface[zone];
      rails.forEach((m, k) => {
        const d = z + 1.5 + k * 3;
        const dx = curve(d + 1) - curve(d);
        m.geometry = props.rails[zone * 2 + Number((start / 3 + k) % 6 === 0)].geometry;
        m.position.set(curve(d), ground(d), -d);
        m.rotation.set(0, -Math.atan(dx), 0);
        m.scale.z = Math.sqrt(1 + dx * dx);
      });
    });
    for (let i = 0; i < slots.length; i++) {
      const seq = Math.floor(distance / 14) + Math.floor(i / 2) - 1;
      const side = i % 2 ? 1 : -1;
      const at = seq * 14 + (side === 1 ? 7 : 0);
      const d = at - distance;
      const slot = slots[(seq * 2 + (i % 2) + slots.length) % slots.length];
      const zone = zoneAt(at);
      const index = (seq * 2 + (i % 2) + 16) % 8;
      const kind = [0, 1, 2, 0, 5, 3, 4, 1][index];
      const id = zone * 6 + kind;
      if (id !== slot.id) {
        scene.remove(slot.mesh);
        slot.mesh = models[id].clone();
        slot.id = id;
        scene.add(slot.mesh);
      }
      const air = kind === 5;
      const offset = air ? 10 : kind < 2 ? 8.9 : 13.4;
      slot.mesh.position.set(
        curve(d) + side * (offset + 1.5 * sin(seq * 73)),
        air ? 9.5 + sin(time * 1.6) : waterLevel(d),
        -d,
      );
      slot.mesh.rotation.y = -side * 0.46 + sin(seq * 59) * 0.23;
      slot.mesh.visible = d < 82 && d > -9;
    }
  }
  return { update, materials: surface, models };
}
function waterLevel(d: number) {
  return -1.54 - clamp((d - 49) / 38) * 4;
}
