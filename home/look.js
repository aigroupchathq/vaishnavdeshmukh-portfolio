/* How the drive looks: sky, land, scenery, the car, the planets. drive.js decides where things are and when. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from './lib/BufferGeometryUtils.js';

export const rand = n => { const q = Math.sin(n * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q); };
/* soft randomness is looked up, not worked out: it is used millions of times a frame */
export const nz = (() => { const d = new Uint8Array(65536); for (let i = 0; i < 65536; i++) d[i] = rand(i * 1.37) * 255; const t = new THREE.DataTexture(d, 256, 256, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return { value: t }; })();
export const NOISE = `
uniform sampler2D nz;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(nz,fract((i+f+.5)/256.)).r;}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}`;

/* ---------- sky: gradient, sun, cloud and three ridges, all in one cheap dome ---------- */
export function makeSky() {
  const c = () => ({ value: new THREE.Color() }), f = v => ({ value: v });
  const u = { sky: c(), top: c(), glow: c(), far: c(), near: c(), sun: f(new THREE.Vector3(0, .2, -1)), disc: f(.05), shape: f(new THREE.Vector3(.1, 0, 3)), stars: f(0), cloud: f(.5), slide: f(0), T: f(0), space: f(0), nz };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1000, 40, 24), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}', // at the very back, and drawn last, so covered sky costs nothing
    fragmentShader: `varying vec3 d;uniform vec3 sky,top,glow,far,near,sun,shape;uniform float disc,stars,cloud,slide,T,space;${NOISE}
vec4 town(float a,float y,float k){float n=46.+k*30.,x=a*n*.5+slide*(3.+k*3.)+k*13.,id=floor(x),f=fract(x),h=(.035+.13*pow(h1(id+k*31.),2.2)+.05*n1(x*.13+k))*shape.x*(1.1-k*.2);float sp=step(.8,h1(id*3.+k))*(1.-smoothstep(.02,.05,abs(f-.5)))*.03;float in1=step(y,h)+step(y,h+sp)*(1.-step(y,h));
vec2 w=vec2(f*5.,y*(310.-k*60.)),wi=floor(w),wf=abs(fract(w)-.5);float on=step(.66,h2(wi+id*7.+k))*step(max(wf.x,wf.y),.34)*step(y,h-.004);return vec4(on,in1,h2(vec2(id,wi.y)),step(abs(y-h-sp),.0012)*step(.001,sp));}
void main(){vec3 v=normalize(d);float y=v.y,a=atan(v.x,-v.z);
vec3 col=mix(sky,top,pow(smoothstep(-.01,.62,y),.62));
float c=max(dot(v,sun),0.);col+=glow*(pow(c,8.)*.05+pow(c,90.)*.16)*(1.-space);
float cl=fbm(vec2(a*2.6+slide*.3+T*.004,y*13.));cl=smoothstep(.5,.78,cl)*smoothstep(.03,.12,y)*(1.-smoothstep(.3,.62,y));
col=mix(col,mix(sky,near,.18)*(.75+.5*cl)+glow*pow(c,30.)*.2,cl*cloud);
float r=acos(min(c,1.));col=mix(col,mix(glow,vec3(1.),.55)*(.8+.45*fbm(v.xy*26.)),(1.-smoothstep(disc*.96,disc+.0005,r))*step(.001,disc));
if(stars>.01){vec2 q=vec2(a*70.,y*90.);vec2 i=floor(q);float s=h2(i);vec2 o=fract(q)-.5-(vec2(h2(i+3.),h2(i+9.))-.5)*.6;col+=stars*smoothstep(.13,.0,length(o))*step(.86,s)*(.35+.65*h2(i+5.))*smoothstep(-.02,.2,y+space);}
if(space>.01){vec3 p=v*3.;float n=fbm(p.xy*1.2+p.z+3.),m=fbm(p.yz*1.7-p.x+n*1.6);col=mix(col,col+far*pow(max(m,0.),2.2)*1.1+near*pow(max(n,0.),3.)*.9,space);}
float g=1.-space;if(shape.x>.01)for(int i=0;i<3;i++){float k=2.-float(i);vec4 q=town(a,y,k);vec3 body=mix(sky*.55,top*.8+sky*.06,1.-k*.3);body=mix(body,sky,(1.-smoothstep(0.,.07,y))*.65);
vec3 lt=mix(vec3(1.,.66,.36),mix(vec3(.6,.8,1.),near,.45),q.z);col=mix(col,body+lt*q.x*(1.05-k*.26)*smoothstep(.0,.03,y)+vec3(1.,.1,.08)*q.w*2.,q.y*g);}
col=mix(col,sky,(1.-smoothstep(-.03,.004,y))*g);
gl_FragColor=vec4(col,1.);}`,
  }));
  m.renderOrder = 6; m.frustumCulled = false; m.u = u; return m;
}

/* ---------- geometry kit ---------- */
const C = c => new THREE.Color(c);
export const move = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
/* colour runs from the shaded underside to the lit top, which is most of what makes a simple shape look painted */
export function paint(g, low, high = low, emit = 0) {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); if (!g.attributes.normal) g.computeVertexNormals(); g.computeBoundingBox();
  const p = g.attributes.position, n = g.attributes.normal, b = g.boundingBox, a = new Float32Array(p.count * 3), l = C(low), h = C(high), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (p.getY(i) - b.min.y) / (b.max.y - b.min.y || 1) * .65 + n.getY(i) * .3 + .05)); t.lerpColors(l, h, emit ? 1 : k); a.set([t.r, t.g, t.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
export const join = list => mergeGeometries(list);
function lump(r, seed, rough = .22, detail = 2) {           // a rounded, uneven mass: leaves, rock, bush
  let g = new THREE.IcosahedronGeometry(r, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + rough * (Math.sin(x * 2.3 / r + seed) * Math.cos(z * 2.7 / r + seed * 1.7) + .6 * Math.sin(y * 4.1 / r + seed * 2.3 + x * 3 / r)); p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g;
}
export const cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n).translate(0, h / 2, 0), box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

export const KIT = {
  tree(seed, dark, light, trunk) {
    const g = [paint(cyl(.22, .42, 3.6), trunk, trunk), paint(move(cyl(.1, .17, 2), 0, 2.4, 0, 0, seed, .7), trunk), paint(move(cyl(.1, .17, 2), 0, 2.2, 0, 0, seed + 2, -.75), trunk)];
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + seed, r = i ? 1.2 + (i % 3) * .55 : 0; g.push(paint(move(lump(1.5 - i * .06, seed + i, .2, i < 5 ? 2 : 1), Math.cos(a) * r, 5 + (i ? Math.sin(i * 1.9) * 1.1 : 1.3), Math.sin(a) * r, 0, 0, 0, 1, .82, 1), dark, light)); }
    return join(g);
  },
  parked() {                                                // a plain saloon for the kerb: colour comes from each car
    const side = (pts, w, a, b, y = 0) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: .07, bevelThickness: .09, bevelSegments: 2 }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return paint(g, a, b); };
    const g = [side([[-2.1, .36], [2.1, .36], [2.2, .6], [2.05, .82], [1, .93], [-1.55, .96], [-2.12, .9], [-2.2, .6]], 1.6, '#888', '#fff'), side([[.95, .95], [.35, 1.42], [-.95, 1.45], [-1.6, .97]], 1.34, '#05070b', '#10151d'), paint(move(box(1.3, .06, 1.1), 0, 1.52, .3), '#ddd', '#fff')];
    for (const x of [-.82, .82]) for (const z of [-1.35, 1.35]) g.push(paint(move(new THREE.CylinderGeometry(.36, .36, .24, 14).rotateZ(Math.PI / 2), x, .36, z), '#050507'), paint(move(new THREE.CylinderGeometry(.2, .2, .26, 10).rotateZ(Math.PI / 2), x, .36, z), '#9a9aa4'));
    for (const x of [-.6, .6]) g.push(paint(move(box(.4, .14, .04), x, .74, 2.29), '#8a0a12', '#8a0a12'), paint(move(box(.36, .13, .04), x, .68, -2.29), '#fff')); g.push(paint(move(box(.5, .12, .03), 0, .55, 2.3), '#fff'));
    return join(g);
  },
  lamp(c, l) { return join([paint(cyl(.07, .13, 6.6, 8), c), paint(move(cyl(.05, .06, 1.8, 6), 0, 6.5, 0, 0, 0, -1.35), c), paint(move(box(1, .12, .34), 2, 6.86, 0), c), paint(move(box(.8, .06, .26), 2, 6.77, 0), l, l, 1)]); },
  ruler(c, tick) { const g = [paint(move(box(1.5, 13, .35), 0, 6.5, 0), c, c)]; for (let i = 0; i < 24; i++) { const w = i % 4 ? .4 : .85; g.push(paint(move(box(w, .07, .05), -.75 + w / 2, .6 + i * .52, .19), tick)); } return join(g); },
  stand(a, b, post) { const g = []; for (let i = 0; i < 7; i++) g.push(paint(move(box(15, .5, 1), 0, .8 + i * .75, -i), a, b)); g.push(paint(move(box(16, .25, 8), 0, 8.6, -3.4, .1), b, b)); for (const x of [-7.4, 0, 7.4]) g.push(paint(move(cyl(.14, .14, 8.6, 8), x, 0, -6.6), post)); return join(g); },
  flag(c, p) { const f = new THREE.PlaneGeometry(1.15, 5, 2, 10), q = f.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getY(i) * 1.3) * .22 * (q.getX(i) + .57)); f.computeVertexNormals(); return join([paint(cyl(.05, .07, 7, 6), p), paint(move(f, .62, 4.3, 0), c, c)]); },
};

/* ---------- soft light ---------- */
const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(.6, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
export function halo(pos, col, size, opacity) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size, map: soft, toneMapped: false, vertexColors: true, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); p.frustumCulled = false; return p; }
/* a soft studio for paint and glass to reflect */
export function makeStudio(renderer) {
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { nz }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;${NOISE}void main(){vec3 v=normalize(d);float y=v.y,a=atan(v.x,-v.z);vec3 c=vec3(.012,.014,.03)+vec3(.05,.03,.07)*smoothstep(.5,0.,abs(y));float id=floor(a*9.);float w=step(.55,h1(id+3.))*bx(fract(a*9.))*smoothstep(.02,.06,y)*(1.-smoothstep(.25,.5,y));vec3 k=mix(vec3(1.,.6,.3),mix(vec3(1.,.2,.35),vec3(.3,.7,1.),h1(id+8.)),step(.4,h1(id)));c+=k*w*2.6;c+=vec3(1.,.72,.45)*9.*smoothstep(.965,.99,dot(v,normalize(vec3(-.35,.9,-.2))));c+=vec3(1.,.72,.45)*7.*smoothstep(.97,.99,dot(v,normalize(vec3(.5,.75,.6))));gl_FragColor=vec4(c,1.);}`.replace('void main', 'float bx(float f){return smoothstep(.1,.2,f)*(1.-smoothstep(.8,.9,f));}void main') })));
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
    for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(spoke, rm); s.position.x = k * .1; s.rotation.x = i * Math.PI / 4; w.add(s); } { const by = new Map(); for (const o of [...w.children]) { o.updateMatrix(); let g = o.geometry.clone().applyMatrix4(o.matrix); g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); by.set(o.material, [...(by.get(o.material) || []), g]); w.remove(o); } for (const [m, l] of by) w.add(new THREE.Mesh(join(l), m)); }
    h.add(w); h.position.set(x, .39, z); car.add(h); wheels.push(w); if (z < 0) steerers.push(h);
  }
  { // the body is dozens of small parts; draw it as one piece per material
    const by = new Map(); for (const o of [...body.children]) { if (o.material.map) continue; o.updateMatrix(); let g = o.geometry.clone().applyMatrix4(o.matrix); g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); by.set(o.material, [...(by.get(o.material) || []), g]); body.remove(o); }
    for (const [m, l] of by) body.add(new THREE.Mesh(join(l), m));
  }
  car.traverse(o => { if (o.isMesh) o.castShadow = true; });
  /* light on the road, and the shade the car sits in */
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(3, 5.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft, color: '#000', alphaMap: null, transparent: true, opacity: .75, depthWrite: false })); dark.position.y = .1; dark.renderOrder = 3; body.add(dark);
  const tail = halo([-.51, .735, 2.4, .51, .735, 2.4], [1, .12, .14, 1, .12, .14], 1.5, .55); body.add(tail);
  const beamT = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'), d = x.createImageData(128, 256); for (let j = 0; j < 256; j++) for (let i = 0; i < 128; i++) { const t = 1 - j / 255, u = Math.abs(i / 127 - .5) * 2, w = .16 + .8 * t, q = Math.pow(Math.max(0, 1 - Math.pow(u / w, 2)), 2), v = q * Math.pow(1 - t, 1.4) * Math.min(1, t * 12); d.data.set([255, 236, 190, v * 255], (j * 128 + i) * 4); } x.putImageData(d, 0, 0); return new THREE.CanvasTexture(c); })();
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(11, 26).rotateX(-Math.PI / 2).translate(0, .12, -15), new THREE.MeshBasicMaterial({ map: beamT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); beam.renderOrder = 3; body.add(beam);
  return { car, body, wheels, steerers, beam, tail };
}

/* ---------- planets ---------- */
export function planetMat(cols, { bands = 1, seed = 1, rim = '#ffffff', map = null } = {}) {
  const u = { a: { value: C(cols[0]) }, b: { value: C(cols[1]) }, c: { value: C(cols[2]) }, rim: { value: C(rim) }, bands: { value: bands }, seed: { value: seed }, map: { value: map }, nz, sun: { value: new THREE.Vector3(-.75, .45, .5).normalize() } };
  return new THREE.ShaderMaterial({ uniforms: u, toneMapped: false, defines: map ? { MAP: 1 } : {},
    vertexShader: 'varying vec3 p,n,w;varying vec2 q;void main(){p=normalize(position);q=uv;n=normalize(mat3(modelMatrix)*normal);vec4 m=modelMatrix*vec4(position,1.);w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}',
    fragmentShader: `varying vec3 p,n,w;varying vec2 q;uniform vec3 a,b,c,rim,sun;uniform float bands,seed;uniform sampler2D map;${NOISE}
void main(){vec3 N=normalize(n),V=normalize(cameraPosition-w);vec3 k;
#ifdef MAP
k=texture2D(map,q).rgb*1.25;
#else
float sw=fbm(vec2(atan(p.x,p.z)*2.+seed,p.y*5.))-.5;float y=p.y*bands+sw*(bands>4.?.9:2.4)+seed;float t=n1(y*1.3)*.6+n1(y*3.7)*.4;k=mix(a,b,smoothstep(.25,.6,t));k=mix(k,c,smoothstep(.58,.8,t));k*=.88+.24*fbm(vec2(atan(p.x,p.z)*9.,p.y*26.));
#endif
float d=dot(N,sun),l=smoothstep(-.16,.75,d);float f=pow(clamp(1.-dot(N,V),0.,1.),3.);
gl_FragColor=vec4(k*(.035+1.12*l)+rim*f*(.12+.9*smoothstep(-.3,.6,d)),1.);
}` });
}
export function ringTexture() { const c = document.createElement('canvas'); c.width = 512; c.height = 4; const x = c.getContext('2d'); for (let i = 0; i < 512; i++) { const t = i / 511, gap = t > .52 && t < .58 ? .04 : 1, v = .35 + .65 * rand(Math.floor(i / 5)) * (.6 + .4 * rand(i)); x.fillStyle = `rgba(${255},${205 + 40 * rand(i >> 4)},${150 + 60 * rand(i >> 3)},${v * gap * Math.min(1, t * 9, (1 - t) * 7)})`; x.fillRect(i, 0, 1, 4); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
