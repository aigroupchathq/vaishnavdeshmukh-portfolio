/* How the drive looks: sky, land, scenery, the car, the planets. drive.js decides where things are and when. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from './lib/BufferGeometryUtils.js';

export const rand = n => { const q = Math.sin(n * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q); };
const NOISE = `
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}`;

/* ---------- sky: gradient, sun, cloud and three ridges, all in one cheap dome ---------- */
export function makeSky() {
  const c = () => ({ value: new THREE.Color() }), f = v => ({ value: v });
  const u = { sky: c(), top: c(), glow: c(), far: c(), near: c(), sun: f(new THREE.Vector3(0, .2, -1)), disc: f(.05), shape: f(new THREE.Vector3(.1, 0, 3)), stars: f(0), cloud: f(.5), slide: f(0), T: f(0), space: f(0) };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1000, 40, 24), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 sky,top,glow,far,near,sun,shape;uniform float disc,stars,cloud,slide,T,space;${NOISE}
float ridge(float a,float k,float seed,float move){float x=a*shape.z*k+seed+slide*move;float h=n1(x)*.55+n1(x*2.3+4.)*.28+n1(x*5.7+9.)*.11+n1(x*13.)*.05;float mesa=smoothstep(.36,.46,h)*.42+smoothstep(.6,.66,h)*.36+h*.1;return mix(h,mesa,shape.y);}
void main(){vec3 v=normalize(d);float y=v.y,a=atan(v.x,-v.z);
vec3 col=mix(sky,top,pow(smoothstep(-.01,.62,y),.62));
float c=max(dot(v,sun),0.);col+=glow*(pow(c,5.)*.22+pow(c,40.)*.34)*(1.-space);
float cl=fbm(vec2(a*2.6+slide*.3+T*.004,y*13.));cl=smoothstep(.5,.78,cl)*smoothstep(.03,.12,y)*(1.-smoothstep(.3,.62,y));
col=mix(col,mix(glow,sky,.35)+.05*pow(c,6.),cl*cloud);
float r=acos(min(c,1.));col=mix(col,mix(glow,vec3(1.),.55),(1.-smoothstep(disc*.96,disc,r))*step(.0001,disc));
if(stars>.01){vec2 q=vec2(a*70.,y*90.);vec2 i=floor(q);float s=h2(i);vec2 o=fract(q)-.5-(vec2(h2(i+3.),h2(i+9.))-.5)*.6;col+=stars*smoothstep(.13,.0,length(o))*step(.86,s)*(.35+.65*h2(i+5.))*smoothstep(-.02,.2,y+space);}
if(space>.01){vec3 p=v*3.;float n=fbm(p.xy*1.2+p.z+3.),m=fbm(p.yz*1.7-p.x+n*1.6);col=mix(col,col+far*pow(m,2.2)*1.7+near*pow(n,3.)*1.5,space);}
float g=1.-space;for(int i=0;i<3;i++){float k=float(i),h=shape.x*(1.-k*.27)*ridge(a,1.+k*.55,k*17.3+2.,.35+k*.6);float e=smoothstep(-.0016,.0016,h-y);
vec3 rc=mix(mix(far,sky,.42),near,k*.5);rc=mix(rc,rc+glow*.16,smoothstep(h-.02,h,y)*pow(c,2.));rc=mix(sky,rc,smoothstep(-.012,.055+.02*k,y));col=mix(col,rc,e*g);}
col=mix(col,sky,(1.-smoothstep(-.03,.004,y))*g);
gl_FragColor=vec4(col,1.);
#include <colorspace_fragment>
gl_FragColor.rgb+=(h2(gl_FragCoord.xy)-.5)/200.;}`,
  }));
  m.renderOrder = -10; m.frustumCulled = false; m.u = u; return m;
}

/* ---------- land and road ---------- */
export function dressGround(mat, u) {
  Object.assign(u, { ground2: { value: new THREE.Color() }, skyC: { value: new THREE.Color() }, topC: { value: new THREE.Color() }, water: { value: 0 }, rows: { value: 0 } });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wp;uniform vec3 ground2,skyC,topC;uniform float water,rows;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float dist=length(wp-cameraPosition),near1=1.-smoothstep(20.,95.,dist);
float big=fbm(wp.xz*.035),fine=n2(wp.xz*1.7)*.5+n2(wp.xz*5.3)*.5;
float mixv=smoothstep(.3,.68,big)*.85+(fine-.5)*.45*near1;
float line=wp.x*.9+sin(wp.z*.05)*3.;float row=smoothstep(.25,.75,abs(fract(line*.32)-.5)*2.);mixv=mix(mixv,row*.8+(fine-.5)*.5*near1,rows*(1.-smoothstep(30.,130.,dist)));
diffuseColor.rgb=mix(diffuseColor.rgb,ground2,clamp(mixv,0.,1.)*(1.-water));`)
      .replace('#include <opaque_fragment>', `vec3 V=normalize(wp-cameraPosition);float rip=(n2(vec2(wp.x*.8,wp.z*.25))-.5)*.12;float fr=pow(1.-clamp(-V.y+rip,0.,1.),4.);outgoingLight=mix(outgoingLight,mix(outgoingLight*.8,mix(topC,skyC,fr),.25+.7*fr),water);
#include <opaque_fragment>`);
  };
}
export function dressRoad(mat, u) {
  Object.assign(u, { mark: { value: new THREE.Color() }, gloss: { value: new THREE.Color() }, wet: { value: .3 }, sunX: { value: -.4 } });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 along;varying vec2 al;varying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nal=along;wp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 al;varying vec3 wp;uniform vec3 mark,gloss;uniform float wet,sunX;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float dist=length(wp-cameraPosition),near1=1.-smoothstep(12.,60.,dist),x=al.x;
float grain=n2(wp.xz*16.)*.55+n2(wp.xz*7.)*.45,worn=fbm(vec2(x*.7,al.y*.06));
float tyre=exp(-pow((abs(x)-1.05)*2.6,2.));
diffuseColor.rgb*=1.+(grain-.5)*.24*near1+(worn-.5)*.4-tyre*.17;
diffuseColor.rgb*=1.-.3*smoothstep(4.2,5.2,abs(x));
float aa=.02+dist*.0016,dash=smoothstep(.5+.02,.5-.02,abs(fract(al.y/9.)-.5)*2.);
float ln=(1.-smoothstep(.09,.09+aa,abs(x)))*dash+(1.-smoothstep(.07,.07+aa,abs(abs(x)-4.72)));
diffuseColor.rgb=mix(diffuseColor.rgb,mark,ln*(.72+.28*step(.22,grain))*.9);`)
      .replace('#include <opaque_fragment>', `vec3 V=normalize(wp-cameraPosition);float gr=pow(1.-clamp(-V.y,0.,1.),5.);float side=exp(-pow((V.x-sunX)*2.2,2.));
outgoingLight+=gloss*gr*(.16+.6*side)*wet*(.75+.5*grain*near1);
#include <opaque_fragment>`);
  };
}

/* ---------- geometry kit ---------- */
const C = c => new THREE.Color(c);
const T = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
/* colour runs from the shaded underside to the lit top, which is most of what makes a simple shape look painted */
function paint(g, low, high = low, emit = 0) {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); if (!g.attributes.normal) g.computeVertexNormals(); g.computeBoundingBox();
  const p = g.attributes.position, n = g.attributes.normal, b = g.boundingBox, a = new Float32Array(p.count * 3), l = C(low), h = C(high), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (p.getY(i) - b.min.y) / (b.max.y - b.min.y || 1) * .65 + n.getY(i) * .3 + .05)); t.lerpColors(l, h, emit ? 1 : k); a.set([t.r, t.g, t.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const join = list => mergeGeometries(list);
function lump(r, seed, rough = .22, detail = 2) {           // a rounded, uneven mass: leaves, rock, bush
  let g = new THREE.IcosahedronGeometry(r, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + rough * (Math.sin(x * 2.3 / r + seed) * Math.cos(z * 2.7 / r + seed * 1.7) + .6 * Math.sin(y * 4.1 / r + seed * 2.3 + x * 3 / r)); p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g;
}
const cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n).translate(0, h / 2, 0), box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

const KIT = {
  tree(seed, dark, light, trunk) {
    const g = [paint(cyl(.22, .42, 3.6), trunk, trunk), paint(T(cyl(.1, .17, 2), 0, 2.4, 0, 0, seed, .7), trunk), paint(T(cyl(.1, .17, 2), 0, 2.2, 0, 0, seed + 2, -.75), trunk)];
    for (let i = 0; i < 6; i++) { const a = i * 2.4 + seed, r = i ? 1.7 : 0; g.push(paint(T(lump(1.75 - i * .08, seed + i, .16, i < 3 ? 2 : 1), Math.cos(a) * r, 4.9 + (i ? Math.sin(i * 1.9) * .8 : 1.3), Math.sin(a) * r, 0, 0, 0, 1, .82, 1), dark, light)); }
    return join(g);
  },
  cypress(seed, dark, light) { return join([paint(cyl(.16, .22, 1), '#3b2417'), paint(T(lump(1, seed, .09), 0, 4.1, 0, 0, 0, 0, .95, 3.9, .95), dark, light)]); },
  palm(seed, dark, light, trunk) {
    const g = []; let x = 0; for (let i = 0; i < 6; i++) { g.push(paint(T(cyl(.17 - i * .008, .22 - i * .008, 1.15, 8), x, i * 1.1, 0, 0, 0, -.05 * i), trunk)); x += Math.sin(.05 * i) * 1.15; }
    for (let k = 0; k < 9; k++) { const s = new THREE.PlaneGeometry(1, 3.7, 2, 7).rotateX(-Math.PI / 2).translate(0, 0, -1.85), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const t = -p.getZ(i) / 3.7, w = Math.sin(Math.PI * Math.min(1, t * .92 + .06)); p.setX(i, p.getX(i) * w); p.setY(i, .75 * Math.sin(t * 2.2) - t * t * 1.9 - Math.abs(p.getX(i)) * .5); } s.computeVertexNormals(); g.push(paint(T(s, x, 6.6, 0, 0, k * .698 + seed, 0), dark, light)); }
    return join(g);
  },
  rock(seed, dark, light) { return paint(T(lump(1.2, seed, .3, 2), 0, .5, 0, 0, seed, 0, 1.3, .85, 1), dark, light); },
  butte(seed, dark, light) { const g = []; let y = 0; for (let i = 0; i < 4; i++) { const h = [4.5, 2, 5, 1.6][i], r = 6.6 - i * 1.15; const c = new THREE.CylinderGeometry(r * .86, r, h, 22, 2).translate(0, y + h / 2, 0), p = c.attributes.position; for (let j = 0; j < p.count; j++) { const a = Math.atan2(p.getZ(j), p.getX(j)), k = 1 + .13 * Math.sin(a * 3 + seed) + .06 * Math.sin(a * 9 + seed * 2 + i); p.setX(j, p.getX(j) * k); p.setZ(j, p.getZ(j) * k); } c.computeVertexNormals(); g.push(paint(c, i % 2 ? light : dark, light)); y += h; } return join(g); },
  tuft(seed, dark, light, n = 9, h = 1) { const g = []; for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, r = .5 * Math.sqrt(i / n); g.push(paint(T(new THREE.ConeGeometry(.055, h * (.8 + .4 * rand(i + seed)), 4).translate(0, h * .45, 0), Math.cos(a) * r, 0, Math.sin(a) * r, Math.sin(a) * .35, 0, -Math.cos(a) * .35), dark, light)); } return join(g); },
  flower(seed, stem, petal, heart) { const g = []; for (let i = 0; i < 7; i++) { const a = i * 2.4 + seed, r = .8 * Math.sqrt(i / 7), h = .28 + rand(i + seed) * .3, x = Math.cos(a) * r, z = Math.sin(a) * r; g.push(paint(T(new THREE.ConeGeometry(.025, h, 3, 1, true).translate(0, h / 2, 0), x, 0, z), stem), paint(T(lump(.14, i + seed, .3, 0), x, h, z, 0, 0, 0, 1, .75, 1), heart, petal)); } return join(g); },
  leaf(seed, dark, light) { const s = new THREE.PlaneGeometry(4.4, 8, 8, 14).translate(0, 4, 0), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 8, w = Math.pow(Math.sin(Math.PI * Math.pow(t, .72)), .8), x = p.getX(i) * w; p.setX(i, x); p.setZ(i, Math.abs(x) * .42 - Math.pow(t, 2) * 2.4 + .1 * Math.sin(t * 34 - Math.abs(x) * 3)); } s.computeVertexNormals(); return join([paint(s, dark, light), paint(T(cyl(.05, .13, 8, 6), 0, 0, -.06, -.12), dark)]); },
  pole(c) { return join([paint(cyl(.1, .16, 8.4, 8), c), paint(T(box(2.8, .14, .14), 0, 7.6, 0), c), paint(T(box(1.9, .12, .12), 0, 6.8, 0), c)]); },
  lamp(c, l) { return join([paint(cyl(.07, .13, 6.6, 8), c), paint(T(cyl(.05, .06, 1.8, 6), 0, 6.5, 0, 0, 0, -1.35), c), paint(T(box(1, .12, .34), 2, 6.86, 0), c), paint(T(box(.8, .06, .26), 2, 6.77, 0), l, l, 1)]); },
  ruler(c, tick) { const g = [paint(T(box(1.5, 13, .35), 0, 6.5, 0), c, c)]; for (let i = 0; i < 24; i++) { const w = i % 4 ? .4 : .85; g.push(paint(T(box(w, .07, .05), -.75 + w / 2, .6 + i * .52, .19), tick)); } return join(g); },
  stone(seed, dark, light) { return join([paint(T(box(1.9, .5, 1.9), 0, .25, 0), dark, light), paint(T(new THREE.CylinderGeometry(.58, .7, 7.4, 20).translate(0, 3.7, 0), 0, .5, 0), dark, light), paint(T(box(1.8, .5, 1.8), 0, 8.1, 0), dark, light)]); },
  arch(dark, light) { const s = new THREE.Shape(); s.moveTo(-5.4, 0); s.lineTo(-5.4, 9); s.absarc(0, 9, 5.4, Math.PI, 0, true); s.lineTo(5.4, 0); s.lineTo(3.5, 0); s.lineTo(3.5, 8.6); s.absarc(0, 8.6, 3.5, 0, Math.PI, false); s.lineTo(-3.5, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 1, curveSegments: 18 }); return paint(g, dark, light); },
  stand(a, b, post) { const g = []; for (let i = 0; i < 7; i++) g.push(paint(T(box(15, .5, 1), 0, .8 + i * .75, -i), a, b)); g.push(paint(T(box(16, .25, 8), 0, 8.6, -3.4, .1), b, b)); for (const x of [-7.4, 0, 7.4]) g.push(paint(T(cyl(.14, .14, 8.6, 8), x, 0, -6.6), post)); return join(g); },
  flag(c, p) { const f = new THREE.PlaneGeometry(1.15, 5, 2, 10), q = f.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getY(i) * 1.3) * .22 * (q.getX(i) + .57)); f.computeVertexNormals(); return join([paint(cyl(.05, .07, 7, 6), p), paint(T(f, .62, 4.3, 0), c, c)]); },
};

/* windows drawn once, tiled over every building */
function facade() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 512);
  for (let j = 0; j < 10; j++) for (let i = 0; i < 5; i++) { const q = rand(j * 5 + i); x.fillStyle = q > .72 ? '#ffe7a0' : q > .4 ? '#7fb0b8' : '#5b8c99'; x.fillRect(i * 50 + 9, j * 50 + 12, 35, 31); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(i * 50 + 9, j * 50 + 12, 35, 5); x.fillStyle = 'rgba(10,40,50,.25)'; x.fillRect(i * 50 + 25, j * 50 + 12, 3, 31); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------- scenery: one group per world, shown only when the car is near it ---------- */
export function makeScenery(scene, place, low) {
  const sets = [], O = new THREE.Object3D(); O.rotation.order = 'YXZ';
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), few = low ? .6 : 1;
  const world = (from, to) => { const g = new THREE.Group(); scene.add(g); const S = { g, from, to }; sets.push(S); return S; };
  /* spread n copies between two distances; near and far are how wide of the road they stand */
  const spread = (S, geo, n, a, b, near, far, size = [1, 1], { cast = true, face = false, seed = 1, material = mat, tint = .16, skip } = {}) => {
    n = Math.round(n * few); const im = new THREE.InstancedMesh(geo, material, n), c = new THREE.Color(); let j = 0;
    for (let i = 0; i < n; i++) { const r = k => rand(i * 7.3 + k * 3.1 + seed * 19), s = a + (b - a) * (i + r(1) * .8) / n, side = i % 2 ? 1 : -1; if (skip && skip(s, side)) continue; place(O, s, side * (near + (far - near) * Math.pow(r(2), 1.5)), 0); O.rotation.y += face ? (side > 0 ? -.35 : .35) + (face === 2 ? (side > 0 ? 0 : Math.PI) : 0) : r(3) * 6.28; const k = size[0] + (size[1] - size[0]) * r(4); O.scale.set(k, k * (.88 + r(5) * .26), k); O.updateMatrix(); im.setMatrixAt(j, O.matrix); im.setColorAt(j++, c.setScalar(1 - tint + r(6) * tint * 1.6)); }
    im.count = j; O.scale.set(1, 1, 1); im.castShadow = cast; im.frustumCulled = false; S.g.add(im); return im;
  };
  const wires = (S, a, b, lat, step) => { const p = [], q = new THREE.Vector3(), r = new THREE.Vector3(); for (let s = a; s < b; s += step) for (const o of [-1.3, 1.3]) { place(O, s, lat + o, 7.7); q.copy(O.position); place(O, s + step, lat + o, 7.7); r.copy(O.position); for (let i = 0; i < 8; i++) for (const t of [i / 8, (i + 1) / 8]) p.push(q.x + (r.x - q.x) * t, 7.7 - 1.1 * 4 * t * (1 - t), q.z + (r.z - q.z) * t); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#3a0d18', transparent: true, opacity: .75 })); l.frustumCulled = false; S.g.add(l); };

  { // Datum: red desert at sundown
    const S = world(-60, 330);
    spread(S, KIT.butte(1, '#8a1f2a', '#f0694a'), 16, 30, 330, 46, 120, [.7, 1.9], { seed: 2 }); spread(S, KIT.rock(3, '#7a1a28', '#e8603f'), 70, -40, 322, 12.5, 50, [.35, 1.7], { seed: 3 }); spread(S, KIT.tuft(2, '#6d1a24', '#ffb066'), 190, -40, 322, 7, 28, [.6, 1.3], { cast: false, seed: 4, skip: s => s > 78 && s < 238 });
    const p = KIT.pole('#3a0d18'), im = new THREE.InstancedMesh(p, mat, 16); for (let i = 0; i < 16; i++) { place(O, -40 + i * 23, -17); O.updateMatrix(); im.setMatrixAt(i, O.matrix); } im.castShadow = true; im.frustumCulled = false; S.g.add(im); wires(S, -40, -40 + 15 * 23, -17, 23);
  }
  { // Vedic Tree: a green valley
    const S = world(300, 545), sk = (s, k) => s > 488 && s < 526 && k > 0;
    spread(S, KIT.tree(1, '#0c4a3a', '#8fdc7c', '#4a3526'), 34, 322, 540, 16, 60, [.8, 1.7], { seed: 5, skip: sk }); spread(S, KIT.tree(4, '#0a5645', '#c9e96e', '#3f2d22'), 26, 330, 540, 18, 75, [.7, 1.5], { seed: 6, skip: sk }); spread(S, KIT.cypress(2, '#08382f', '#3fa56c'), 22, 326, 540, 24, 80, [.9, 1.6], { seed: 7, skip: sk });
    spread(S, KIT.tuft(5, '#0f6147', '#b6ec86'), 230, 322, 535, 6.6, 24, [.5, 1.2], { cast: false, seed: 8 });
  }
  { // Rulers: lavender in the mist, measured
    const S = world(505, 760);
    spread(S, KIT.tuft(3, '#4a2fa0', '#c79bff', 8, 1.1), 330, 530, 742, 6.8, 30, [.6, 1.1], { cast: false, seed: 9 }); spread(S, KIT.ruler('#efe6ff', '#3a1e8c'), 18, 540, 738, 13, 24, [.7, 1.15], { face: true, seed: 10, tint: .05 }); spread(S, KIT.cypress(6, '#33208a', '#9a7cf0'), 22, 536, 745, 26, 70, [.8, 1.5], { seed: 11 });
  }
  { // Hidden Leaf: marigold field and its leaves
    const S = world(720, 985);
    spread(S, KIT.flower(1, '#4d7a1a', '#ff9a1a', '#e2500e'), 620, 745, 960, 6.6, 24, [.7, 1.3], { cast: false, seed: 12 }); spread(S, KIT.palm(1, '#1d6b2f', '#a4cf3a', '#8a5a2a'), 26, 748, 965, 15, 50, [.9, 1.7], { seed: 13 }); spread(S, KIT.leaf(2, '#17602f', '#8fcb3f'), 24, 752, 962, 13.5, 30, [.55, 1.1], { face: true, seed: 14 });
  }
  { // CivicFlow: the city
    const S = world(935, 1135), g = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), wm = new THREE.MeshLambertMaterial({ map: facade() }), roof = new THREE.MeshLambertMaterial({ color: '#dfeeda' }), n = Math.round(64 * few), im = new THREE.InstancedMesh(g, [wm, wm, roof, roof, wm, wm], n), c = new THREE.Color(), cols = ['#ffffff', '#ffd9b8', '#ff9f86', '#c9f2ea', '#fff0a8', '#8fd6cf'];
    for (let i = 0; i < n; i++) { const r = k => rand(i * 5.7 + k * 2.3), row = i % 4 > 1 ? 1 : 0, side = i % 2 ? 1 : -1; place(O, 968 + Math.floor(i / 4) * (row ? 11.5 : 10) + r(1) * 3, side * (row ? 38 + r(2) * 24 : 20 + r(2) * 3)); O.scale.set(9 + r(3) * 4, (row ? 18 : 8) + r(4) * (row ? 26 : 9), 7.5 + r(5) * 2); O.updateMatrix(); im.setMatrixAt(i, O.matrix); im.setColorAt(i, c.set(cols[Math.floor(r(6) * 6)])); } O.scale.set(1, 1, 1); im.castShadow = true; im.frustumCulled = false; S.g.add(im);
    spread(S, KIT.tree(7, '#2b6b2a', '#c8ee5a', '#4b3a28'), 24, 966, 1112, 9.8, 11.5, [.55, .75], { seed: 15 }); const l = KIT.lamp('#24343a', '#fff6c8'), L = new THREE.InstancedMesh(l, mat, 14); for (let i = 0; i < 14; i++) { place(O, 968 + i * 11, i % 2 ? 7.6 : -7.6); if (i % 2) O.rotation.y += Math.PI; O.updateMatrix(); L.setMatrixAt(i, O.matrix); } L.castShadow = true; L.frustumCulled = false; S.g.add(L);
  }
  { // iTHINK: a still lake at night, lanterns on the water
    const S = world(1090, 1335), lamp = new THREE.MeshBasicMaterial({ color: '#ffffff' }), at = [], col = [], cs = ['#ffd58a', '#ff9fc0', '#8ff0e4', '#b9a4ff'], n = Math.round(90 * few), im = new THREE.InstancedMesh(new THREE.SphereGeometry(.34, 14, 10), lamp, n * 2), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const r = k => rand(i * 3.7 + k * 5.1 + 8), h = .5 + Math.pow(r(3), 2) * 9; place(O, 1112 + r(1) * 205, (i % 2 ? 1 : -1) * (8 + Math.pow(r(2), 1.4) * 60), h); c.set(cs[i % 4]); O.scale.setScalar(.6 + r(4) * .9); O.updateMatrix(); im.setMatrixAt(i * 2, O.matrix); im.setColorAt(i * 2, c); at.push(O.position.x, h, O.position.z); col.push(c.r, c.g, c.b); O.position.y = .04; O.scale.set(O.scale.x * .9, .02, O.scale.z * 5); O.updateMatrix(); im.setMatrixAt(i * 2 + 1, O.matrix); im.setColorAt(i * 2 + 1, c.multiplyScalar(.42)); }
    O.scale.set(1, 1, 1); im.frustumCulled = false; S.g.add(im); S.g.add(halo(at, col, 5.5, .5)); spread(S, KIT.tuft(8, '#141a4a', '#7a7fe0', 8, 1.6), 150, 1112, 1318, 6.8, 30, [.6, 1.4], { cast: false, seed: 17 });
  }
  { // The Driver of God: dunes and old stone
    const S = world(1290, 1500);
    spread(S, KIT.stone(1, '#c98a55', '#fff0d2'), 26, 1330, 1470, 12.5, 15, [.8, 1.1], { face: true, seed: 18, tint: .06 }); spread(S, KIT.arch('#c4824e', '#ffeccb'), 5, 1350, 1470, 28, 48, [.9, 1.5], { face: true, seed: 19, tint: .06 }); spread(S, KIT.rock(5, '#b8743f', '#ffe2b0'), 54, 1318, 1492, 9, 50, [.3, 1.3], { seed: 20 }); spread(S, KIT.cypress(9, '#5b4a22', '#c7a04a'), 14, 1325, 1490, 26, 70, [.8, 1.4], { seed: 21 });
  }
  { // The grid
    const S = world(1470, 1760);
    const person = join([paint(T(new THREE.CylinderGeometry(.13, .2, .5, 6), 0, .02, 0), '#ffffff'), paint(T(new THREE.SphereGeometry(.13, 7, 5), 0, .42, 0), '#8a5a44')]);
    const g = KIT.stand('#5a1a55', '#ffb6c9', '#3a1030'), im = new THREE.InstancedMesh(g, mat, 12), crowd = new THREE.InstancedMesh(person, new THREE.MeshLambertMaterial({ vertexColors: true }), 12 * 7 * 18), c = new THREE.Color(), M = new THREE.Matrix4(), cs = ['#ffe14d', '#ffffff', '#5fe3c8', '#ff5a4f', '#8fd0ff', '#ffb6c9']; let q = 0;
    for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1; place(O, 1520 + Math.floor(i / 2) * 18, side * 12.5); O.rotation.y += side > 0 ? -Math.PI / 2 : Math.PI / 2; O.updateMatrix(); im.setMatrixAt(i, O.matrix); for (let r = 0; r < 7; r++) for (let k = 0; k < 18; k++) { if (rand(q * 1.7) < .16) { q++; } M.makeTranslation(-7 + k * .82 + rand(q) * .25, 1.42 + r * .75 + rand(q + 4) * .14, -r); M.premultiply(O.matrix); crowd.setMatrixAt(i * 126 + r * 18 + k, M); crowd.setColorAt(i * 126 + r * 18 + k, c.set(cs[Math.floor(rand(q++ + 9) * 6)])); } }
    im.castShadow = true; im.frustumCulled = crowd.frustumCulled = false; S.g.add(im, crowd); const f = ['#ffe14d', '#5fe3c8', '#ffffff']; f.forEach((x, i) => { const F = new THREE.InstancedMesh(KIT.flag(x, '#3a1030'), mat, 8); for (let k = 0; k < 8; k++) { place(O, 1500 + (k >> 1) * 33 + i * 11, k % 2 ? 7.8 : -7.8); O.updateMatrix(); F.setMatrixAt(k, O.matrix); } F.castShadow = true; F.frustumCulled = false; S.g.add(F); });
  }
  return s => { for (const S of sets) S.g.visible = s > S.from - 190 && s < S.to; };
}

/* ---------- soft light ---------- */
const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(.6, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
export function halo(pos, col, size, opacity) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map: soft, vertexColors: true, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); p.frustumCulled = false; return p; }
/* pollen, dust, petals: a small cloud that wraps round the camera */
export function makeMotes(n) {
  const p = new Float32Array(n * 3), k = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([rand(i) * 50, rand(i + 500) * 14, rand(i + 900) * 70], i * 3); k[i] = rand(i + 1300); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1));
  const u = { T: { value: 0 }, eye: { value: new THREE.Vector3() }, col: { value: new THREE.Color() }, amount: { value: 1 }, px: { value: 600 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: 'attribute float k;uniform float T,px;uniform vec3 eye;varying float a;void main(){vec3 b=vec3(50.,14.,70.),q=position+vec3(sin(T*.5+k*9.)*1.2+T*.5,sin(T*.7+k*20.)*.6-T*.12*k,0.);vec3 o=vec3(eye.x-25.,0.,eye.z-66.);q=mod(q-o,b)+o;vec4 v=viewMatrix*vec4(q,1.);a=smoothstep(1.5,6.,-v.z)*(1.-smoothstep(40.,64.,-v.z))*(.35+.65*k);gl_PointSize=px*(.05+.08*k)/-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader: 'uniform vec3 col;uniform float amount;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(col,a*amount*smoothstep(.5,.15,d));\n#include <colorspace_fragment>\n}' }));
  m.frustumCulled = false; m.u = u; return m;
}
/* a soft studio for paint and glass to reflect */
export function makeStudio(renderer) {
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(vec3(.2,.17,.2),vec3(.72,.78,.95),smoothstep(-.05,.1,y));c=mix(c,vec3(.3,.36,.6),smoothstep(.1,.8,y));c+=vec3(1.,.72,.45)*2.4*exp(-pow((y-.08)*9.,2.))*(.35+.65*smoothstep(.2,1.,-v.x));c+=vec3(1.)*3.*smoothstep(.93,.96,dot(v,normalize(vec3(-.5,.75,.35))));gl_FragColor=vec4(c,1.);}' })));
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}

/* ---------- the car: a white 1980s coupe, seen mostly from behind, so that's where the work went ---------- */
export function makeCar(plate) {
  const car = new THREE.Group(), body = new THREE.Group(), wheels = [], steerers = []; car.add(body);
  const paintM = new THREE.MeshPhysicalMaterial({ color: '#f7f5f2', roughness: .32, metalness: 0, clearcoat: 1, clearcoatRoughness: .06, side: 2 }), glass = new THREE.MeshPhysicalMaterial({ color: '#0d1118', roughness: .08, clearcoat: 1, side: 2 }), trim = new THREE.MeshStandardMaterial({ color: '#15171c', roughness: .6, side: 2 }), metal = new THREE.MeshStandardMaterial({ color: '#c9ccd2', roughness: .25, metalness: .9 });
  const red = new THREE.MeshBasicMaterial({ color: '#ff2a35', toneMapped: false }), deep = new THREE.MeshStandardMaterial({ color: '#8c0713', roughness: .15 }), amber = new THREE.MeshBasicMaterial({ color: '#ff8a1f' }), lampM = new THREE.MeshBasicMaterial({ color: '#fff4cf' });
  const put = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); body.add(o); return o; };
  const curve = (pts, z) => { let i = 0; while (i < pts.length - 2 && z > pts[i + 1][0]) i++; const [a, p] = pts[i], [b, q] = pts[i + 1], t = Math.min(1, Math.max(0, (z - a) / (b - a))), k = t * t * (3 - 2 * t); return p + (q - p) * k; };
  const loft = (zs, sec, m) => { const p = [], ix = []; let n = 0; zs.forEach((z, i) => { const pts = sec(z), full = [...pts.map(([x, y]) => [-x, y]), ...pts.slice(0, -1).reverse()]; n = full.length; for (const [x, y] of full) p.push(x, y, z); if (i) for (let j = 0; j < n - 1; j++) { const a = (i - 1) * n + j, b = i * n + j; ix.push(a, b, a + 1, a + 1, b, b + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return put(g, m); };
  const AX = [-1.36, 1.32], R = .47, Z = []; for (let z = -2.22; z <= 2.221; z += .037) Z.push(z);
  const flare = z => Math.max(...AX.map(a => Math.exp(-Math.pow((z - a) / .52, 4)))), plan = z => curve([[-2.22, .72], [-2.05, .84], [-1.5, .9], [0, .9], [1.6, .92], [2.1, .88], [2.22, .83]], z), top = z => curve([[-2.22, .62], [-2, .7], [-.64, .9], [.6, .95], [1.6, .97], [2.12, .95], [2.22, .9]], z);
  const floor = z => { let y = .27; for (const a of AX) { const d = Math.abs(z - a); if (d < R) y = Math.max(y, .39 + Math.sqrt(R * R - d * d)); } return y; };
  const half = z => { const f = flare(z), w = plan(z) + f * .13, t = top(z), b = floor(z); return [[w * .985, b], [w + .015, Math.max(b, .5)], [w, Math.max(b, .62)], [w - .02 - f * .02, Math.max(b, .74)], [w - .09 - f * .07, t - .035], [w - .2 - f * .06, t], [w * .4, t + .018], [0, t + .022]]; };
  loft(Z, half, paintM);
  /* closed nose and tail */
  for (const z of [-2.22, 2.22]) { const pts = half(z), s = new THREE.Shape([...pts.map(([x, y]) => new THREE.Vector2(-x, y)), ...pts.slice(0, -1).reverse().map(([x, y]) => new THREE.Vector2(x, y))]); put(new THREE.ShapeGeometry(s), paintM, 0, 0, z); }
  put(new THREE.BoxGeometry(1.45, .5, 4.2), trim, 0, .52, 0); put(new THREE.BoxGeometry(1.86, .1, 1.65), trim, 0, .27, 0);
  /* cabin: glass all round, white roof and pillars */
  const roofY = z => curve([[-.68, .9], [.02, 1.36], [.45, 1.4], [.98, 1.37], [1.78, .97]], z), cz = []; for (let z = -.68; z <= 1.781; z += .06) cz.push(z);
  const cab = (z, o = 0) => { const y = roofY(z) + o, base = .9, k = Math.min(1, (y - base) / .48), w = .8 - k * .17 + o; return [[.8 + o, base], [.8 - k * .1 + o, base + (y - base) * .55], [w, y - .05 * k], [w - .1, y], [0, y + .015 * k]]; };
  loft(cz, z => cab(z), glass); loft(cz.filter(z => z > .02 && z < 1.02), z => cab(z, .012).slice(2), paintM);
  const strip = (a, b, r = .03) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), o = put(new THREE.BoxGeometry(r * 2, r * 1.2, p.distanceTo(q)), paintM); o.position.copy(p).lerp(q, .5); o.lookAt(q); };
  for (const k of [-1, 1]) { strip([k * .79, .9, -.68], [k * .63, 1.34, .02], .035); strip([k * .8, .92, 1.72], [k * .635, 1.34, .96], .075); strip([k * .805, .93, .5], [k * .64, 1.36, .5], .03); put(new THREE.BoxGeometry(.2, .12, .1), paintM, k * .98, 1, -.42); put(new THREE.BoxGeometry(.012, .42, .012), trim, k * .922, .7, -.45); put(new THREE.BoxGeometry(.012, .42, .012), trim, k * .922, .7, .72); put(new THREE.BoxGeometry(.014, .03, 1.2), trim, k * .926, .6, .12); }
  for (let i = 0; i < 5; i++) { const z = 1.12 + i * .125; put(new THREE.BoxGeometry(1.12, .022, .1), trim, 0, roofY(z) + .04, z, .12); } // rear louvres
  /* tail */
  put(new THREE.BoxGeometry(1.62, .23, .05), trim, 0, .735, 2.215);
  for (const k of [-1, 1]) { put(new THREE.BoxGeometry(.5, .17, .04), deep, k * .52, .735, 2.24); for (const x of [.4, .62]) put(new THREE.CylinderGeometry(.068, .068, .03, 20).rotateX(Math.PI / 2), red, k * x, .735, 2.262); put(new THREE.BoxGeometry(.06, .17, .045), amber, k * .8, .735, 2.237); put(new THREE.CylinderGeometry(.05, .05, .2, 16).rotateX(Math.PI / 2), metal, k * .42 + .0, .3, 2.27); put(new THREE.BoxGeometry(.05, .24, .24), trim, k * .62, 1.05, 2.0); put(new THREE.BoxGeometry(.03, .16, .46), paintM, k * .9, 1.17, 2.02); }
  put(new THREE.BoxGeometry(1.72, .17, .1), trim, 0, .5, 2.24); put(new THREE.BoxGeometry(1.5, .13, .3), trim, 0, .32, 2.12); for (let i = -2; i < 3; i++) put(new THREE.BoxGeometry(.02, .12, .22), trim, i * .22, .27, 2.2);
  const wing = new THREE.Shape(); wing.moveTo(-.2, 0); wing.quadraticCurveTo(-.05, .07, .22, .03); wing.lineTo(.22, 0); const wg = new THREE.ExtrudeGeometry(wing, { depth: 1.8, bevelEnabled: false }); wg.rotateY(-Math.PI / 2); wg.translate(.9, 0, 0); put(wg, paintM, 0, 1.16, 2.02);
  put(new THREE.PlaneGeometry(.52, .125), new THREE.MeshBasicMaterial({ map: plate }), 0, .735, 2.243);
  /* nose */
  put(new THREE.BoxGeometry(1.3, .1, .05), trim, 0, .53, -2.225); for (const k of [-1, 1]) { put(new THREE.BoxGeometry(.4, .1, .04), lampM, k * .5, .58, -2.24); } put(new THREE.BoxGeometry(1.7, .06, .3), trim, 0, .28, -2.15);
  /* wheels */
  const tyre = new THREE.LatheGeometry([[.25, -.15], [.36, -.15], [.39, -.11], [.395, 0], [.39, .11], [.36, .15], [.25, .15]].map(p => new THREE.Vector2(...p)), 32).rotateZ(Math.PI / 2), rim = new THREE.CylinderGeometry(.255, .255, .22, 28, 1, true).rotateZ(Math.PI / 2), dish = new THREE.CircleGeometry(.25, 28).rotateY(Math.PI / 2), spoke = new THREE.BoxGeometry(.05, .24, .055).translate(0, .125, 0);
  for (const x of [-.92, .92]) for (const z of AX) {
    const h = new THREE.Group(), w = new THREE.Group(), k = Math.sign(x), rm = metal; w.add(new THREE.Mesh(tyre, trim), new THREE.Mesh(rim, rm)); const d = new THREE.Mesh(dish, trim); d.scale.x = k; d.position.x = k * .04; if (k < 0) d.rotation.y = Math.PI; w.add(d);
    for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(spoke, rm); s.position.x = k * .1; s.rotation.x = i * Math.PI / 4; w.add(s); } h.add(w); h.position.set(x, .39, z); car.add(h); wheels.push(w); if (z < 0) steerers.push(h);
  }
  { // the body is dozens of small parts; draw it as one piece per material
    const by = new Map(); for (const o of [...body.children]) { if (o.material.map) continue; o.updateMatrix(); let g = o.geometry.clone().applyMatrix4(o.matrix); g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); by.set(o.material, [...(by.get(o.material) || []), g]); body.remove(o); }
    for (const [m, l] of by) body.add(new THREE.Mesh(join(l), m));
  }
  car.traverse(o => { if (o.isMesh) o.castShadow = true; });
  /* light on the road, and the shade the car sits in */
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(3, 5.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft, color: '#000', alphaMap: null, transparent: true, opacity: .75, depthWrite: false })); dark.position.y = .1; dark.renderOrder = 3; body.add(dark);
  const tail = halo([-.51, .735, 2.4, .51, .735, 2.4], [1, .12, .14, 1, .12, .14], 1.5, .55); body.add(tail);
  const beamT = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'), d = x.createImageData(128, 256); for (let j = 0; j < 256; j++) for (let i = 0; i < 128; i++) { const t = 1 - j / 255, u = Math.abs(i / 127 - .5) * 2, w = .22 + .7 * t, q = Math.max(0, 1 - Math.pow(u / w, 2)), v = q * Math.pow(1 - t, 1.4) * Math.min(1, t * 12); d.data.set([255, 236, 190, v * 255], (j * 128 + i) * 4); } x.putImageData(d, 0, 0); return new THREE.CanvasTexture(c); })();
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(11, 26).rotateX(-Math.PI / 2).translate(0, .12, -15), new THREE.MeshBasicMaterial({ map: beamT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); beam.renderOrder = 3; body.add(beam);
  return { car, body, wheels, steerers, beam, tail };
}

/* ---------- planets ---------- */
export function planetMat(cols, { bands = 1, seed = 1, rim = '#ffffff', map = null } = {}) {
  const u = { a: { value: C(cols[0]) }, b: { value: C(cols[1]) }, c: { value: C(cols[2]) }, rim: { value: C(rim) }, bands: { value: bands }, seed: { value: seed }, map: { value: map }, sun: { value: new THREE.Vector3(-.75, .45, .5).normalize() } };
  return new THREE.ShaderMaterial({ uniforms: u, toneMapped: false, defines: map ? { MAP: 1 } : {},
    vertexShader: 'varying vec3 p,n,w;varying vec2 q;void main(){p=normalize(position);q=uv;n=normalize(mat3(modelMatrix)*normal);vec4 m=modelMatrix*vec4(position,1.);w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}',
    fragmentShader: `varying vec3 p,n,w;varying vec2 q;uniform vec3 a,b,c,rim,sun;uniform float bands,seed;uniform sampler2D map;${NOISE}
void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);vec3 k;
#ifdef MAP
k=texture2D(map,q).rgb*1.25;
#else
float sw=fbm(vec2(atan(p.x,p.z)*2.+seed,p.y*5.))-.5;float y=p.y*bands+sw*(bands>4.?.9:2.4)+seed;float t=n1(y*1.3)*.6+n1(y*3.7)*.4;k=mix(a,b,smoothstep(.25,.6,t));k=mix(k,c,smoothstep(.58,.8,t));k*=.88+.24*fbm(vec2(atan(p.x,p.z)*9.,p.y*26.));
#endif
float d=dot(N,sun),l=smoothstep(-.16,.75,d);float f=pow(1.-max(dot(N,V),0.),3.);
gl_FragColor=vec4(k*(.035+1.12*l)+rim*f*(.12+.9*smoothstep(-.3,.6,d)),1.);
#include <colorspace_fragment>
}` });
}
export function ringTexture() { const c = document.createElement('canvas'); c.width = 512; c.height = 4; const x = c.getContext('2d'); for (let i = 0; i < 512; i++) { const t = i / 511, gap = t > .52 && t < .58 ? .04 : 1, v = .35 + .65 * rand(Math.floor(i / 5)) * (.6 + .4 * rand(i)); x.fillStyle = `rgba(${255},${205 + 40 * rand(i >> 4)},${150 + 60 * rand(i >> 3)},${v * gap * Math.min(1, t * 9, (1 - t) * 7)})`; x.fillRect(i, 0, 1, 4); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
