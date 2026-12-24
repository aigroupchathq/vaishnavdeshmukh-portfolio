import * as THREE from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { px } from './sets.js';
import { NOISE, loft, canvasTex, clamp, mix, ease, rnd } from './gl.js';

/* The dragon you ride. Nose at -z. Three skins (hide, horn, wing membrane), each one draw, all moved by the same few lines of vertex shader. */
const V = (x, y, z) => new THREE.Vector3(x, y, z), SIDES = [-1, 1];
const SPAN = 8.4, HINGE = .5, SHOULDER = -.8;

/* sections of the body: half width, half height, centre height */
const BODY = [{ z: -4.75, w: .06, h: .06, y: 1.06 }, { z: -4.3, w: .27, h: .27, y: 1.02 }, { z: -3.6, w: .29, h: .33, y: .9 }, { z: -2.7, w: .38, h: .44, y: .6 }, { z: -1.8, w: .58, h: .64, y: .24 }, { z: -.9, w: .78, h: .82, y: .04 }, { z: .2, w: .76, h: .76, y: 0 }, { z: 1.3, w: .54, h: .56, y: .02 }, { z: 2.4, w: .46, h: .46, y: .03 }, { z: 3.8, w: .3, h: .31, y: .05 }, { z: 5.6, w: .18, h: .19, y: .07 }, { z: 7.6, w: .09, h: .1, y: .09 }, { z: 9.4, w: .025, h: .03, y: .1 }];
const at = z => { let i = 0; while (i < BODY.length - 2 && z > BODY[i + 1].z) i++; const a = BODY[i], b = BODY[i + 1], f = clamp((z - a.z) / (b.z - a.z), 0, 1); return { w: mix(a.w, b.w, f), h: mix(a.h, b.h, f), y: mix(a.y, b.y, f) }; };

function model(fine) {
  const parts = { hide: [], horn: [], skin: [], eye: [] }, Q = fine ? 1 : .6;
  /* w: how far out along the wing (signed, 0 for the body). b: 0 at the belly line, 1 on the back */
  const add = (k, g, { wing = false, belly = 1, u = 1, v = 1 } = {}) => {
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); const p = g.attributes.position, uv = g.attributes.uv, w = new Float32Array(p.count), b = new Float32Array(p.count).fill(1);
    for (let i = 0; i < p.count; i++) { if (wing) w[i] = Math.sign(p.getX(i)) * Math.max(1e-4, (Math.abs(p.getX(i)) - HINGE) / SPAN); if (belly !== 1) b[i] = Math.min(uv.getX(i), 1 - uv.getX(i)) * 2; uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v); }
    g.setAttribute('w', new THREE.BufferAttribute(w, 1)); g.setAttribute('b', new THREE.BufferAttribute(b, 1)); g.deleteAttribute('uv1'); parts[k].push(g); return g;
  };
  const n = (a, lo = 5) => Math.max(lo, Math.round(a * Q));
  /* a tapering limb, horn or finger through some points */
  const tube = (k, pts, r0, r1, o = {}, steps = 12, seg = 8, bulge = 0) => {
    steps = n(steps, 4); seg = n(seg); const c = new THREE.CatmullRomCurve3(pts.map(q => V(...q))), g = new THREE.TubeGeometry(c, steps, 1, seg, false), p = g.attributes.position, a = V(), m = V();
    for (let i = 0; i <= steps; i++) { const t = i / steps, r = mix(r0, r1, t) * (1 + bulge * Math.sin(t * Math.PI)); c.getPointAt(t, m); for (let j = 0; j <= seg; j++) { const q = i * (seg + 1) + j; a.fromBufferAttribute(p, q).sub(m).multiplyScalar(r).add(m); p.setXYZ(q, a.x, a.y, a.z); } }
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); return add(k, g, o);
  };
  const cone = (x, y, z, r, len, rx, rz = 0, flat = 1) => { const g = new THREE.ConeGeometry(r, len, 6, 2); g.translate(0, len / 2, 0); g.scale(flat, 1, 1); g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), V(1, 1, 1))); add('horn', g); };

  add('hide', loft(BODY, n(150), n(30)), { belly: 0, u: 8, v: 42 });
  /* skull, brow, jaw */
  add('hide', loft([{ z: -4.0, w: .24, h: .24, y: 1.02 }, { z: -4.45, w: .4, h: .36, y: 1.1, e: 2.7 }, { z: -4.9, w: .37, h: .3, y: 1.07, e: 2.8 }, { z: -5.35, w: .25, h: .19, y: 1.0, e: 2.8 }, { z: -5.9, w: .2, h: .14, y: .97, e: 2.8 }, { z: -6.25, w: .19, h: .13, y: .96, e: 2.6 }, { z: -6.45, w: .06, h: .05, y: .93 }], n(34), n(24)), { u: 6, v: 9 });
  add('hide', loft([{ z: -4.3, w: .27, h: .12, y: .82 }, { z: -4.9, w: .25, h: .09, y: .7, e: 2.8 }, { z: -5.6, w: .16, h: .07, y: .62, e: 2.8 }, { z: -6.15, w: .12, h: .055, y: .6 }, { z: -6.3, w: .03, h: .02, y: .62 }], n(18), n(14)), { belly: 0, u: 5, v: 8 });
  for (const k of SIDES) {
    tube('hide', [[k * .2, 1.24, -5.35], [k * .37, 1.3, -4.97], [k * .42, 1.34, -4.5], [k * .34, 1.24, -4.15]], .05, .07, { u: 1, v: 2 }, 10, 8, .8);
    tube('hide', [[k * .09, 1.08, -6.2], [k * .12, 1.13, -6.0], [k * .1, 1.13, -5.6]], .045, .03, {}, 6, 7, .6);
    tube('horn', [[k * .22, 1.3, -4.4], [k * .4, 1.66, -3.8], [k * .62, 1.9, -3.0], [k * .7, 2.2, -2.2], [k * .6, 2.62, -1.7]], .13, .012, { u: 1, v: 9 }, 22, 10);
    tube('horn', [[k * .34, 1.12, -4.3], [k * .62, 1.24, -3.8], [k * .86, 1.24, -3.3], [k * .98, 1.4, -2.9]], .08, .008, { u: 1, v: 6 }, 14, 8);
    for (let i = 0; i < 4; i++) tube('horn', [[k * (.36 - i * .02), .98 - i * .1, -4.35 + i * .05], [k * (.6 - i * .04), .94 - i * .15, -4.0 + i * .05], [k * (.72 - i * .06), .96 - i * .2, -3.6]], .045, .005, {}, 6, 6);
    for (let i = 0; i < 9; i++) { const z = -6.3 + i * .15, w = .17 + i * .009; cone(k * w, .86 + i * .004, z, .022 + (i === 1) * .012, -(.1 + (i === 1) * .1), 0, 0); if (i) cone(k * (w - .05), .66 + i * .012, z + .07, .018, .1, 0, 0); }
    const eye = new THREE.SphereGeometry(.06, 16, 12); eye.scale(.5, .62, 1.3); eye.translate(k * .345, 1.185, -4.97); add('eye', eye);
    /* legs, tucked back in flight */
    for (const [x, y, z, r, l] of [[.5, -.5, -1.15, .2, .72], [.46, -.22, 1.35, .3, 1]]) {
      const knee = [k * (x + .3), y - .42 * l, z + .1], heel = [k * (x + .24), y - .5 * l, z + 1.0 * l], foot = [k * (x + .2), y - .62 * l, z + 1.75 * l];
      tube('hide', [[k * (x - .1), y + .15, z - .1], [k * (x + .22), y - .15 * l, z - .05], knee], r, r * .55, { u: 2, v: 3 }, 9, 12, .35); tube('hide', [knee, [k * (x + .3), y - .47 * l, z + .5 * l], heel], r * .55, r * .32, { u: 2, v: 3 }, 8, 10, .2); tube('hide', [heel, foot], r * .32, r * .26, { u: 1, v: 2 }, 5, 8);
      for (let c = -1; c < 3; c++) { const cx = foot[0] + k * (c - .5) * .1; tube('hide', [foot, [cx, foot[1] - .02, foot[2] + .2 * l], [cx, foot[1] - .08, foot[2] + .38 * l]], r * .16, r * .12, {}, 4, 6); tube('horn', [[cx, foot[1] - .08, foot[2] + .36 * l], [cx, foot[1] - .13, foot[2] + .5 * l], [cx, foot[1] - .24, foot[2] + .58 * l]], r * .12, .004, {}, 5, 6); }
    }
    /* wings: arm, thumb claw, four fingers, and the skin between them */
    const S = [k * .45, .42, SHOULDER], E = [k * 2.5, .72, -1.75], W = [k * 4.3, .82, -2.35], B = [k * .42, .3, 2.0], tips = [[8.9, .5, -.7], [8.1, .3, 1.35], [6.3, .15, 2.75], [4.0, .1, 3.2]].map(([x, y, z]) => [k * x, y, z]), wing = { wing: true };
    tube('hide', [S, [k * 1.5, .66, -1.35], E], .3, .15, { ...wing, u: 2, v: 5 }, 14, 12, .1); tube('hide', [E, [k * 3.4, .82, -2.15], W], .15, .1, { ...wing, u: 2, v: 5 }, 12, 10, .15); tube('horn', [W, [k * 4.42, 1.0, -2.75], [k * 4.7, .92, -3.1]], .09, .006, wing, 8, 7);
    const mid = (T, i) => [mix(W[0], T[0], .5), mix(W[1], T[1], .5) + .22, mix(W[2], T[2], .5) - .5 + i * .13], fingers = tips.map((T, i) => new THREE.CatmullRomCurve3([V(...W), V(...mid(T, i)), V(...T)]));
    tips.forEach((T, i) => tube('hide', [W, mid(T, i), T], .075, .012, { ...wing, u: 1, v: 9 }, 18, 7));
    const lead = new THREE.CatmullRomCurve3([V(...S), V(k * 1.5, .66, -1.35), V(...E), V(k * 3.4, .82, -2.15), V(...W)]), trailE = new THREE.LineCurve3(V(...B), V(...tips[3]));
    const patch = (a, b, cut, sag) => { /* skin from curve a to curve b: hangs between them and is scooped at its free edge */
      const nu = n(20, 10), nv = n(12, 6), p = [], uv = [], ix = [], x = V(), y = V(), root = V(...W); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const t = i / nu, q = j / nv, e = 4 * q * (1 - q); a.getPoint(t, x); b.getPoint(t, y); x.lerp(y, q); x.lerp(root, cut * e * t * t); x.y -= sag * e * Math.sin(Math.min(1, t * 1.15) * 2.4); p.push(x.x, x.y, x.z); uv.push(q, t); if (i < nu && j < nv) { const o = i * (nv + 1) + j; ix.push(o, o + 1, o + nv + 1, o + 1, o + nv + 2, o + nv + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); add('skin', g, wing);
    };
    for (let i = 0; i < 3; i++) patch(fingers[i], fingers[i + 1], .2, .34);
    { /* the big inner panel, arm to flank, sharing its last edge with the fourth finger */
      const nu = n(26, 12), nv = n(14, 7), p = [], uv = [], ix = [], x = V(), y = V(); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const t = i / nu, q = j / nv, e = Math.sin(Math.PI * t); lead.getPoint(t, x); trailE.getPoint(t, y); y.z -= e * .75; if (t > .5) { const f = (t - .5) * 2; fingers[3].getPoint(q, root0); x.lerp(y, q); x.lerp(root0, f ** 5); } else x.lerp(y, q); x.y -= .3 * e * Math.sin(Math.PI * q); p.push(x.x, x.y, x.z); uv.push(t, q); if (i < nu && j < nv) { const o = i * (nv + 1) + j; ix.push(o, o + 1, o + nv + 1, o + 1, o + nv + 2, o + nv + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); add('skin', g, wing);
    }
    /* tail vane */
    { const o = [[0, 7.7], [.26, 8.2], [.62, 8.75], [.5, 9.2], [.28, 9.5], [0, 10.1]], p = [], uv = [], ix = []; o.forEach(([x, z], i) => { p.push(0, .1, z, k * x, .1 + x * .12, z); uv.push(0, i / 5, 1, i / 5); if (i < 5) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); add('skin', g); }
  }
  /* blades down the spine, tall over the shoulders, fading to the tail */
  for (let i = 0; i < 46; i++) { const z = -4.0 + i * .275, b = at(z), k = Math.sin(clamp((z + 4.6) / 13.4, 0, 1) * Math.PI) ** .7; cone(0, b.y + b.h * .93, z, .07 + .07 * k, .1 + .34 * k * (.85 + rnd(i) * .3), 1.02, 0, .32); }
  return Object.fromEntries(Object.entries(parts).map(([k, l]) => [k, mergeGeometries(l)]));
}
const root0 = V(0, 0, 0);

/* overlapping scales, one small tile */
const scales = canvasTex(256, 256, (x, w) => {
  x.fillStyle = '#1a1a1a'; x.fillRect(0, 0, w, w); const n = 4, c = w / n;
  for (let r = -1; r <= n * 2 + 1; r++) for (let i = -1; i <= n; i++) { const cx = (i + (r & 1 ? .5 : 0) + .5) * c, cy = r * c / 2, q = ((i + n) % n) * 7 + ((r + n * 2) % (n * 2)) * 3, l = 150 + rnd(q) * 60; x.beginPath(); x.moveTo(cx - c * .47, cy + c * .5); x.quadraticCurveTo(cx - c * .5, cy - c * .12, cx, cy - c * .42); x.quadraticCurveTo(cx + c * .5, cy - c * .12, cx + c * .47, cy + c * .5); x.closePath(); const g = x.createLinearGradient(0, cy - c * .42, 0, cy + c * .4); g.addColorStop(0, `rgb(${l + 40},${l + 40},${l + 40})`); g.addColorStop(.35, `rgb(${l},${l},${l})`); g.addColorStop(1, '#444'); x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(8,8,8,.85)'; x.lineWidth = 3; x.stroke(); }
}, false); scales.wrapS = scales.wrapT = THREE.RepeatWrapping;

/* what is inside it: coloured gas with a bright lane, and scattered stars */
const INSIDE = /* glsl */`
vec3 galaxy(vec3 q,float lane){float a=fbm3(q*.9),c=fbm3(q*1.9+9.),e=fbm3(q*4.2+c),d=smoothstep(.30,.85,a*.7+e*.3);vec3 g=mix(vec3(.003,.006,.022),vec3(.018,.050,.22),d);g+=vec3(.15,.03,.22)*smoothstep(.45,.85,c)*d;g+=vec3(.015,.13,.21)*smoothstep(.45,.9,e)*d;return g+vec3(.42,.27,.15)*lane*lane*d*d*.35;}
vec3 starry(vec3 p,float keep){vec3 i=floor(p),f=fract(p),h=h33(i);float d=length(f-.25-h*.5),on=smoothstep(keep,1.,h13(i+3.7));return mix(vec3(.6,.78,1.3),vec3(1.3,1.,.8),h.x)*on*(exp(-d*d*260.)*3.+exp(-d*d*36.)*.28)*(.75+.25*sin(T*2.+h.y*40.));}`;

const MOVE = /* glsl */`
attribute float w,b;uniform float P,amp,base,tuck,turn,lift;varying float vB,vW;varying vec3 vP;
vec3 move(vec3 p,inout vec3 n){
  float neck=smoothstep(-1.4,-5.,p.z),tail=smoothstep(.8,9.6,p.z),heave=-sin(P-.5)*amp*.34;
  if(w!=0.){
    float s=sign(w),u=abs(w),sw=tuck*(.3+.8*u);vec2 q=vec2(abs(p.x)-${HINGE.toFixed(2)},p.z-(${SHOULDER.toFixed(2)}));q=vec2(q.x*cos(sw)-q.y*sin(sw)*.35,q.y*cos(sw*.5)+q.x*sin(sw));
    float f=P-u*1.15,a=base+(sin(f)+.22*sin(2.*f+.6))*amp*(.75+.55*u)-turn*s*.16,c=cos(a),d=sin(a),y=p.y-.4;
    p=vec3(s*(${HINGE.toFixed(2)}+q.x*c-y*d),.4+q.x*d+y*c+heave,q.y+${SHOULDER.toFixed(2)});n=vec3(n.x*c-s*n.y*d,s*n.x*d+n.y*c,n.z);
  }else{
    p.x+=tail*tail*(sin(P*.5-p.z*.42)*1.15-turn*2.6)+neck*neck*(turn*1.1+sin(P*.5+.8)*.07);
    p.y+=tail*(sin(P-p.z*.5)*.42*(.4+amp)+lift*.8)+heave*(1.-tail)*(1.-neck*.55)-neck*neck*lift*.5;
  }return p;}`;

export function makeDragon({ sun, sunC, low = false }) {
  const geo = model(!low), g = new THREE.Group(), body = new THREE.Group(); body.scale.setScalar(.56); body.position.set(0, -.1, .2); g.add(body);
  const u = { P: { value: 0 }, amp: { value: .4 }, base: { value: .1 }, tuck: { value: 0 }, turn: { value: 0 }, lift: { value: 0 }, heat: { value: 0 }, T: { value: 0 }, sun, sunC };
  const wear = (m, frag, glow) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + MOVE).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(normal);vec3 dp=move(position,objectNormal);vB=b;vW=w;vP=position;').replace('#include <begin_vertex>', 'vec3 transformed=dp;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vB,vW;varying vec3 vP;uniform float heat,T;uniform vec3 sun,sunC;' + NOISE + INSIDE).replace('#include <map_fragment>', '#include <map_fragment>\n' + frag).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + glow); }; m.customProgramCacheKey = () => frag + glow; return m; };
  const mats = {
    /* the body is a window: dark hide, a galaxy drifting inside it, and light gathering along every edge */
    hide: wear(new THREE.MeshStandardMaterial({ map: scales, bumpMap: scales, bumpScale: 4, roughness: .3, metalness: .5 }), `
      float sc=diffuseColor.r;diffuseColor.rgb=vec3(.012,.016,.04)*(.3+sc);`, `
      vec3 eye=normalize(vViewPosition);float edge=1.-abs(dot(normal,eye));vec3 q=vP*.36-eye*.9+vec3(0.,0.,T*.05);
      float spine=smoothstep(.45,1.,vB),run=.55+.45*sin(vP.z*1.3-T*3.);vec3 gal=galaxy(q,spine);
      totalEmissiveRadiance+=gal*(.78+heat*run*.9)*(.35+.8*sc)+(starry(q*3.4,.5)*3.+starry(q*8.+7.,.45)*1.6)*(1.-edge*.7);
      totalEmissiveRadiance+=mix(vec3(.05,.13,.55),vec3(.55,.80,1.2),pow(edge,4.))*pow(edge,3.6)*(.35+sc*1.1)*(1.+heat*run*.6);
      if(vW!=0.){float u=abs(vW)*11.,bead=exp(-pow((fract(u)-.5)*13.,2.))*smoothstep(.47,.55,abs(vW));totalEmissiveRadiance+=vec3(.20,.36,.85)*(.10+heat*.22)+vec3(.85,1.05,1.35)*bead*1.25;}`),
    horn: wear(new THREE.MeshStandardMaterial({ roughness: .22, metalness: .2 }), `diffuseColor.rgb=vec3(.03,.045,.09);`, `
      float edge=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=vec3(.34,.52,1.)*(.025+pow(edge,2.6)*.95)*(1.+heat*.8);`),
    /* wings: a sheet of nebula you can see through, thinning towards its free edge */
    skin: wear(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: 2 }), `
      vec3 q=vP*.30+vec3(T*.02,0.,T*.06);float cloud=fbm3(vP*.75+vec3(0.,0.,-T*.12)),fil=1.-abs(fbm3(vP*1.1+20.)*2.-1.);fil=smoothstep(.93,1.,fil);float u=clamp(abs(vW),0.,1.);
      vec3 gal=galaxy(q*2.1,1.-u*.7);vec3 st=starry(vec3(vP.x,vP.y*.2,vP.z)*1.5+3.,.5)*3.2+starry(vec3(vP.x,vP.y*.2,vP.z)*3.6,.42)*1.6;
      diffuseColor.rgb=gal*(1.7+heat*1.1)+fil*vec3(.10,.22,.62)*.55*(1.+heat)+st;diffuseColor.a=clamp(.48+cloud*.38+dot(st,vec3(.2)),0.,.94);`, ''),
    eye: new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 2.9, .7) })
  };
  mats.eye.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + MOVE).replace('#include <begin_vertex>', 'vec3 nn=vec3(0.,1.,0.);vec3 transformed=move(position,nn);vB=b;vW=w;vP=position;'); };
  { const wing = mats.skin.onBeforeCompile; mats.skin.onBeforeCompile = s => { wing(s); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=dp;').replace('vec3 transformed=dp;', 'vec3 nn=vec3(0.,1.,0.);vec3 transformed=move(position,nn);vB=b;vW=w;vP=position;'); }; }
  for (const k in geo) { const m = new THREE.Mesh(geo[k], mats[k]); m.frustumCulled = false; m.renderOrder = k === 'skin' ? 7 : 6; body.add(m); }

  /* it sheds stars: motes that start on the skin and are left behind */
  {
    const n = low ? 900 : 2600, p = [], w = [], b = [], z = []; for (let i = 0; i < n; i++) { const src = rnd(i + .1) < .72 ? geo.skin : geo.hide, a = src.attributes, j = Math.floor(rnd(i + .37) * a.position.count); p.push(a.position.getX(j) + (rnd(i + .5) - .5) * .3, a.position.getY(j), a.position.getZ(j) + (rnd(i + .6) - .5) * .3); w.push(a.w.getX(j)); b.push(1); z.push(rnd(i + .83)); }
    const q = new THREE.BufferGeometry(); for (const [k, a, l] of [['position', p, 3], ['w', w, 1], ['b', b, 1], ['z', z, 1]]) q.setAttribute(k, new THREE.Float32BufferAttribute(a, l));
    const m = new THREE.Points(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...u, px }, vertexShader: `${MOVE}attribute float z;uniform float T,heat,px;varying vec3 vC;void main(){vec3 nn=vec3(0.,1.,0.);float l=fract(z*7.3+T*(.16+z*.16));vec3 p=move(position,nn);p+=vec3(sin(z*91.+T*.7)*.9,cos(z*57.+T*.5)*.8,0.)*l;p.z+=l*l*(5.+heat*9.);vB=b;vW=w;vP=position;float s=step(.93,fract(z*31.7));vC=mix(vec3(.35,.55,1.2),vec3(1.1,.85,.6),step(.8,fract(z*17.)))*(1.-l)*smoothstep(0.,.08,l)*(1.1+s*2.6+heat);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp((.9+s*1.5)*px*42./-m.z,1.2,px*9.);}`, fragmentShader: 'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC*(smoothstep(.5,0.,d)*.6+exp(-d*d*50.)),1.);}' })); m.frustumCulled = false; m.renderOrder = 8; body.add(m);
  }

  /* fire: three crossed sheets of burning starlight, thrown forward from the jaws */
  const fu = { T: u.T, k: { value: 0 } }, fire = new THREE.Group(), fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: fu, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float T,k;varying vec2 vUv;${NOISE}void main(){float l=vUv.y,x=(vUv.x-.5)*2.;float n=fbm3(vec3(x*2.2,l*5.-T*7.,T*1.3)),m=noise(vec3(x*7.,l*13.-T*13.,T*2.));float wide=mix(.05,.62,pow(l,1.1));float d=1.-smoothstep(.2,1.,abs(x+(n-.5)*l*1.1)/wide);d*=smoothstep(k*1.15,k*.35,l+(n-.5)*.4)*smoothstep(0.,.03,l);d=clamp(d*(n*1.7+m*.7-.42),0.,1.)*(1.-l*.45);vec3 c=mix(vec3(.08,.14,.85),vec3(.25,.55,1.3),smoothstep(.1,.65,d));c=mix(c,vec3(.85,1.,1.25),smoothstep(.6,1.,d)*(1.-l*.8));gl_FragColor=vec4(c*d*d*1.55*min(1.,k*3.),1.);}` });
  for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 13).translate(0, 6.5, 0), fm); q.rotation.y = i * Math.PI / 3; q.frustumCulled = false; fire.add(q); } fire.rotation.x = -Math.PI / 2 - .04; fire.position.set(0, .8, -6.2); fire.visible = false; body.add(fire);
  const glow = new THREE.PointLight('#6f9bff', 0, 26, 1.6); glow.position.set(0, 1, -8); body.add(glow);

  const tip = V(0, 0, 0); let breath = 0;
  g.userData = {
    tip, /* where the right wing tip is, for the light trails */
    breathe(k) { breath = Math.max(breath, k); },
    /* work: how hard it is pulling. rush: how far the wings fold back at speed */
    fly({ dt, t, work, rush, turn, lift, calm }) {
      const e = ease(3.2, dt); u.T.value = calm ? 0 : t; u.P.value += dt * (calm ? 1.1 : mix(2.0, 5.2, work)); u.amp.value += ((calm ? .1 : mix(.24, .5, work) * (1 - rush * .72)) - u.amp.value) * e; u.base.value += (mix(.13, -.02, rush) - u.base.value) * e; u.tuck.value += (rush * .62 - u.tuck.value) * e; u.turn.value += (turn - u.turn.value) * e; u.lift.value += (clamp(lift, -.5, .5) - u.lift.value) * e; u.heat.value += (work * .5 + rush * .9 - u.heat.value) * e;
      breath *= Math.exp(-dt * 1.15); if (breath < .03) breath = 0; const b = Math.min(1, breath); fu.k.value = b; fire.visible = b > 0; u.heat.value = Math.max(u.heat.value, b); glow.intensity = b * 34; fire.position.x = u.turn.value * .9;
      const f = u.P.value - 1.15, a = u.base.value + (Math.sin(f) + .22 * Math.sin(2 * f + .6)) * u.amp.value * 1.3, sw = u.tuck.value * 1.1; const r = SPAN * Math.cos(sw); tip.set((HINGE + r * Math.cos(a)) * .56, (.4 + r * Math.sin(a)) * .56, (.1 + SPAN * Math.sin(sw)) * .56);
    }
  }; return g;
}
