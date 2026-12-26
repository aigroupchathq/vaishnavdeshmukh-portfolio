/* The city after rain: wet road, buildings, signs, bridge and tunnel. drive.js decides where the car is; this decides what's there. */
import * as THREE from 'three';
import { NOISE, nz, KIT, paint, join, move, cyl, box, rand, halo } from './look.js';

export const LAMP = 26, KERB = 7.8;                         // a street lamp every 26 m, on alternate sides
const FOG = 'uniform vec3 haze;uniform vec2 fogR;vec3 mist(vec3 c,float d){float f=smoothstep(fogR.x,fogR.y,d);return mix(c,haze,f);}';
/* one set of uniforms shared by everything in the street, so a district changes everywhere at once */
export const U = { haze: { value: new THREE.Color() }, fogR: { value: new THREE.Vector2(20, 300) }, neon: { value: new THREE.Color() }, road: { value: new THREE.Color() }, T: { value: 0 }, water: { value: 0 }, race: { value: 0 }, dry: { value: 0 }, mirror: { value: null }, mm: { value: new THREE.Matrix4() }, lampOn: { value: 1 }, nz };

/* ---------- mirror: the street drawn once more from under the road, small and soft ---------- */
export function makeMirror() {
  const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }), eye = new THREE.PerspectiveCamera(), n = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), l = new THREE.Vector3(), up = new THREE.Vector3(), R = new THREE.Matrix4();
  U.mirror.value = rt.texture;
  return { rt, render(renderer, scene, cam) {
    cam.updateMatrixWorld(); p.setFromMatrixPosition(cam.matrixWorld); R.extractRotation(cam.matrixWorld); l.set(0, 0, -1).applyMatrix4(R).add(p); up.set(0, 1, 0).applyMatrix4(R).reflect(n);
    eye.position.set(p.x, -p.y, p.z); eye.up.copy(up); eye.lookAt(l.x, -l.y, l.z); eye.near = cam.near; eye.far = cam.far; eye.updateMatrixWorld(); eye.projectionMatrix.copy(cam.projectionMatrix); eye.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    U.mm.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    renderer.setRenderTarget(rt); renderer.render(scene, eye);
  } };
}

/* ---------- road, pavement and water, all in one surface ---------- */
export function wetMaterial(taps) {
  return new THREE.ShaderMaterial({ uniforms: U, defines: { TAPS: taps, MIRROR: '1.' }, toneMapped: false,
    vertexShader: 'attribute vec2 along;varying vec2 al;varying vec3 wp;varying vec4 mu;uniform mat4 mm;void main(){al=along;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;mu=mm*w;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec2 al;varying vec3 wp;varying vec4 mu;uniform vec3 neon,road;uniform float T,water,race,dry,lampOn;uniform sampler2D mirror;${NOISE}${FOG}
void main(){vec3 v=wp-cameraPosition;float dist=length(v),x=al.x,ax=abs(x),near=1.-smoothstep(10.,55.,dist),aa=.015+dist*.0016;
float wide=mix(7.8,5.2,race),pave=smoothstep(wide-aa,wide+aa,ax),wet=fbm(wp.xz*.12),puddle=smoothstep(.47,.6,wet);
float fine=n2(wp.xz*21.)*.5+n2(wp.xz*8.)*.5,patchy=n2(vec2(x*.35,al.y*.08));
vec3 c=road*(.55+.5*patchy+(fine-.5)*.7*near);
float tyre=exp(-pow((ax-1.05)*2.4,2.));c*=1.-.25*tyre;
float seam=1.-smoothstep(.0,.02+aa,abs(ax-2.6-.12*n1(al.y*.4)));c*=1.-.4*seam*near;
float dash=smoothstep(.54,.5,abs(fract(al.y/9.)-.5)*2.);
float ln=(1.-smoothstep(.08,.08+aa,ax))*dash+(1.-smoothstep(.06,.06+aa,abs(ax-4.72)));
ln+=(1.-race)*(1.-smoothstep(.05,.05+aa,abs(fract(al.y/6.5)-.5)*6.5))*step(4.72,ax)*step(ax,7.3)*.7;
c=mix(c,vec3(.62,.6,.56),clamp(ln,0.,1.)*(1.-pave)*(.55+.45*step(.3,fine)));
vec2 mh=vec2(x-1.9*sign(sin(floor(al.y/47.)*7.)),mod(al.y,47.)-23.);float man=length(mh);c=mix(c,vec3(.045)*(1.+step(.5,fract(mh.x*6.))*step(.5,fract(mh.y*6.))),1.-smoothstep(.42,.44+aa,man));
vec2 sl=vec2(x/1.1,al.y/1.6+step(.5,fract(floor(x/1.1)*.5))*.5);vec2 sf=abs(fract(sl)-.5);float joint=smoothstep(.5-.03-aa,.5-.005,max(sf.x,sf.y))*near;
vec3 pv=vec3(.085,.085,.1)*(.7+.6*h2(floor(sl)))*(1.-.6*joint)*(.8+.4*fine);c=mix(c,pv,pave);
float k=floor(al.y/26.+.5),side=mod(k,2.)*2.-1.;vec2 d=vec2(x-side*5.9,al.y-k*26.);float pool=exp(-dot(d*d,vec2(1./26.,1./34.)))*lampOn;
c*=vec3(.16)+haze*1.6+vec3(1.,.66,.36)*pool*3.3+neon*.55*smoothstep(4.,12.,ax)*(1.-race)+race*vec3(.9,.6,.8);
vec2 uv=mu.xy/mu.w;float cosv=clamp(-v.y/dist,0.,1.),fr=mix(.16,1.,pow(1.-cosv,3.2));
float rough=mix(1.,.1,puddle);rough=mix(rough,.8,pave*.7);rough=mix(rough,1.35,dry);
float sea=water*smoothstep(8.6,8.8,ax);vec2 rip=vec2(n2(wp.xz*vec2(.9,.35)+T*.35)-.5,n2(wp.xz*vec2(.6,1.3)-T*.3)-.5);
vec2 jit=mix(vec2(fine-.5,n2(wp.zx*6.)-.5)*rough*.018*(1.-smoothstep(12.,70.,dist)),rip*.05,sea);float len=mix(rough*.075,.05,sea);
vec3 r=vec3(0.);float ws=0.;for(int i=0;i<TAPS;i++){float q=(float(i)+h2(gl_FragCoord.xy*.37)*.9)/float(TAPS)-.45;float w=1.-abs(q);r+=texture2D(mirror,clamp(uv+jit+vec2(jit.x*q*2.,q*len),.002,.998)).rgb*w;ws+=w;}r/=ws;
float amt=MIRROR*fr*mix(mix(.62,1.,puddle),.5,pave)*(1.-dry*.75);
c=mix(c,vec3(.006,.01,.022)+haze*.12,sea);amt=mix(amt,mix(.55,1.,fr),sea);amt*=1.-smoothstep(.2,2.5,wp.y);
c=c*(1.-amt*.55)+r*amt;
gl_FragColor=vec4(mist(c,dist),1.);}` });
}

/* ---------- buildings: one box each; every window, room, shopfront and brick is drawn by the surface ---------- */
function wallMaterial() {
  return new THREE.ShaderMaterial({ uniforms: U, toneMapped: false,
    vertexShader: 'attribute vec4 info;varying vec3 P,N,wp;flat varying vec3 S,C;flat varying vec4 I;void main(){S=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));P=position*S;N=normal;I=info;C=instanceColor;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 P,N,wp;flat varying vec3 S,C;flat varying vec4 I;uniform float T;${NOISE}${FOG}
float bx(float f,float a,float b,float e){return smoothstep(a-e,a+e,f)*(1.-smoothstep(b-e,b+e,f));}
void main(){float dist=length(wp-cameraPosition);bool sideX=abs(N.x)>.5;float W=sideX?S.z:S.x,u=(sideX?P.z*sign(N.x):P.x*sign(N.z))+W*.5,y=P.y,seed=I.x*61.+(sideX?0.:9.);
vec3 brick=mix(vec3(.17,.075,.06),mix(vec3(.13,.13,.15),vec3(.2,.17,.14),h1(I.x*9.)),step(.42,I.w));
if(abs(N.y)>.5){gl_FragColor=vec4(mist(vec3(.012)+haze*.35,dist),1.);return;}
float near=1.-smoothstep(16.,60.,dist);
float course=smoothstep(.42,.5,abs(fract(y*4.)-.5))+smoothstep(.45,.5,abs(fract(u*1.6+step(.5,fract(y*2.))*.5)-.5));
vec3 wall=brick*(.75+.5*n2(vec2(u,y)*.7+seed))*(1.-.35*clamp(course,0.,1.)*near*step(I.w,.6));wall*=1.-.35*n2(vec2(u*2.3+seed,y*.18));
float street=exp(-y*.17);vec3 lit=haze*1.1+vec3(.05,.05,.07)+vec3(1.,.62,.34)*street*.95+C*(exp(-abs(y-5.)*.24)*.8+.05);
vec3 c=wall*lit;float base=I.z>.5?4.5:0.,F=3.25;
if(y>base){float st=I.y,cw=st<1.?2.3:st<2.?3.4:1.7,n=max(2.,floor(W/cw)),cu=u/W*n,fy=(y-base)/F;vec2 id=vec2(floor(cu),floor(fy)),f=fract(vec2(cu,fy));float eu=fwidth(cu)+.004,ev=fwidth(fy)+.004,far=smoothstep(.35,.9,max(eu,ev));
float x0=st<1.?.22:st<2.?.05:.05,y0=st<1.?.26:st<2.?.34:.07,y1=st<1.?.82:st<2.?.86:.95;
float w=mix(bx(f.x,x0,1.-x0,eu)*bx(f.y,y0,y1,ev),(1.-2.*x0)*(y1-y0),far)*step(y,S.y-.9);
float q=h2(id+seed),fl=h1(id.y+seed*3.),on=st<2.?step(.6,q):step(.5,fl)*step(.22,q);
vec3 tone=mix(vec3(1.,.58,.26),vec3(.62,.8,1.),step(.62,h2(id*1.7+seed+4.)));if(st>=2.)tone=mix(vec3(.75,.88,1.),vec3(1.,.74,.45),step(.6,fl));tone=mix(tone,C,step(.9,h2(id+seed*2.+1.)));
float px=(f.x-x0)/(1.-2.*x0),py=(f.y-y0)/(y1-y0);
float room=.35+.75*smoothstep(0.,1.,py);room*=1.-.55*near*smoothstep(.5,.62,n2(vec2(px*3.+q*40.,py*2.4+q*17.)))*step(py,.6);
float blind=step(1.-h2(id+seed+8.)*.75,py);room*=mix(1.,.55+.25*step(.5,fract(py*13.)),blind*(1.-far));
float bar=(st<1.?max(bx(px,.47,.53,.02),bx(py,.6,.66,.02)):bx(fract(px*2.),.0,.05,.03))*(1.-far)*near;
vec3 glass=haze*.45+C*.05*py+vec3(.006,.009,.014);vec3 win=mix(glass,tone*room*(.3+.95*h2(id+seed+2.)),on);win*=1.-.75*bar;
c=mix(c,win,w);
float sill=bx(f.y,y0-.07,y0-.01,ev)*step(st,.99)*bx(f.x,x0-.04,1.-x0+.04,eu)*(1.-far);c+=wall*sill*1.3*lit;
}else{float n=max(1.,floor(W/5.)),cu=u/W*n,id=floor(cu),f=fract(cu),e=fwidth(cu)+.004,m=fwidth(y)+.01;float q=h2(vec2(id,seed));
vec3 tone=mix(vec3(1.,.7,.42),mix(C,vec3(1.),.35),step(.45,q));float open=step(.16,h1(q*31.+seed));
float gl=bx(f,.07,.93,e)*bx(y,.55,3.15,m);float door=bx(f,.42,.58,e)*bx(y,.08,3.15,m);gl=max(gl,door);
float fx=(f-.5)*W/n,hs=h1(q*17.+seed*2.);vec3 back=tone*mix(vec3(.5,.36,.27),vec3(.42,.46,.52),step(.6,hs))*(.35+.6*smoothstep(.5,3.1,y));
float row=(y-.95)/.62,ri=floor(row),rf=fract(row),ic=floor(fx*(3.2+hs*3.)),ix=fract(fx*(3.2+hs*3.)),ih=.35+.5*h2(vec2(ic,ri+seed));
float item=step(rf,ih)*bx(ix,.1,.9,e*8.)*step(.18,h2(vec2(ic+5.,ri+q)))*step(0.,row)*step(row,3.);vec3 goods=.5+.5*cos(6.283*(h2(vec2(ic,ri*3.+seed))+vec3(0.,.33,.62)));goods=mix(goods,vec3(dot(goods,vec3(.33))),.45)*tone;
back=mix(back,goods*goods*(.25+.4*rf/ih),item*near);back*=1.-.7*step(.9,rf)*step(0.,row)*step(row,3.)*near;
float cnt=step(y,1.05)*bx(fx,-1.6,.9,.03);back=mix(back,tone*vec3(.12,.075,.05)*(1.+.8*step(.98,y)),cnt*step(.35,hs));
vec2 man=vec2(fx-(hs-.5)*3.,y-1.72);float who=max(1.-smoothstep(.14,.17,length(man)),bx(man.x,-.25,.25,.05)*step(man.y,-.2));back=mix(back,vec3(.018,.014,.016),who*step(.5,h1(q*43.))*.92);
vec3 in1=back;for(float j=-1.;j<2.;j++){vec2 pd=vec2(fx-j*1.35,y-2.72);in1+=tone*(1.5*(1.-smoothstep(.09,.13,length(pd)))+.3*exp(-dot(pd,pd)*3.));}
in1*=.95;in1*=1.-.85*(bx(f,.405,.42,e)+bx(f,.58,.595,e));in1+=haze*.12;
vec3 shut=vec3(.05,.05,.06)*(.6+.5*step(.5,fract(y*5.)))*lit*2.;c=mix(c,mix(shut,in1,open),gl);
float band=bx(y,3.3,4.25,m)*bx(f,.03,.97,e);c=mix(c,vec3(.015)+C*.05,band);c+=C*2.2*bx(y,4.27,4.36,m)*bx(f,.03,.97,e)*step(.4,q);}
float top=S.y-y;c+=wall*lit*1.2*bx(top,.55,.75,.05);if(I.w>.72)c+=C*3.2*bx(top,.12,.3,.05+dist*.0008);
gl_FragColor=vec4(mist(c,dist),1.);}` });
}

/* ---------- lettering for signs, tinted by each sign's own colour ---------- */
const TALL = ['OPEN', 'BOOKS', 'CHAI', 'HOTEL', 'CAFÉ', 'RADIO', 'TYRES', 'PRINT', 'MUSIC', 'DINER', 'LATE', 'FILM'], WIDE = ['Open late', 'चाय', 'Books and maps', 'Tyres', 'Flowers', 'Repairs', 'Print room', 'Night school', 'किताबें', 'Noodles', 'Records', 'Garage', 'Keys cut', 'Corner shop', 'Tailor', 'Taxi'];
function atlas(list, nx, ny, w, h, tall) {
  const c = document.createElement('canvas'); c.width = nx * w; c.height = ny * h; const x = c.getContext('2d'); x.fillStyle = '#08080c'; x.fillRect(0, 0, c.width, c.height); x.textAlign = 'center'; x.textBaseline = 'middle';
  list.forEach((t, i) => { const X = (i % nx) * w, Y = Math.floor(i / nx) * h; x.save(); x.translate(X, Y); x.shadowColor = '#fff'; x.strokeStyle = x.fillStyle = '#fff';
    if (tall) { x.lineWidth = 5; x.shadowBlur = 14; x.globalAlpha = .85; x.beginPath(); x.roundRect(14, 14, w - 28, h - 28, 22); x.stroke(); x.globalAlpha = 1; const L = [...t], st = (h - 70) / L.length; x.font = `800 condensed ${Math.min(st * .98, w * .74)}px Anek`; L.forEach((l, k) => x.fillText(l, w / 2, 41 + st * (k + .5))); }
    else { x.shadowBlur = 12; let z = h * .66; x.font = `750 ${z}px Anek`; const m = x.measureText(t).width; if (m > w * .86) x.font = `750 ${z * w * .86 / m}px Anek`; x.fillText(t, w / 2, h * .54); }
    x.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const signMaterial = (map, nx, ny) => new THREE.ShaderMaterial({ uniforms: { ...U, map: { value: map }, n: { value: new THREE.Vector2(nx, ny) } }, toneMapped: false, side: 2,
  vertexShader: 'attribute float cell;uniform vec2 n;varying vec2 q;varying vec3 wp;flat varying vec3 C;flat varying float k;void main(){k=cell;q=(uv+vec2(mod(cell,n.x),n.y-1.-floor(cell/n.x)))/n;C=instanceColor;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `uniform sampler2D map;uniform float T;varying vec2 q;varying vec3 wp;flat varying vec3 C;flat varying float k;${NOISE}${FOG}void main(){float a=texture2D(map,q).r;float fl=1.-.5*step(.93,h1(floor(T*9.)+k*7.+floor(wp.x)))*step(.8,h1(floor(wp.z*.1)));vec3 c=vec3(.01)+C*.06+mix(C,vec3(1.),smoothstep(.75,1.,a)*.45)*a*1.7*fl;float d=length(wp-cameraPosition);gl_FragColor=vec4(mist(c,d*.8),1.);}` });

/* which light belongs to which stretch of road */
const HUES = [[330, ['#ff2f3d', '#ff7a3c', '#ff4f7a', '#ffd9b0']], [528, ['#19e88f', '#6dffc0', '#d8ff8a', '#fff0c8']], [745, ['#8f5bff', '#c79bff', '#5b7bff', '#ffd9f4']], [965, ['#ffab1f', '#ff7a1a', '#ffe08a', '#ff4a2a']], [1110, ['#2fd8ff', '#a8ff3a', '#40ffc0', '#ffffff']], [9999, ['#ff6a1a', '#ff9a4a']]];
const hue = (s, r) => { const l = HUES.find(h => s < h[0])[1]; return l[Math.floor(r * l.length)]; };
/* how far the fronts stand back, side by side; 0 means nothing is built there */
const front = (s, side) => s > 1100 ? 0 : s > 236 && s < 318 ? 15 : s > 486 && s < 534 && side > 0 ? 34 : s > 335 && s < 462 ? 18 : 11.6;

export function makeCity(scene, place, low) {
  const O = new THREE.Object3D(), c = new THREE.Color(), few = low ? .65 : 1, solid = new THREE.MeshLambertMaterial({ vertexColors: true, side: 2 }), gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .1 });
  O.rotation.order = 'YXZ'; const parts = [];
  /* everything is cut into lengths of road, so only what's near is drawn */
  const CUT = 170, keep = (o, a, b) => { o.frustumCulled = false; scene.add(o); parts.push([o, a, b]); return o; };
  const lay = (geo, mat, list, extra, pre) => { const by = new Map(); for (const i of list) { const k = Math.floor(i.s / CUT); by.has(k) ? by.get(k).push(i) : by.set(k, [i]); }
    for (const [k, l] of by) { const g = extra ? geo.clone() : geo, im = new THREE.InstancedMesh(g, mat, l.length); if (pre) l.sort((a, b) => a.s - b.s); l.forEach((i, n) => { im.setMatrixAt(n, i.m); im.setColorAt(n, i.c); }); if (extra) for (const [name, size] of Object.entries(extra)) { const a = new Float32Array(l.length * size); l.forEach((i, n) => a.set(size === 1 ? [i[name]] : i[name], n * size)); g.setAttribute(name, new THREE.InstancedBufferAttribute(a, size)); } if (pre) { const p = new THREE.InstancedMesh(geo, pre, l.length); p.instanceMatrix = im.instanceMatrix; p.renderOrder = -2; keep(p, k * CUT, (k + 1) * CUT); } keep(im, k * CUT, (k + 1) * CUT); } };
  const at = (s, lat, y = 0, ry = 0, sx = 1, sy = sx, sz = sx) => { place(O, s, lat, y); O.rotation.y += ry; O.scale.set(sx, sy, sz); O.updateMatrix(); return O.matrix.clone(); };
  const glow = (list, size, op) => { const by = new Map(); for (const g of list) { const k = Math.floor(g[0] / CUT); by.has(k) ? by.get(k).push(g) : by.set(k, [g]); } for (const [k, l] of by) keep(halo(l.flatMap(g => { place(O, g[0], g[1], g[2]); return O.position.toArray(); }), l.flatMap(g => c.set(g[3]).toArray()), size, op), k * CUT, (k + 1) * CUT); };

  /* ---- streets ---- */
  const walls = [], tall = [], wide = [], awn = [], tanks = [], tips = []; let n = 0;
  for (const side of [-1, 1]) for (let s = -46; s < 1104;) {
    const r = k => rand(n * 3.71 + k * 1.93 + side), w = 9 + r(1) * 7, m = s + w / 2, F = front(m, side); if (!F) break; const d = 11 + r(2) * 4, h = 11 + Math.pow(r(3), 1.6) * 24, col = new THREE.Color(hue(m, r(4))), style = Math.floor(r(5) * 3);
    walls.push({ s: m, m: at(m, side * (F + d / 2), 0, 0, d, h, w - .25), c: col, info: [r(6), style, 1, r(7)] });
    if (h > 17 && r(8) > .35) { const h2 = 5 + r(9) * 12; walls.push({ s: m, m: at(m, side * (F + d / 2 + 1.4), h, 0, d * .66, h2, w * .66), c: col, info: [r(10), (style + 1) % 3, 0, r(11)] }); tips.push([m, side * (F + d / 2 + 1.4), h + h2 + 3.2, '#ff2a2a']); }
    else if (r(8) < .3) tanks.push({ s: m, m: at(m, side * (F + d * .45), h, r(9) * 3), c: new THREE.Color('#ffffff') });
    if (r(12) > .32) tall.push({ s: m, m: at(s + w * (.2 + r(13) * .6), side * (F - .95), 7.3 + r(14) * 2.6, 0, 1.5, 4.5, 1), c: new THREE.Color(hue(m, r(15))), cell: Math.floor(r(16) * 12) });
    if (r(17) > .2) wide.push({ s: m, m: at(m, side * (F - .08), 3.78, side > 0 ? -Math.PI / 2 : Math.PI / 2, Math.min(w * .62, 6.4), .92, 1), c: new THREE.Color(hue(m, r(18))).lerp(new THREE.Color('#fff'), .35), cell: Math.floor(r(19) * 16) });
    if (r(20) > .6) awn.push({ s: m, m: at(m + (r(21) - .5) * 3, side * (F - .7), 3.1, 0, 1, 1, 3.6), c: new THREE.Color(hue(m, r(22))).multiplyScalar(.8) });
    s += w; n++;
  }
  for (const side of [-1, 1]) for (let s = -20; s < 1420; s += 17) { const r = k => rand(n * 2.37 + k * 5.1), river = s > 1085 && s < 1335, F = river ? 95 + r(1) * 70 : 38 + r(1) * 46, w = 13 + r(2) * 9, h = river ? 22 + r(3) * 62 : 32 + Math.pow(r(3), 1.5) * 62; n++; if (s > 1335) continue; walls.push({ s, m: at(s, side * F, 0, 0, w, h, w), c: new THREE.Color(hue(Math.min(s, 1105), r(4))), info: [r(5), 1 + Math.floor(r(6) * 2), 0, r(7)] }); if (r(8) > .5) tips.push([s, side * F, h + 1.5, '#ff2a2a']); }
  lay(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), wallMaterial(), walls, { info: 4 }, new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2, fog: false })); // shapes first, surfaces second: a hidden wall is never painted
  const plane = new THREE.PlaneGeometry(1, 1); lay(plane, signMaterial(atlas(TALL, 6, 2, 170, 510, true), 6, 2), tall, { cell: 1 }); lay(plane, signMaterial(atlas(WIDE, 4, 4, 512, 96), 4, 4), wide, { cell: 1 });
  lay(paint(move(box(1.5, .06, 1), 0, 0, 0, 0, 0, 0), '#999', '#fff'), solid, awn);
  lay(join([paint(cyl(1.3, 1.3, 2.3, 14).translate(0, 1.3, 0), '#2a1c18', '#4a332a'), paint(new THREE.ConeGeometry(1.45, .9, 14).translate(0, 4, 0), '#1c1c24'), ...[0, 1, 2, 3].map(i => paint(move(cyl(.06, .06, 1.4, 5), Math.cos(i * 1.57) * .9, 0, Math.sin(i * 1.57) * .9), '#111'))]), solid, tanks); glow(tips, 5, .8);

  /* ---- lamps, wherever there is a street ---- */
  const lamps = [], heads = []; for (let k = -1; k * LAMP < 1325; k++) { const side = (((k % 2) + 2) % 2) * 2 - 1, s = k * LAMP; if (k === 10 || k === 11) continue; lamps.push({ s, m: at(s, side * 8.5, 0, side > 0 ? Math.PI : 0, 1.1), c: new THREE.Color('#fff') }); heads.push([s, side * 6.3, 7.35, '#ffb46a']); }
  lay(KIT.lamp('#191a22', '#ffe2b8'), new THREE.MeshBasicMaterial({ vertexColors: true }), lamps); glow(heads, 7, .75);

  /* ---- parked cars, planted trees, bollards ---- */
  const parked = [], trees = [], posts = [], cols = ['#c8ccd6', '#7d1420', '#1c2a4a', '#e6e0d0', '#2c4a42', '#3a3a44', '#b0742a'];
  const clear = s => (s > 14 && s < 48) || (s > 78 && s < 320) || (s > 340 && s < 460) || (s > 604 && s < 726) || (s > 768 && s < 915) || (s > 1006 && s < 1052) || s > 1095;
  for (let i = 0, s = -14; s < 1100; s += 6.5, i++) for (const side of [-1, 1]) if (!clear(s) && rand(i * 5.3 + side) > .42) { const k = rand(i * 2.1 + side * 7); parked.push({ s, m: at(s + 3.2, side * 6.35, 0, side < 0 ? Math.PI : 0, .95 + k * .1), c: new THREE.Color(cols[Math.floor(k * 7)]) }); }
  lay(KIT.parked(), gloss, parked); glow(parked.filter((_, i) => i % 5 === 0).flatMap(p => []), 1, 1);
  for (let i = 0, s = -30; s < 1100; s += 9, i++) for (const side of [-1, 1]) { const vedic = s > 330 && s < 535; if (Math.abs(s % LAMP) < 3) continue; if (rand(i * 1.7 + side * 3) > (vedic ? .2 : .72)) trees.push({ s, m: at(s, side * (vedic ? 14.6 + rand(i) * 2 : 9.6), 0, i, vedic ? .95 + rand(i + 4) * .35 : .62), c: new THREE.Color(vedic ? '#8effc4' : hue(s, .1)).lerp(new THREE.Color('#fff'), vedic ? .1 : .45) }); }
  lay(KIT.tree(3, '#5aa06a', '#0d2a20', '#2a1c14'), leafy(), trees);
  for (let s = 750; s < 962; s += 3) for (const side of [-1, 1]) posts.push({ s, m: at(s, side * 8.4), c: new THREE.Color('#fff') }); lay(join([paint(cyl(.09, .11, .8, 8), '#15151c'), paint(move(cyl(.095, .095, .08, 8), 0, .62, 0), '#ffb03a', '#ffb03a', 1)]), new THREE.MeshBasicMaterial({ vertexColors: true }), posts);

  /* ---- Hidden Leaf: bulbs and marigold garlands strung over the market ---- */
  { const b = [], lines = [], v = new THREE.Vector3(); for (let s = 750, i = 0; s < 960; s += 9, i++) { let last; for (let k = 0; k <= 26; k++) { const t = k / 26, lat = (t * 2 - 1) * 11.4, y = 8.6 - 2 * 4 * t * (1 - t) + (i % 2) * .7, q = s + (i % 2 ? t * 5 : (1 - t) * 5); b.push({ s, m: at(q, lat, y, 0, i % 3 ? .13 : .2), c: new THREE.Color(i % 3 ? ['#ffd9a0', '#ffb347', '#ffe9c4'][k % 3] : ['#ff7a12', '#ffb01f'][k % 2]).multiplyScalar(i % 3 ? 2.2 : 1.1) }); v.copy(O.position); if (last) lines.push(...last, v.x, v.y, v.z); last = v.toArray(); } } lay(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), b); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); keep(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#1a120c' })), 745, 965); }
  /* ---- Rulers Language: measures of light ---- */
  { const l = []; for (let i = 0; i < 14; i++) for (const side of [-1, 1]) { const s = 545 + i * 14; l.push({ s, m: at(s, side * 9.7, 0, side > 0 ? -.4 : .4, .62), c: new THREE.Color(i % 3 ? '#b79bff' : '#ffffff').multiplyScalar(.9) }); } lay(KIT.ruler('#241a44', '#ffffff'), new THREE.MeshBasicMaterial({ vertexColors: true }), l); }

  /* ---- iTHINK: a long bridge over the river ---- */
  { const rail = [], bulbs = [], gl = [], A = 1112, B = 1318, tw = [1148, 1282]; for (let s = A; s < B; s += 3) for (const side of [-1, 1]) rail.push({ s, m: at(s + 1.5, side * 8.7), c: new THREE.Color('#fff') });
    lay(join([paint(box(.1, 1.15, .1).translate(0, .57, -1.5), '#232a4a'), paint(box(.12, .1, 3.05).translate(0, 1.15, 0), '#3a4474'), paint(box(.05, .05, 3.05).translate(0, .7, 0), '#232a4a'), paint(box(.05, .05, 3.05).translate(0, .35, 0), '#232a4a'), paint(box(.7, .5, 3.05).translate(0, -.1, 0), '#12162c')]), solid, rail);
    for (const t of tw) { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: '#2a3158', emissive: '#0a0d22' }); for (const side of [-1, 1]) { const p = new THREE.Mesh(box(1.3, 31, 1.6).translate(0, 15.5, 0), m); p.position.x = side * 9.6; g.add(p); } for (const y of [15, 28]) { const p = new THREE.Mesh(box(20, 1.3, 1.2), m); p.position.y = y; g.add(p); } place(g, t); keep(g, t - 10, t + 10); for (const side of [-1, 1]) for (const y of [15, 28, 31]) gl.push([t, side * 9.6, y, '#ff8fd0']); }
    for (const side of [-1, 1]) for (let s = A - 6; s < B + 8; s += 1.7) { const mid = (tw[0] + tw[1]) / 2, half = (tw[1] - tw[0]) / 2, y = s < tw[0] ? 31 * Math.pow((s - A + 6) / (tw[0] - A + 6), 1.5) + 1 : s > tw[1] ? 31 * Math.pow((B + 8 - s) / (B + 8 - tw[1]), 1.5) + 1 : 3.4 + 27.6 * Math.pow((s - mid) / half, 2); bulbs.push({ s, m: at(s, side * 9.6, y, 0, .13), c: new THREE.Color(['#ffb0e4', '#c9b4ff', '#ffffff'][Math.floor(s) % 3]).multiplyScalar(2) }); }
    lay(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), bulbs); glow(gl, 8, .7);
    const lan = [], lg = []; for (let i = 0; i < 70 * few; i++) { const r = k => rand(i * 3.7 + k * 5.1 + 8), s = 1118 + r(1) * 195, lat = (i % 2 ? 1 : -1) * (13 + Math.pow(r(2), 1.4) * 60), h = .35 + Math.pow(r(3), 3) * 16, k = ['#ffc27a', '#ff8fb8', '#ffd9a0', '#a9b4ff'][i % 4]; lan.push({ s, m: at(s, lat, h, r(5) * 6, .5 + r(4) * .5), c: new THREE.Color(k) }); lg.push([s, lat, h + .4, k]); }
    lay(join([paint(new THREE.CylinderGeometry(.42, .3, .9, 8).translate(0, .45, 0), '#fff', '#fff', 1)]), new THREE.MeshBasicMaterial({ vertexColors: true }), lan); glow(lg, 5, .55); }

  /* ---- The Driver of God: the tunnel ---- */
  { const A = 1336, B = 1452, R = 9, pos = [], al = [], ix = [], N = 26, M = 60; for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) { const s = A + (B - A) * i / M, a = Math.PI * j / N; place(O, s, -Math.cos(a) * R, Math.sin(a) * R * .92); pos.push(...O.position.toArray()); al.push(j / N, s); if (i < M && j < N) { const q = i * (N + 1) + j; ix.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('along', new THREE.Float32BufferAttribute(al, 2)); g.setIndex(ix);
    keep(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, side: 2, toneMapped: false, vertexShader: 'attribute vec2 along;varying vec2 al;varying vec3 wp;void main(){al=along;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec2 al;varying vec3 wp;${NOISE}${FOG}void main(){float d=length(wp-cameraPosition),near=1.-smoothstep(10.,45.,d),z=abs(fract(al.y/8.)-.5)*8.,e=.03+d*.002;vec2 t=vec2(al.x*64.,al.y*2.4);vec2 f=abs(fract(t)-.5);float j=smoothstep(.44,.5,max(f.x,f.y))*near;vec3 c=vec3(.2,.13,.1)*(.7+.5*h2(floor(t)))*(1.-.6*j);float ring=4.-z;c*=vec3(.12,.05,.03)+vec3(1.,.42,.12)*1.15*exp(-ring*.9)+vec3(1.,.5,.2)*.35*exp(-abs(al.x-.5)*9.);c+=vec3(1.,.36,.08)*2.*(1.-smoothstep(.1,.1+e,ring));float st=min(abs(al.x-.1),abs(al.x-.9));c+=vec3(1.,.6,.32)*1.*(1.-smoothstep(.0035,.0035+e*.06,st));gl_FragColor=vec4(mist(c,d*.7),1.);}` })), A - 4, B);
    for (const [s, w] of [[A, 1], [B, -1]]) { const sh = new THREE.Shape([[-46, 0], [-46, 19], [-30, 25], [30, 25], [46, 19], [46, 0]].map(p => new THREE.Vector2(...p))), ho = new THREE.Path(); ho.moveTo(-R, 0); for (let j = 0; j <= 30; j++) { const a = Math.PI * j / 30; ho.lineTo(-Math.cos(a) * R, Math.sin(a) * R * .92); } sh.holes.push(ho); const g2 = new THREE.Group(); g2.add(new THREE.Mesh(new THREE.ShapeGeometry(sh, 30), new THREE.MeshLambertMaterial({ color: '#3a2620', side: 2 }))); for (const [r, k] of [[R + .5, 2.4], [R + 1.7, .8]]) { const pts = []; for (let j = 0; j <= 40; j++) { const a = Math.PI * j / 40; pts.push(new THREE.Vector3(-Math.cos(a) * r, Math.sin(a) * r * .92, .12 * w)); } g2.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .1, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff6a1a').multiplyScalar(k) }))); } place(g2, s); keep(g2, s - 4, s + 4); }
  }

  /* ---- the grid, under floodlights ---- */
  { const person = join([paint(move(new THREE.CylinderGeometry(.13, .2, .5, 6), 0, .02, 0), '#ffffff'), paint(move(new THREE.SphereGeometry(.13, 7, 5), 0, .42, 0), '#8a5a44')]), crowd = [], stands = [], cs = ['#ffe14d', '#ffffff', '#5fe3c8', '#ff5a4f', '#8fd0ff', '#ffb6c9'], M = new THREE.Matrix4(), phones = [], q = new THREE.Vector3(), pc = []; let z = 0;
    for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1, s = 1520 + Math.floor(i / 2) * 18, m = at(s, side * 12.5, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2); stands.push({ s: 1530, m, c: new THREE.Color('#fff') }); for (let r = 0; r < 7; r++) for (let k = 0; k < 18; k++) { z++; if (rand(z * 1.7) < .14) continue; M.makeTranslation(-7 + k * .82 + rand(z) * .25, 1.42 + r * .75 + rand(z + 4) * .14, -r).premultiply(m); crowd.push({ s: 1530, m: M.clone(), c: new THREE.Color(cs[Math.floor(rand(z + 9) * 6)]) }); if (rand(z + 31) > .9) { q.setFromMatrixPosition(M); phones.push(q.x, q.y + .5, q.z); pc.push(1, .95, 1); } } }
    lay(KIT.stand('#3a1440', '#a04a80', '#1c0c20'), solid, stands); lay(person, new THREE.MeshLambertMaterial({ vertexColors: true }), crowd); keep(halo(phones, pc, 1.1, .9), 1480, 1700);
    const fl = [], g = []; for (let i = 0; i < 4; i++) for (const side of [-1, 1]) { const s = 1512 + i * 36; fl.push({ s: 1530, m: at(s, side * 23, 0, side > 0 ? -.9 : .9), c: new THREE.Color('#fff') }); for (let k = -1; k < 2; k++) g.push([s, side * 23 + k * 1.6, 23.2, '#ffe4f4']); } lay(join([paint(cyl(.22, .4, 22, 8), '#1c1424'), paint(move(box(6, 2.6, .4), 0, 23, 0), '#1c1424'), ...[...Array(10)].map((_, i) => paint(move(box(.95, .95, .1), (i % 5 - 2) * 1.15, 22.4 + Math.floor(i / 5) * 1.15, .25), '#ffffff', '#ffffff', 1))]), new THREE.MeshBasicMaterial({ vertexColors: true }), fl); keep(halo(g.flatMap(x => { place(O, x[0], x[1], x[2]); return O.position.toArray(); }), g.flatMap(() => [1, .85, .95]), 15, .6), 1480, 1720);
    ['#ffe14d', '#5fe3c8', '#ff5a8a'].forEach((x, i) => { const l = []; for (let k = 0; k < 8; k++) l.push({ s: 1530, m: at(1500 + (k >> 1) * 33 + i * 11, k % 2 ? 7.8 : -7.8), c: new THREE.Color('#fff') }); lay(KIT.flag(x, '#1c0c20'), solid, l); });
  }
  O.scale.set(1, 1, 1);
  return s => { for (const [o, a, b] of parts) o.visible = s > a - 290 && s < b + 16; };
}

/* leaves: broken colour, and ragged where the crown meets the sky */
function leafy() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#060c09' });
  m.onBeforeCompile = s => { s.uniforms.nz = nz; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 lp;varying vec3 vn;').replace('#include <project_vertex>', '#include <project_vertex>\nlp=position*2.1;vn=normalize(transformedNormal);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 lp;varying vec3 vn;${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
float crown=smoothstep(6.6,7.2,lp.y),n=n2(lp.xy*2.6+lp.z*1.9)*.5+n2(lp.zy*5.3+lp.x*3.7)*.5,edge=1.-abs(dot(normalize(vn),normalize(vViewPosition)));
if(crown>.5&&n<smoothstep(.45,1.,edge)*.62+.12)discard;diffuseColor.rgb*=mix(1.,.35+1.35*n,crown);`); };
  return m;
}
/* light rain, wrapped round the camera */
export function makeRain(n) {
  const p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const v = [rand(i) * 40, rand(i + 500) * 18, rand(i + 900) * 50]; p.set([...v, ...v], i * 6); e[i * 2 + 1] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1)); const u = { T: { value: 0 }, eye: { value: new THREE.Vector3() }, col: { value: new THREE.Color() }, amount: { value: 1 }, run: { value: 0 } };
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float e;uniform float T,run;uniform vec3 eye;varying float a;void main(){vec3 b=vec3(40.,18.,50.),q=position+vec3(T*1.5,-T*21.,0.),o=vec3(eye.x-20.,eye.y-6.,eye.z-48.);q=mod(q-o,b)+o;q+=e*vec3(-.05,.75,-.02*run);vec4 v=viewMatrix*vec4(q,1.);a=smoothstep(2.,8.,-v.z)*(1.-smoothstep(30.,48.,-v.z))*(1.-e*.8);gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform vec3 col;uniform float amount;varying float a;void main(){gl_FragColor=vec4(col*a*amount,1.);}' }));
  m.frustumCulled = false; m.u = u; return m;
}
