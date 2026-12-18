import * as T from "three";
import { type Hole, type Point } from "./terrain";
function surface(hole: Hole) {
  const image = document.createElement("canvas");
  const span = hole.length + 167;
  image.width = 1440;
  image.height = span * 4;
  const ctx = image.getContext("2d")!;
  ctx.fillStyle = "#170000";
  ctx.fillRect(0, 0, image.width, image.height);
  ctx.setTransform(4, 0, 0, 4, 720, 288);
  function turf(points: Point[], color: string, edge?: string, width = 0) {
    ctx.beginPath();
    for (const [i, p] of points.entries()) {
      const q = points[(i + 1) % points.length];
      if (!i) ctx.moveTo((p.x + points.at(-1)!.x) / 2, (p.y + points.at(-1)!.y) / 2);
      ctx.quadraticCurveTo(p.x, p.y, (p.x + q.x) * 0.5, (p.y + q.y) * 0.5);
    }
    ctx.closePath();
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    ctx.fillStyle = color;
    ctx.fill();
  }
  // Smaller cuts along the fairway and around the green.
  for (const p of hole.fairway) turf(p.points, "#a30000", "#680000", 6);
  turf(hole.green.points, "#ff0000", "#aa0000", 3.9);
  for (const p of hole.sand) turf(p.points, "#00ff00", "#050000", 1);
  for (const p of hole.water) turf(p.points, "#0000ff", "#003558", 2.7);
  for (const p of hole.marsh) turf(p.points, "#000099", "#0b0000", 2);
  ctx.translate(hole.tee.x, hole.tee.y);
  ctx.rotate(-hole.teeAngle);
  ctx.fillStyle = "#a60000";
  ctx.strokeStyle = "#5a0000";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-6.4, -8.1, 12.8, 16.2, 1.7);
  ctx.stroke();
  ctx.fill();
  const tex = new T.CanvasTexture(image);
  tex.flipY = false;
  tex.anisotropy = 4;
  return tex;
}
function grain() {
  const d = new Uint8Array(256 * 256 * 4);
  let s = 49;
  for (let i = 0; i < d.length; i++) {
    s = Math.imul(s, 1664525) + 1013904223;
    d[i] = s >>> 24;
  }
  const t = new T.DataTexture(d, 256, 256);
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipMapLinearFilter;
  t.generateMipmaps = true;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}
export function addGround(root: T.Group, hole: Hole) {
  const mesh = new T.BufferGeometry(),
    data = [],
    faces = [];
  const xs = [],
    ys = [];
  for (let x = -180; x < 180; x += Math.abs(x) < 24 ? 0.85 : Math.abs(x) > 123 ? 4 : 1.8) xs.push(x);
  xs.push(180);
  for (
    let y = -72;
    y < hole.length + 95;
    y += Math.abs(y - hole.length) < 25 ? 0.55 : Math.abs(y - hole.tee.y) < 13 ? 0.8 : 2
  )
    ys.push(y);
  ys.push(hole.length + 95);
  for (let j = 0; j < ys.length; j++) {
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i],
        y = ys[j];
      data.push(x, hole.height(x, y), -y);
      if (i && j) {
        const k = i + j * xs.length;
        faces.push(k - xs.length - 1, k - xs.length, k, k, k - 1, k - xs.length - 1);
      }
    }
  }
  mesh.setAttribute("position", new T.Float32BufferAttribute(data, 3));
  mesh.setIndex(faces);
  mesh.computeVertexNormals();
  const u = {
    cut: { value: surface(hole) },
    grainMap: { value: grain() },
    span: { value: hole.length + 167 },
    clock: { value: 0 },
    tee: { value: new T.Vector2(hole.tee.x, hole.tee.y) },
    teeRot: { value: hole.teeAngle },
    cup: { value: new T.Vector2(0, hole.length) },
    grid: { value: 0 },
  };
  const mat = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: `
 varying vec3 vP,vN;
 void main(){vN=normal;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
 `,
    fragmentShader: `
 uniform sampler2D cut,grainMap;
 uniform float span,clock,grid,teeRot;
 uniform vec2 tee,cup;
 varying vec3 vP,vN;
 float n(vec2 p){return texture2D(grainMap,p/256.).r-.5;}
 float cell(float f){return 1.-smoothstep(0.,1.3,abs(fract(f-.5)-.5)/max(.00001,fwidth(f)));}
 void main(){
 vec2 p=vP.xz*vec2(1.,-1.);
 float d=distance(cameraPosition,vP);
 vec2 mapping=(p+vec2(180.,72.))/vec2(360.,span);
 vec3 type=texture2D(cut,mapping).rgb;
 float grass=type.r;
 vec2 q=p+vec2(n(p*2.),n(p*.31))*.085;
 vec2 m=mat2(cos(teeRot),-sin(teeRot),sin(teeRot),cos(teeRot))*(q-tee);
 float a=n(p*.035), b=n(p*.19), c=n(p*.65),r=n(p*5.);
 vec3 rough=mix(vec3(.235,.347,.089),vec3(.40,.485,.15),.48+a*.6+b*.6);
 vec3 fair=vec3(.46,.617,.221)+vec3(.039,.018,-.007)*a;
 vec3 base=mix(rough,fair,smoothstep(.1,.64,grass));
 base=mix(base,vec3(.585,.717,.303),smoothstep(.67,1.,grass));
 float nearTee=1.-smoothstep(7.,11.,length(m));
 float cutdir=mix(q.y*.54+(q.x*.35),m.y*1.11,nearTee);
 float stripes=sin(cutdir+a*.24)+sin(q.y*.41-q.x*.5)*.27;
 float check=mix(.052,.027,smoothstep(.76,.97,grass));
 base+=smoothstep(.21,.6,grass)*check*smoothstep(-.45,.45,stripes);
 float turf=n(p*50.)*.158+n(p*14.)*.071+n(p*172.)*.08;
 base+=(a*.068+b*.073+c*.032+r*.045+turf)*(1.3-.74*grass);
 base+=vec3(.043,.031,.006)*n(q*.8);
 // Long bands of sunlight through the trees.
 float sun=clamp(dot(normalize(vN),normalize(vec3(-.7,.8,-.25)))-.732,-.5,.5);
 base*=1.+sun*.65+smoothstep(-.2,.25,a+b*.25)*.055;
 vec3 sand=vec3(.887,.79,.583)+turf*.42+b*.048+r*.056+sun*.28;
 base=mix(base,sand,smoothstep(.03,.91,type.g));
 vec3 pond=mix(vec3(.13,.27,.255),vec3(.39,.578,.64),.65+n(p*vec2(1.2,8.)+clock*.52)*.5+b*.12);
 pond+=vec3(.34,.31,.21)*smoothstep(.3,.47,n(p*vec2(.83,10.)+clock*.4));
 vec3 wet=mix(vec3(.25,.32,.115)+c*.12,pond,smoothstep(-.05,.32,b+a));
 base=mix(base,mix(wet,pond,smoothstep(.69,.95,type.b)),smoothstep(.13,.54,type.b));
 // The putting grid is drawn on the terrain itself.
 vec2 g=p-cup;
 float zone=grid*(1.-smoothstep(14.,24.,length(g)))*smoothstep(.45,.78,grass);
 base=mix(base,vec3(.91,1.,.97),zone*.42*max(cell(g.x),cell(g.y)));
 vec2 grade=vec2(-vN.x,vN.z);
 // Restart each bead at the edge of a cell. Bounding time keeps local
 // changes of slope from stretching a bead into a streak.
 vec2 within=fract(g)-.5;
 float speed=max(.001,max(abs(grade.x),abs(grade.y)));
 vec2 bead=(.5-fract(clock*speed*17.))*grade/speed;
 float dash=length(within-bead);
 base=mix(base,vec3(.98,.89,.52),zone*.72*(1.-smoothstep(.032,.06,dash)));
 float rim=length(g);
 base=mix(base,vec3(.075,.086,.04),1.-smoothstep(.053,.065,rim));
 float fog=1.-exp(-d*d*.0000024);
 gl_FragColor=vec4(mix(base,vec3(.754,.844,.88),fog),1.);
 }
 `,
  });
  const field = new T.Mesh(mesh, mat);
  root.add(field);
  return { field, u };
}
