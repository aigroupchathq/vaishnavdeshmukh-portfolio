import * as THREE from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { loft as skin, wing as foil, canvasTex, rnd } from './gl.js';

/* A Formula 1 car with the wheels traded for thrusters. Nose at -z. Parts are merged by material, so each ship is a handful of draws. */
const parts = { body: [], paint: [], accent: [], carbon: [], metal: [], glass: [], hot: [], rain: [], flap: [] };
const put = (mat, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); parts[mat].push(g); };
const box = (m, w, h, d, ...p) => put(m, new THREE.BoxGeometry(w, h, d), ...p);
const rod = (m, r, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 8); g.applyMatrix4(new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))); parts[m].push(g); };
let Q = 1; const loft = (a, n = 40, m = 40) => skin(a, Math.max(6, Math.round(n * Q)), Math.max(8, Math.round(m * Q))), wing = (a, b, th, c) => foil(a, b, th, c, Q > .5 ? 10 : 6, 4);
function model(q) { Q = q; for (const k in parts) parts[k].length = 0;
  put('body', loft([{ z: -4.7, w: .03, h: .03, y: .02 }, { z: -4.45, w: .17, h: .08, y: .04 }, { z: -3.3, w: .25, h: .15, y: .13 }, { z: -2, w: .38, h: .28, y: .25, e: 2.8 }, { z: -1.1, w: .53, h: .4, y: .33, e: 3 }, { z: -.2, w: .6, h: .5, y: .37, e: 3 }, { z: .9, w: .56, h: .55, y: .42, e: 2.7 }, { z: 2.1, w: .43, h: .5, y: .45 }, { z: 3.1, w: .33, h: .37, y: .45, e: 2 }, { z: 3.6, w: .3, h: .3, y: .45, e: 2 }], 72, 56));
  put('paint', loft([{ z: -.25, w: .05, h: .1, y: 1.0 }, { z: -.05, w: .22, h: .25, y: 1.08, e: 2.6 }, { z: .6, w: .2, h: .3, y: 1.02, e: 2.4 }, { z: 1.6, w: .12, h: .3, y: .92, e: 2 }, { z: 2.9, w: .05, h: .2, y: .84, e: 2 }], 30, 28)); // engine cover
  put('accent', loft([{ z: .9, w: .012, h: .02, y: 1.25 }, { z: 1.4, w: .022, h: .22, y: 1.2 }, { z: 2.7, w: .02, h: .34, y: 1.08 }, { z: 2.95, w: .01, h: .3, y: 1.1 }], 18, 12)); // fin
  put('carbon', new THREE.CylinderGeometry(.15, .12, .12, 20), 0, 1.13, -.17, Math.PI / 2);
  put('glass', new THREE.SphereGeometry(1, 36, 22), 0, 0, 0); parts.glass.at(-1).applyMatrix4(new THREE.Matrix4().makeScale(.3, .24, .62)).applyMatrix4(new THREE.Matrix4().makeTranslation(0, .8, -.85));
  put('carbon', new THREE.TorusGeometry(.4, .045, 10, 32, Math.PI), 0, .98, -.78, -Math.PI / 2); rod('carbon', .04, [0, .98, -1.18], [0, .68, -1.55]); // halo
  for (const k of [-1, 1]) {
    rod('carbon', .045, [k * .4, .98, -.78], [k * .4, .75, -.25]);
    put('paint', loft([{ z: -.75, w: .33, h: .26, x: k * .82, y: .42, e: 3.6 }, { z: -.5, w: .4, h: .31, x: k * .86, y: .42, e: 3.6 }, { z: .4, w: .43, h: .33, x: k * .88, y: .38, e: 3 }, { z: 1.6, w: .33, h: .27, x: k * .74, y: .34, e: 2.6 }, { z: 2.7, w: .16, h: .15, x: k * .5, y: .32 }, { z: 3, w: .1, h: .1, x: k * .45, y: .32 }], 40, 32)); // side pod
    box('carbon', .52, .36, .1, k * .82, .43, -.76); for (let i = 0; i < 6; i++) box('metal', .5, .012, .05, k * .82, .3 + i * .052, -.81);
    for (let i = 0; i < 7; i++) box('carbon', .26, .012, .055, k * .86, .69 - i * .012, .35 + i * .15, -.35); // cooling louvres
    /* front wing: four elements, endplate, canards */
    for (let i = 0; i < 4; i++) put(i === 3 ? 'accent' : i ? 'carbon' : 'paint', wing([k * .16, -.1 + i * .075, -4.55 + i * .26, .34], [k * 1.72, -.06 + i * .085, -4.2 + i * .23, .27], .1, .16));
    put('paint', loft([{ z: -4.4, w: .012, h: .08, x: k * 1.73, y: 0 }, { z: -4.1, w: .02, h: .17, x: k * 1.74, y: .05, e: 5 }, { z: -3.35, w: .02, h: .2, x: k * 1.78, y: .08, e: 5 }, { z: -3.2, w: .012, h: .16, x: k * 1.79, y: .1, e: 5 }], 16, 16)); put('accent', wing([k * 1.74, .15, -4, .5], [k * 1.95, .2, -3.85, .3], .08, .1));
    rod('carbon', .035, [k * .13, .02, -4.1], [k * .16, -.1, -4.2]);
    /* rear wing */
    put('paint', wing([0, 1.28, 2.95, .62], [k * 1.32, 1.28, 3.0, .56], .11, .2)); put('flap', wing([0, 0, -.02, .4], [k * 1.31, -.02, -.01, .38], .1, .32)); put('carbon', wing([0, .62, 3.25, .34], [k * 1.28, .64, 3.3, .3], .1, .2));
    put('paint', loft([{ z: 2.75, w: .012, h: .1, x: k * 1.34, y: 1.35 }, { z: 2.95, w: .02, h: .42, x: k * 1.34, y: 1.25, e: 6 }, { z: 3.7, w: .02, h: .48, x: k * 1.32, y: 1.2, e: 6 }, { z: 3.85, w: .012, h: .4, x: k * 1.32, y: 1.2, e: 6 }], 18, 18)); for (let i = 0; i < 4; i++) box('carbon', .05, .014, .3, k * 1.345, 1.56 - i * .055, 3.42);
    rod('carbon', .03, [k * .13, .8, 3.05], [k * .15, 1.3, 3.2]);
    /* thrusters where the wheels would be, on wishbones */
    for (const [z, y, r, x0] of [[-2.55, .12, .27, .3], [2.2, .16, .35, .42]]) {
      const X = k * 1.62; put('paint', loft([{ z: z - .85, w: r * .25, h: r * .25, x: X, y }, { z: z - .7, w: r * .74, h: r * .74, x: X, y, e: 2 }, { z: z - .2, w: r, h: r, x: X, y, e: 2 }, { z: z + .45, w: r * .95, h: r * .95, x: X, y, e: 2 }, { z: z + .72, w: r * .74, h: r * .74, x: X, y, e: 2 }], 26, 28));
      put('accent', new THREE.TorusGeometry(r * 1.0, .018, 8, 36), X, y, z + .1); put('metal', new THREE.LatheGeometry([[r * .42, .5], [r * .55, .66], [r * .74, .98], [r * .7, .98], [r * .5, .66]].map(q => new THREE.Vector2(...q)), 28), X, y, z, Math.PI / 2); put('hot', new THREE.CircleGeometry(r * .5, 24), X, y, z + .7);
      for (const [dz, dy] of [[-.35, .1], [.35, .1], [-.2, -.1], [.3, -.08]]) rod('carbon', .026, [k * x0, y + .16 + dy, z + dz * 1.4], [X, y + dy, z + dz * .4]);
    }
    /* floor fences, diffuser strakes, mirrors */
    for (let i = 0; i < 3; i++) box('carbon', .015, .2, .75, k * (.5 + i * .17), -.02, -1.05 + i * .06, 0, k * -.12); for (let i = 0; i < 4; i++) box('carbon', .015, .24, .7, k * (.12 + i * .2), -.02, 3.05, -.2);
    box('paint', .2, .1, .07, k * .78, .88, -1.12); rod('carbon', .014, [k * .5, .68, -1.05], [k * .72, .86, -1.1]); box('glass', .17, .075, .01, k * .78, .88, -1.08);
  }
  put('carbon', loft([{ z: -1.5, w: .5, h: .02, y: -.1, e: 6 }, { z: -.8, w: 1.18, h: .03, y: -.1, e: 6 }, { z: 1.4, w: 1.2, h: .03, y: -.1, e: 6 }, { z: 2.4, w: .85, h: .03, y: -.08, e: 6 }, { z: 3.4, w: .82, h: .03, y: .12, e: 6 }], 26, 24));
  put('metal', new THREE.LatheGeometry([[.13, -.1], [.17, .05], [.25, .3], [.33, .62], [.36, .9], [.335, .9], [.3, .62], [.2, .28], [.12, .05]].map(q => new THREE.Vector2(...q)), 48), 0, .45, 3.45, Math.PI / 2); for (let i = 0; i < 5; i++) put('metal', new THREE.TorusGeometry(.235 + i * .026, .011, 6, 44), 0, .45, 3.68 + i * .12);
  put('hot', new THREE.CircleGeometry(.2, 32), 0, .45, 3.62); box('rain', .1, .2, .04, 0, .02, 3.72); rod('metal', .008, [0, .72, -2.0], [0, 1.02, -1.95]);
  return Object.fromEntries(Object.entries(parts).map(([k, l]) => [k, mergeGeometries(l)]));
}
const models = { near: model(.72), far: model(.28) }; // yours, and the ones you race

/* Livery: u runs round the body from the belly, v from nose to tail */
const livery = (base, spine, ink, name) => canvasTex(name ? 1024 : 512, name ? 2048 : 1024, (x, w, h) => {
  x.fillStyle = base; x.fillRect(0, 0, w, h); x.fillStyle = spine; x.beginPath(); x.moveTo(w * .5, 0); x.bezierCurveTo(w * .56, h * .3, w * .6, h * .5, w * .74, h * .75); x.lineTo(w * .74, h); x.lineTo(w * .26, h); x.lineTo(w * .26, h * .75); x.bezierCurveTo(w * .4, h * .5, w * .44, h * .3, w * .5, 0); x.fill();
  x.strokeStyle = 'rgba(0,0,0,.42)'; x.lineWidth = 2; for (const v of [.12, .25, .33, .46, .58, .69, .8, .91]) { x.beginPath(); x.moveTo(0, v * h); x.lineTo(w, v * h); x.stroke(); } for (const u of [.2, .36, .64, .8]) { x.beginPath(); x.moveTo(u * w, h * .3); x.lineTo(u * w, h); x.stroke(); }
  x.fillStyle = 'rgba(0,0,0,.5)'; for (const v of [.12, .33, .58, .8]) for (let i = 0; i < 40; i++) x.fillRect(i * w / 40, v * h + 7, 3, 3);
  for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(20,16,14,${rnd(i) * .07})`; x.fillRect(rnd(i + 1e3) * w, rnd(i + 2e3) * h, 1 + rnd(i + 3e3) * 3, 14 + rnd(i + 4e3) * 90); }
  x.fillStyle = ink; x.font = '700 condensed 74px Anek'; x.textAlign = 'center'; if (name) for (const u of [.25, .75]) { x.save(); x.translate(w * u, h * .345); x.rotate(u < .5 ? Math.PI / 2 : -Math.PI / 2); x.fillText('DESHMUKH', 0, 30); x.restore(); }
});
const weave = canvasTex(64, 64, (x) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 4 < 2 ? '#1a1b1e' : '#101113'; x.fillRect(i * 8, j * 8, 8, 8); } }); weave.wrapS = weave.wrapT = THREE.RepeatWrapping; weave.repeat.set(6, 6);
const shared = { carbon: new THREE.MeshPhysicalMaterial({ map: weave, roughness: .42, metalness: .3, clearcoat: .7, clearcoatRoughness: .25, side: 2 }), metal: new THREE.MeshStandardMaterial({ color: '#a59a90', roughness: .28, metalness: 1, side: 2 }), glass: new THREE.MeshPhysicalMaterial({ color: '#0a0d14', roughness: .06, metalness: .4, clearcoat: 1 }) };

const plumeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, uniforms: { t: { value: 0 } },
  vertexShader: 'attribute float pw;varying vec3 vN,vV;varying float vL,vP;void main(){vL=uv.y;vP=pw;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}'.replace('attribute float pw;', 'uniform float pw;'),
  fragmentShader: 'uniform float t;varying vec3 vN,vV;varying float vL,vP;void main(){float f=pow(abs(dot(normalize(vN),normalize(vV))),1.6),l=1.-vL;float d=.75+.25*sin(l*46.-t*38.);vec3 c=mix(vec3(.35,.62,1.)*1.7,vec3(1.,.36,.1)*.8,smoothstep(0.,.55,l));gl_FragColor=vec4(c*f*d*pow(1.-l,2.2)*vP,1.);}' });
const plumeGeo = new THREE.CylinderGeometry(1, .18, 1, 28, 14, true).rotateX(-Math.PI / 2).translate(0, 0, .5);
{ const p = plumeGeo.attributes.position, uv = plumeGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setY(i, 1 - p.getZ(i)); for (let i = 0; i < p.count; i++) { const z = p.getZ(i), a = Math.atan2(p.getY(i), p.getX(i)), r = 1 - z * .75 + .12 * Math.sin(z * 9); p.setXY(i, Math.cos(a) * r, Math.sin(a) * r); } }

export function makeShip({ base = '#eceae4', spine = '#b3121d', accent = '#c4141f', ink = '#16171a', shadow = false } = {}) {
  const geo = shadow ? models.near : models.far, Paint = shadow ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial, coat = shadow ? { clearcoat: 1, clearcoatRoughness: .1 } : {};
  const g = new THREE.Group(), hot = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1) }), rain = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, .12, .1) }), plumes = [];
  const mats = { ...shared, hot, rain, paint: new Paint({ map: livery(base, spine, ink), roughness: .34, metalness: .08, ...coat, side: 2 }), body: new Paint({ map: livery(base, spine, ink, true), roughness: .34, metalness: .08, ...coat, side: 2 }), accent: new Paint({ color: accent, roughness: .36, ...coat, side: 2 }) };
  for (const k in geo) { const m = new THREE.Mesh(geo[k], mats[k] || mats.accent); if (k === 'flap') { m.position.set(0, 1.52, 3.35); g.userData.flap = m; } m.castShadow = m.receiveShadow = shadow && k !== 'hot' && k !== 'rain'; g.add(m); }
  for (const [x, y, z, r, l] of [[0, .45, 4.3, .31, 5.4], [-1.62, .16, 3.15, .24, 2.7], [1.62, .16, 3.15, .24, 2.7], [-1.62, .12, -1.6, .17, 1.2], [1.62, .12, -1.6, .17, 1.2]]) { const m = plumeMat.clone(); m.uniforms = { t: { value: 0 }, pw: { value: 0 } }; const p = new THREE.Mesh(plumeGeo, m); p.position.set(x, y, z); p.userData = { r, l }; p.frustumCulled = false; g.add(p); plumes.push(p); }
  g.userData.burn = (k, t, open = 0) => { g.userData.flap.rotation.x = -.12 + open * .62; hot.color.setRGB(.2 + 2.3 * k, .08 + 1.15 * k, .05 + .75 * k); rain.color.setRGB(Math.sin(t * 13) > 0 ? 5 : .6, .06, .05); for (const p of plumes) { p.visible = k > .02; p.scale.set(p.userData.r, p.userData.r, p.userData.l * (.25 + k * .75)); p.material.uniforms.pw.value = Math.min(1.3, k); p.material.uniforms.t.value = t; } };
  g.userData.burn(0, 0); return g;
}
