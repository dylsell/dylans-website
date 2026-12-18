import * as THREE from "three";
import type { Hole } from "./terrain";

// Original, offline procedural textures. The sky stores cloud density, sunlight
// through the cloud volume and high cirrus in separate channels. The mountains
// are layered fractal relief. The tree atlas is rendered from branching trunks
// and individual leaf clusters, with self-shadowing baked from the afternoon sun.
const loader = new THREE.TextureLoader();
const skyTexture = (name: string) => {
  const t = loader.load("/baker/" + name + ".webp");
  t.wrapS = THREE.RepeatWrapping;
  return t;
};

function addSky(root: THREE.Group, hole: Hole) {
  const clouds = skyTexture("clouds"),
    hills = skyTexture("ridges");
  hills.colorSpace = THREE.SRGBColorSpace;
  const uniforms = {
    clouds: { value: clouds },
    hills: { value: hills },
    bearing: { value: (hole.index * 0.381966) % 1 },
    drift: { value: 0 },
  };
  const sky = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
    uniforms,
    vertexShader: `
      varying vec3 direction;
      void main(){
        direction=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
      }
    `,
    fragmentShader: `
      varying vec3 direction;
      uniform sampler2D clouds;
      uniform sampler2D hills;
      uniform float bearing;
      uniform float drift;
      void main(){
        vec3 ray=normalize(direction);
        float elevation=asin(clamp(ray.y,-1.,1.));
        float u=.5+atan(ray.x,-ray.z)/6.2831853;
        float h=max(ray.y,0.);
        vec3 sun=normalize(vec3(-.7,.8,-.25));
        float glare=max(dot(ray,sun),0.);
        vec3 haze=vec3(.62,.756,.839);
        vec3 air=mix(haze,vec3(.1,.363,.687),1.-exp(-h*4.4));
        air=mix(air,vec3(.026,.155,.4),smoothstep(.31,1.,h));
        air+=vec3(1.,.89,.7)*(.27*pow(glare,6.)+.38*pow(glare,42.));
        vec3 cloud=texture2D(clouds,vec2(u+drift+bearing*.87,max(0.,elevation)*.727565)).rgb;
        cloud*=1.-smoothstep(1.16,1.366,elevation);
        air=mix(air,vec3(1.),cloud.b);
        vec3 shade=mix(vec3(.389,.513,.637),vec3(.62,.701,.76),pow(glare,7.));
        air=mix(air,shade,cloud.r)+cloud.g*(vec3(1.03,1.018,.979)-shade);
        air+=vec3(1.,.923,.79)*(1.-cloud.r*.93)*
          (.57*pow(glare,370.)+1.48*smoothstep(.99986,.999995,glare));
        float v=1.+(elevation+cameraPosition.y*.00045-.297)*2.716244;
        vec4 ridge=texture2D(hills,vec2(u+bearing,v));
        gl_FragColor=vec4(mix(air,ridge.rgb,ridge.a),1.);
        #include <colorspace_fragment>
      }
    `,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 40, 20), sky);
  dome.frustumCulled = false;
  dome.renderOrder = -100;
  const quiet = window.matchMedia("(prefers-reduced-motion: reduce)");
  dome.onBeforeRender = () => {
    uniforms.drift.value = quiet.matches ? 0 : performance.now() * 0.00000087;
  };
  root.add(dome);
}

// Bridge the measured terrain boundary to the distant forest in elevated views.
function addOutskirts(root: THREE.Group, hole: Hole, random: () => number) {
  const edgeX = 180,
    near = -72,
    far = hole.length + 95;
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const color = new THREE.Color();
  const outer = new THREE.Color("#e6f1ff"),
    inner = new THREE.Color("#acb19a");
  const uvs: number[] = [];
  const canopy = skyTexture("canopy");
  canopy.wrapT = THREE.RepeatWrapping;
  canopy.colorSpace = THREE.SRGBColorSpace;
  const sides = [
    [edgeX, near, edgeX, far],
    [edgeX, far, -edgeX, far],
    [-edgeX, far, -edgeX, near],
    [-edgeX, near, edgeX, near],
  ];
  for (const [x0, y0, x1, y1] of sides) {
    const count = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4);
    for (let i = 0; i <= count; i++) {
      const x = x0 + ((x1 - x0) * i) / count,
        y = y0 + ((y1 - y0) * i) / count;
      const dx = x / edgeX,
        dy = ((y - (near + far) * 0.5) * 2) / (far - near);
      const base = hole.height(x, y);
      for (let j = 0; j <= 14; j++) {
        const d = j * j * 2.8,
          px = x + d * dx,
          py = y + d * dy;
        const fade = 1 - Math.exp(-d * 0.011);
        const rise =
          4 + 6 * Math.sin(px * 0.04) * Math.cos(py * 0.036) + 8 * Math.cos(py * 0.019 + px * 0.02);
        const h = base * (1 - fade) + (rise + 1.9 * Math.cos(px * 1.71 + py * 0.43)) * fade;
        const k = vertices.length / 3;
        vertices.push(px, h - 0.06, -py);
        uvs.push(px / 105, py / 105);
        color
          .copy(inner)
          .lerp(outer, fade)
          .multiplyScalar(0.72 + random() * 0.44);
        colors.push(color.r, color.g, color.b);
        if (j && i) indices.push(k - 16, k - 15, k, k - 16, k, k - 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  const carpet = new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide,
    map: canopy,
    vertexColors: true,
    fog: false,
  });
  carpet.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <fog_fragment>",
      `
      float range=gl_FragCoord.z/gl_FragCoord.w;
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.23,.34,.29),smoothstep(75.,550.,range));
    `,
    );
  };
  root.add(new THREE.Mesh(geometry, carpet));
}

function addWoodland(root: THREE.Group, hole: Hole, random: () => number) {
  const atlas = loader.load("/baker/woodland.webp");
  atlas.colorSpace = THREE.SRGBColorSpace;
  const trees: number[] = [],
    tiles: number[] = [],
    tints: number[] = [];
  const shadowPositions: number[] = [],
    shadowUVs: number[] = [],
    shadowFaces: number[] = [];
  const tint = new THREE.Color();
  // Project the tree silhouette along the sun vector. A small tessellated
  // patch follows the measured ground so shade falls over banks and slopes.
  function shadow(x: number, y: number, w: number, h: number, u: number, v: number) {
    const nx = 4,
      ny = 5;
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const a = i / nx,
          b = j / ny,
          across = (a - 0.5) * w;
        const px = x + 0.875 * h * b - 0.336 * across,
          py = y - 0.3125 * h * b - 0.942 * across;
        const k = shadowPositions.length / 3;
        shadowPositions.push(px, hole.height(px, py) + 0.072, -py);
        shadowUVs.push(u + 0.002 + a * 0.246, v + 0.004 + b * 0.492);
        if (i && j) shadowFaces.push(k - nx - 2, k - nx - 1, k, k - nx - 2, k, k - 1);
      }
  }
  function plant(x: number, y: number, small: boolean) {
    const type = small
      ? Math.floor(random() * 5)
      : random() < 0.36
        ? 5 + Math.floor(random() * 3)
        : Math.floor(random() * 5);
    const pocket = Math.cos(y * 0.047 + x * 0.058) * Math.sin(y * 0.031 - x * 0.071);
    const h = small ? 2 + random() * 7 : (13 + 10 * random() + pocket * 4) * (type >= 5 ? 1.29 : 1);
    const w = h * 0.875 * (0.84 + 0.32 * random()) * (small ? 1.38 : 1);
    const u = (type % 4) * 0.25,
      v = type < 4 ? 0.5 : 0;
    const gold = type < 5 && random() < 0.069;
    const light = (small ? 0.54 : 0.9) * (0.67 + random() * 0.65);
    if (gold) tint.setRGB(1.87, 0.85, 0.53);
    else tint.setRGB(0.77 + random() * 0.5, 0.9 + random() * 0.23, 0.77 + random() * 0.45);
    tint.multiplyScalar(light);
    trees.push(x, hole.height(x, y) - 0.24, -y, h);
    tiles.push(u, v, w);
    tints.push(tint.r, tint.g, tint.b);
    if (Math.abs(x - hole.center(y)) < 87 && y < hole.length + 65 && y > -54) {
      if (!small) shadow(x, y, w, h, u, v);
      // A little ambient occlusion where each trunk meets the soil.
      const radius = w * 0.14,
        start = shadowPositions.length / 3;
      for (let i = 0; i < 4; i++) {
        const a = (i & 1) * 2 - 1,
          b = (i >> 1) * 2 - 1;
        const px = x + a * radius,
          py = y + b * radius;
        shadowPositions.push(px, hole.height(px, py) + 0.06, -py);
        shadowUVs.push(-2 + a, b);
      }
      shadowFaces.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
    }
  }
  const spacing = 7.55;
  for (let row = -70; row < hole.length + 90; row += spacing) {
    for (let col = -177; col < 174; col += spacing) {
      const x = col + spacing * random(),
        y = row + spacing * random();
      const lie = hole.lie(x, y);
      if (lie !== "woods" && lie !== "out") continue;
      if (random() < 0.94) plant(x, y, false);
      if (random() < 0.52 && Math.abs(x - hole.center(y)) < 118) plant(x + random() * 4 - 2, y, true);
    }
  }
  const geometry = new THREE.InstancedBufferGeometry();
  const plane = new THREE.PlaneGeometry(1, 1);
  geometry.index = plane.index;
  geometry.setAttribute("position", plane.getAttribute("position"));
  geometry.setAttribute("uv", plane.getAttribute("uv"));
  geometry.setAttribute("tree", new THREE.InstancedBufferAttribute(new Float32Array(trees), 4));
  geometry.setAttribute("tile", new THREE.InstancedBufferAttribute(new Float32Array(tiles), 3));
  geometry.setAttribute("color", new THREE.InstancedBufferAttribute(new Float32Array(tints), 3));
  geometry.instanceCount = trees.length / 4;
  const leaves = new THREE.MeshBasicMaterial({
    map: atlas,
    vertexColors: true,
    alphaTest: 0.39,
    toneMapped: false,
  });
  leaves.onBeforeCompile = (shader) => {
    // Leave room behind the player for the camera on recovery shots.
    shader.vertexShader =
      `attribute vec4 tree; attribute vec3 tile;\n` +
      shader.vertexShader
        .replace(
          "#include <uv_vertex>",
          `
        #include <uv_vertex>
        vMapUv=tile.xy+vec2(.002,.004)+uv*vec2(.246,.492);
      `,
        )
        .replace(
          "#include <begin_vertex>",
          `
        vec3 eye=cameraPosition-tree.xyz;
        vec2 bearing=normalize(eye.xz+vec2(.0001));
        vec3 right=vec3(bearing.y,0.,-bearing.x);
        float tilt=smoothstep(.64,1.,normalize(eye).y);
        vec3 up=normalize(mix(vec3(0.,1.,0.),vec3(-bearing.x,.28,-bearing.y),tilt));
        vec3 transformed=tree.xyz+right*position.x*tile.z+
          up*uv.y*tree.w;
        if(length(vec2(length(eye.xz),max(0.,eye.y-tree.w)))<9.)transformed=tree.xyz;
      `,
        );
  };
  const forest = new THREE.Mesh(geometry, leaves);
  forest.frustumCulled = false;
  root.add(forest);

  const shade = new THREE.MeshBasicMaterial({
    map: atlas,
    color: 0x0b1c22,
    opacity: 0.39,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    side: THREE.DoubleSide,
  });
  shade.forceSinglePass = true;
  shade.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `diffuseColor.a *= vMapUv.x<0. ? 1.3*(1.-smoothstep(0.,1.,length(vMapUv+vec2(2.,0.)))) :
        texture2D(map, vMapUv, 1.05).a;`,
    );
  };
  const shadows = new THREE.BufferGeometry();
  shadows.setAttribute("position", new THREE.Float32BufferAttribute(shadowPositions, 3));
  shadows.setAttribute("uv", new THREE.Float32BufferAttribute(shadowUVs, 2));
  shadows.setIndex(shadowFaces);
  root.add(new THREE.Mesh(shadows, shade));
}

export function addScenery(root: THREE.Group, hole: Hole): void {
  let seed = 20791 + hole.index;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  addSky(root, hole);
  addOutskirts(root, hole, random);
  addWoodland(root, hole, random);
}
