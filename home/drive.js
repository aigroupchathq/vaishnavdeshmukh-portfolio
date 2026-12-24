import * as THREE from 'three';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { FontLoader } from './lib/FontLoader.js';
import { TextGeometry } from './lib/TextGeometry.js';

const $ = id => document.getElementById(id);
const canvas = $('c');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch { location.replace('page.html'); throw new Error('WebGL unavailable'); }
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

/* ---------- worlds: s is distance along the road ---------- */
const WORLDS = [
  { s: -60, sky: '#d8364a', ground: '#b31e30', road: '#7d0f1d', kerb: '#ffffff', ink: '#ffffff', fog: 190 },
  { s: 318, sky: '#35b088', ground: '#148a66', road: '#0b4032', kerb: '#ffe9a8', ink: '#ffffff', fog: 190 },
  { s: 528, sky: '#cdb8ff', ground: '#b094ff', road: '#4b2bb5', kerb: '#ffffff', ink: '#160b33', fog: 26 },
  { s: 742, sky: '#fff0a6', ground: '#ffd52e', road: '#d3101c', kerb: '#140d08', ink: '#140d08', fog: 190 },
  { s: 962, sky: '#e2fa9d', ground: '#b9ea3d', road: '#24343a', kerb: '#ffffff', ink: '#0d2a33', fog: 190 },
  { s: 1112, sky: '#20265f', ground: '#161a45', road: '#4a47a8', kerb: '#9fe6e0', ink: '#ffffff', fog: 170 },
  { s: 1312, sky: '#fff6e6', ground: '#f3e3c6', road: '#ff4a0a', kerb: '#1a0f08', ink: '#1a0f08', fog: 210 },
  { s: 1500, sky: '#86cdff', ground: '#ffffff', road: '#b31e30', kerb: '#0e2a4a', ink: '#0e2a4a', fog: 260 },
].map(w => ({ ...w, sky: new THREE.Color(w.sky), ground: new THREE.Color(w.ground), road: new THREE.Color(w.road), kerb: new THREE.Color(w.kerb) }));
const END = 1622;
const STOPS = [['Start', 0], ['Datum Atelier', 78], ['Vedic Tree OS', 322], ['Rulers Language', 534], ['Hidden Leaf', 748], ['CivicFlow', 966], ['iTHINK', 1116], ['The Driver of God', 1318], ['Contact', 1508]];

const link = (h, t) => `<a href="${h}">${t}</a>`;
/* Captions: [from s, title, text, links] */
const CAPS = [
  [-60, 'I design software. Drive through it.', 'Hold anywhere and steer, or use the arrow keys.', ''],
  [78, 'You’re driving on a car’s service book.', 'Every owner’s ink is fainter than the last.', ''],
  [196, 'The timing belt was changed. Probably.', 'That’s all the next owner gets to go on.', ''],
  [236, 'Datum Atelier', 'Services, mileage and drives on one line that moves on with the car. The app is in development.', link('https://datumatelier.uk/', 'See the site')],
  [322, 'Monday morning at a school group.', 'Fees, absences, enquiries, repairs. All of it at once.', ''],
  [430, 'Vedic Tree OS', 'It sorts the storm into the few things that need you today. A demo with sample data.', link('https://aigroupchathq.github.io/vtsystem/', 'Look around')],
  [534, '“Make our car site feel premium.”', 'This is how an AI sees that request.', ''],
  [604, 'Say what you mean.', 'Each clear instruction lifts the fog.', ''],
  [690, 'Rulers Language', 'A free guide to directing AI, and checking what it gives back.', link('https://aigroupchathq.github.io/rulers-language/', 'Use it')],
  [748, 'Go on. Hit the word.', 'Kainaat: the universe, the whole created world.', ''],
  [806, 'It leaves a rhyme behind.', 'Zaat: self, being, essence.', ''],
  [858, 'Hidden Leaf Studio', 'Jazbaat: emotions, strongly felt. A lyric tool for Hindi, Urdu and English words.', link('https://aigroupchathq.github.io/hidden-leaf-studio/', 'Write something')],
  [966, 'Everyone reports the pothole.', 'Every report becomes another ticket.', ''],
  [1052, 'CivicFlow', 'Twelve reports, one pothole, one crew. An interface study with sample data.', link('civicflow.html', 'Open it')],
  [1116, 'Thoughts will drift past.', 'You don’t have to follow them.', ''],
  [1222, 'iTHINK', 'You are not the thought. A 3D brain beside short attention exercises.', link('ithink/', 'Try it')],
  [1318, 'Let go of the wheel.', 'It isn’t yours on this stretch.', ''],
  [1408, 'The Driver of God', 'So who was driving? An essay in English and Hindi, on pride and self-will.', link('https://aigroupchathq.github.io/the-driver-of-god/', 'Read it')],
  [1508, 'I trained in logistics. I still look for the bottleneck first.', 'I’m Vaishnav, in London. Tell me what’s broken.', link('mailto:deshmukhvaishnav@gmail.com', 'deshmukhvaishnav@gmail.com') + link('https://github.com/aigroupchathq', 'GitHub') + link('page.html#progress', 'More projects')],
];

/* ---------- road ---------- */
const cx = s => 9 * Math.sin(s / 62) + 5 * Math.sin(s / 31 + 1) * ramp(s, 0, 80);
const yaw = s => Math.atan((cx(s + .5) - cx(s - .5)));
const ROAD = 5.2;
const scene = new THREE.Scene();
scene.background = new THREE.Color(); scene.fog = new THREE.Fog(0, 10, 200);
const cam = new THREE.PerspectiveCamera(50, 1, 1, 700);
const lambert = c => new THREE.MeshLambertMaterial({ color: c });
const place = (o, s, lat = 0, y = 0) => { const a = yaw(s); o.position.set(cx(s) + lat * Math.cos(a), y, -s + lat * Math.sin(a)); o.rotation.y = -a; return o; };
const add = (o, ...p) => { place(o, ...p); scene.add(o); return o; };
const shade = (m, cast = true, recv = false) => { m.traverse(x => { if (x.isMesh) { x.castShadow = cast; x.receiveShadow = recv; } }); return m; };

const sun = new THREE.DirectionalLight('#fff', 2.3);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .06;
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 62, bottom: -20, near: 1, far: 140 });
const amb = new THREE.HemisphereLight('#ffffff', '#ffffff', 1.55);
scene.add(sun, sun.target, amb);

const groundMat = lambert('#fff'), roadMat = lambert('#fff');
Object.assign(groundMat, { polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 40 }); // the road always wins over the ground
const kerbMat = lambert('#fff');
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2), groundMat); ground.receiveShadow = true; scene.add(ground);

function ribbon(a, b, half, y, mat, step = 2) {
  const p = [], u = [], ix = []; const n = Math.ceil((b - a) / step);
  for (let i = 0; i <= n; i++) {
    const s = mix(a, b, i / n), w = yaw(s);
    for (const k of [-half, half]) { p.push(cx(s) + k * Math.cos(w), y, -s + k * Math.sin(w)); u.push(k > 0 ? 1 : 0, i / n); }
    if (i < n) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
}
ribbon(-80, END + 260, ROAD, .02, roadMat);

/* kerb stones give the eye something to measure speed by */
{
  const n = Math.floor((END + 300) / 4), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .28, 1.9), kerbMat, n * 2), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) for (const k of [0, 1]) { const at = i * 4 - 60, paper = at > 82 && at < 234; o.scale.setScalar(paper ? 0 : 1); place(o, at, k ? ROAD + .3 : -ROAD - .3, .1); o.updateMatrix(); im.setMatrixAt(i * 2 + k, o.matrix); }
  im.castShadow = true; im.frustumCulled = false; scene.add(im);
}

/* ---------- lettering drawn to textures ---------- */
await Promise.all(['800 40px "Schibsted Grotesk"', '700 40px Caveat'].map(f => document.fonts.load(f))).catch(() => {});
function label(text, { w = 1024, h = 256, bg = null, fg = '#fff', size = 100, font = '800 {}px "Schibsted Grotesk"', align = 'center', alpha = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
  const lines = text.split('\n'); x.font = font.replace('{}', size);
  const widest = Math.max(...lines.map(l => x.measureText(l).width)); if (widest > w * .92) { size *= w * .92 / widest; x.font = font.replace('{}', size); }
  x.fillStyle = fg; x.globalAlpha = alpha; x.textAlign = align; x.textBaseline = 'middle';
  lines.forEach((l, i) => x.fillText(l, align === 'center' ? w / 2 : w * .04, h / 2 + (i - (lines.length - 1) / 2) * size * 1.08));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const onRoad = (text, s, w, d, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: label(text, o), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.renderOrder = 2; return add(m, s, 0, .07); };
function board(tex, w, h, s, lat, y, legs = '#1a1a1a') {
  const g = new THREE.Group(), dark = lambert(legs), face = new THREE.Mesh(new THREE.BoxGeometry(w, h, .3), [dark, dark, dark, dark, new THREE.MeshBasicMaterial({ map: tex }), dark]);
  face.position.y = y + h / 2; g.add(face);
  for (const k of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.35, y + .4, .35), dark); l.position.set(k * w * .44, y / 2, -.05); g.add(l); }
  return add(shade(g), s, lat);
}

/* ---------- the car: same silhouette as the original drive ---------- */
const car = new THREE.Group(), body = new THREE.Group(), wheels = [], steerers = []; car.add(body); scene.add(car);
{
  const side = (pts, w, mat) => { const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 2 }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); const m = new THREE.Mesh(g, mat); body.add(m); return m; };
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .35 }), dark = lambert('#15171c');
  side([[-2.16, .32], [2.14, .32], [2.26, .5], [2.14, .72], [.64, .87], [-1.52, .92], [-2.12, .87], [-2.22, .58]], 1.72, white);
  side([[.64, .86], [-.04, 1.33], [-.98, 1.36], [-1.64, .91]], 1.44, dark);
  const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); body.add(b); };
  box(1.2, .06, .92, 0, 1.4, .52, white); box(1.9, .08, 3.9, 0, .34, 0, dark);
  const red = new THREE.MeshBasicMaterial({ color: '#ff1f33' });
  for (const k of [-1, 1]) { box(.56, .15, .08, k * .56, .7, 2.26, red); box(.44, .12, .08, k * .58, .56, -2.3, new THREE.MeshBasicMaterial({ color: '#fff7d6' })); box(.06, .24, .16, k * .5, .98, 1.94, dark); }
  box(1.72, .07, .4, 0, 1.12, 1.98, white);
  for (const [x, z] of [[-.92, -1.36], [.92, -1.36], [-.92, 1.32], [.92, 1.32]]) {
    const h = new THREE.Group(), w = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(.39, .39, .3, 24).rotateZ(Math.PI / 2), dark), r = new THREE.Mesh(new THREE.BoxGeometry(.32, .1, .52), lambert('#ddd')), r2 = r.clone(); r2.rotation.x = Math.PI / 2;
    w.add(t, r, r2); h.add(w); h.position.set(x, .39, z); car.add(h); wheels.push(w); if (z < 0) steerers.push(h);
  }
  shade(car);
}

/* ---------- letters you can knock over ---------- */
const blocks = [];
const font = await new Promise((ok, no) => new FontLoader().load(new URL('./fonts/letters.json', import.meta.url).href, ok, undefined, no));
function word(text, s, size, color, extra = 0) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: .6 }), parts = [...text].map(ch => { const g = new TextGeometry(ch, { font, size, depth: size * .32, curveSegments: 5, bevelEnabled: true, bevelSize: size * .012, bevelThickness: size * .02, bevelSegments: 1 }); g.computeBoundingBox(); const b = g.boundingBox, w = b.max.x - b.min.x; g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -(b.min.z + b.max.z) / 2); return { g, w, h: b.max.y - b.min.y }; });
  const gap = size * .1, total = parts.reduce((a, p) => a + p.w + gap, -gap); let x = -total / 2;
  for (const p of parts) {
    const m = new THREE.Mesh(p.g, mat); shade(m, true, true); add(m, s, x + p.w / 2, p.h / 2 + extra); x += p.w + gap;
    blocks.push({ m, w: p.w, h: p.h, s, home: m.position.clone(), rot: m.quaternion.clone(), v: new THREE.Vector3(), a: new THREE.Vector3(), hit: false, note: blocks.length });
  }
}
word('VAISHNAV', 32, 2.5, '#ffffff');
word('KAINAAT', 792, 3, '#140d08'); word('ZAAT', 844, 3.6, '#140d08'); word('JAZBAAT', 900, 3, '#140d08');

/* ---------- 1 Datum: the road is the service book ---------- */
{
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#efe6cf'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#8fa9c4'; x.fillRect(0, 120, 256, 5); x.fillStyle = '#d9707a'; x.fillRect(26, 0, 3, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 26); t.anisotropy = 8;
  ribbon(84, 232, 8.4, .05, new THREE.MeshLambertMaterial({ map: t }));
  const hand = { font: '700 {}px Caveat', fg: '#1d2f66', size: 200, h: 440 };
  onRoad('12.4.96\nOil + filter', 108, 14.5, 17, hand);
  onRoad('3.3.99\nClutch, Le Mans trip', 134, 15, 17, { ...hand, alpha: .72 });
  onRoad('11.03\nBrakes all round', 160, 14.5, 17, { ...hand, alpha: .45 });
  onRoad('Timing belt + pump, 64,2', 185, 15, 13, { ...hand, h: 300, alpha: .22 });
  onRoad('receipt in glovebox?', 211, 14, 12, { ...hand, h: 260, fg: '#c0182b', alpha: .85 });
  const tyre = new THREE.TorusGeometry(1, .42, 10, 22).rotateX(Math.PI / 2), tm = lambert('#1c1014');
  [[92, 13], [120, -14], [144, 13], [170, -13], [196, 14], [222, -13]].forEach(([s, l], i) => { for (let k = 0; k < 2 + i % 3; k++) add(shade(new THREE.Mesh(tyre, tm)), s, l + (k % 2) * .16, .42 + k * .82); });
  ribbon(236, 312, .22, .06, new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  [['61,380', 'Change of keeper', 250, 1], ['62,905', 'Annual service', 270, -1], ['64,210', 'Timing belt, water pump', 290, 1]].forEach(([m, d, s, k]) => board(label(m + '\n' + d, { bg: '#0a0a0c', size: 110 }), 7.4, 2.6, s, k * 9.6, 1.4));
}

/* ---------- 2 Vedic Tree: a storm that sorts itself ---------- */
const papers = [];
{
  const geo = new THREE.BoxGeometry(1.5, .05, 2.05), tints = ['#ffffff', '#ffe9a8', '#ffc4b8', '#c9f0de'], heads = ['Admissions', 'Attendance', 'Operations', 'Finance'];
  for (let i = 0; i < 132; i++) {
    const m = shade(new THREE.Mesh(geo, lambert(tints[i % 4]))), q = i % 4, k = Math.floor(i / 4), r = n => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
    const from = new THREE.Object3D(), to = new THREE.Object3D();
    place(from, 352 + r(1) * 78, (r(2) - .5) * 24, 1.8 + r(3) * 9); place(to, 446, (q < 2 ? -1 : 1) * (8.2 + (q % 2) * 4), .1 + k * .09);
    m.position.copy(from.position); papers.push({ m, from: from.position, to: to.position, ry: to.rotation.y, r1: r(4) * 6, r2: r(5) * 6, d: r(6) * .3 }); scene.add(m);
  }
  heads.forEach((h, q) => board(label(h, { bg: '#0b342b', fg: '#ffe9a8', size: 170, h: 220 }), 3.7, .85, 449.5, (q < 2 ? -1 : 1) * (8.2 + (q % 2) * 4), 3.7, '#0b342b'));
  const tex = await new THREE.TextureLoader().loadAsync(new URL('./school-1100.webp', import.meta.url).href).catch(() => null);
  if (tex) { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; board(tex, 21, 13.1, 512, 18, 2.6, '#0b342b').rotation.y -= .42; }
}

/* ---------- 3 Rulers Language: fog that lifts ---------- */
const GATES = [[622, 'Know the terrain'], [650, 'Name the choice'], [678, 'Set the stop point']];
{
  onRoad('?', 566, 7, 8, { w: 512, h: 512, size: 520, fg: '#ffffff', alpha: .8 }); onRoad('?', 594, 7, 8, { w: 512, h: 512, size: 520, fg: '#ffffff', alpha: .55 });
  GATES.forEach(([s, t]) => board(label(t, { bg: '#160b33', size: 130, h: 230 }), 14.4, 3.2, s, 0, 5.4, '#160b33'));
  const bar = new THREE.Mesh(new THREE.PlaneGeometry(ROAD * 2 - .8, 1.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff' })); add(bar, 716, 0, .06);
  onRoad('STOP', 709, 8.4, 8, { w: 512, h: 512, size: 250 });
}

/* ---------- 5 CivicFlow: twelve pins, one pothole ---------- */
const pins = [], HOLE = 1024;
{
  add(new THREE.Mesh(new THREE.CircleGeometry(2.1, 11).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#05090b' })), HOLE, .4, .05);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2, 2.7, 11).rotateX(-Math.PI / 2), lambert('#5d7077')); add(ring, HOLE, .4, .045);
  const cols = ['#ff5a4f', '#ffb21f', '#1f9fd6', '#6d38d9'], head = new THREE.SphereGeometry(.95, 20, 14), cone = new THREE.ConeGeometry(.72, 1.9, 18).rotateX(Math.PI), dot = new THREE.SphereGeometry(.36, 12, 10);
  for (let i = 0; i < 12; i++) { const g = new THREE.Group(), m = lambert(cols[i % 4]), h = new THREE.Mesh(head, m), c = new THREE.Mesh(cone, m), d = new THREE.Mesh(dot, new THREE.MeshBasicMaterial({ color: '#fff' })); h.position.y = 2.5; c.position.y = .98; d.position.set(0, 2.55, .72); g.add(h, c, d); shade(g); g.visible = false; scene.add(g); const a = i / 12 * Math.PI * 2; const o = place(new THREE.Object3D(), HOLE + Math.sin(a) * 6.4, .4 + Math.cos(a) * 6.2); const one = place(new THREE.Object3D(), HOLE + 1, 7.8); pins.push({ g, at: o.position, one: one.position, i }); }
}
const tally = Array.from({ length: 13 }, (_, i) => label(i === 0 ? 'No reports' : i === 12 ? '12 reports.\nOne pothole.' : i + (i === 1 ? ' report' : ' reports'), { bg: '#0d2a33', size: 150, h: 330 }));
const tallyBoard = board(tally[0], 11, 3.6, 1046, 0, 6, '#0d2a33'), tallyMat = tallyBoard.children[0].material[4];

/* ---------- 6 iTHINK: the brain, and passing thoughts ---------- */
const brain = new THREE.Group(), tilt = new THREE.Group(); tilt.add(brain); add(tilt, 1236, 0, 14.5); tilt.rotateX(.5); brain.rotation.y = 1.9; const thoughts = [];
new GLTFLoader().load(new URL('../ithink/models/neurotorium/brain.glb', import.meta.url).href, g => {
  const o = g.scene; o.traverse(m => { if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ color: '#ff9fb4', roughness: .55 }); });
  const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), k = 22 / Math.max(...b.getSize(new THREE.Vector3()).toArray()); o.position.copy(c).multiplyScalar(-k); o.scale.setScalar(k); brain.add(o);
});
['Did I lock the door?', 'They saw that.', 'I’m behind.', 'What if it fails?', 'Say something clever.', 'I should reply.', 'Not good enough.', 'Remember this.'].forEach((t, i) => {
  const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: label(t, { h: 200, size: 120, fg: ['#9fe6e0', '#ffe27a', '#ffffff', '#c9b3ff'][i % 4] }), transparent: true, depthWrite: false })); g.scale.set(8.6, 1.7, 1); g.visible = false; scene.add(g); thoughts.push({ g, s: 1144 + i * 13, i });
});

/* ---------- 7 The Driver of God ---------- */
const orb = new THREE.Group(); add(orb, 1486, 0, 17);
orb.add(new THREE.Mesh(new THREE.CircleGeometry(24, 72), new THREE.MeshBasicMaterial({ color: '#1b1d2a', fog: false })), new THREE.Mesh(new THREE.RingGeometry(26, 27, 90), new THREE.MeshBasicMaterial({ color: '#ff4a0a', fog: false, side: 2 })), new THREE.Mesh(new THREE.RingGeometry(30, 30.4, 90), new THREE.MeshBasicMaterial({ color: '#1a0f08', fog: false, side: 2 })));
onRoad('Who is', 1366, 9, 6, { fg: '#fff6e6', size: 280, h: 420 }); onRoad('driving?', 1376, 9, 6, { fg: '#fff6e6', size: 260, h: 420 });

/* ---------- 8 arrival ---------- */
word('HELLO', 1596, 4.4, '#b31e30');

/* ---------- input ---------- */
const keys = {}, ptr = { on: false, x: 0 }; let touched = false, wheelPush = 0;
const K = { ArrowUp: 'f', w: 'f', W: 'f', ' ': 'f', ArrowDown: 'b', s: 'b', S: 'b', ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r' };
addEventListener('keydown', e => { if (e.target.closest?.('a,button') && (e.key === ' ' || e.key === 'Enter')) return; const k = K[e.key]; if (k && !e.metaKey && !e.ctrlKey) { keys[k] = touched = true; e.preventDefault(); } });
addEventListener('keyup', e => { const k = K[e.key]; if (k) keys[k] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; ptr.on = false; });
canvas.addEventListener('pointerdown', e => { ptr.on = touched = true; ptr.x = e.clientX / innerWidth * 2 - 1; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { ptr.x = e.clientX / innerWidth * 2 - 1; });
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { ptr.on = false; });
canvas.addEventListener('wheel', e => { e.preventDefault(); touched = true; wheelPush = clamp(wheelPush + e.deltaY * .02, -14, 30); }, { passive: false });

/* ---------- sound, off until asked ---------- */
let ac = null, eng = null, engGain = null, loud = false;
$('snd').onclick = () => {
  loud = !loud; $('snd').textContent = loud ? 'Sound on' : 'Sound off'; $('snd').setAttribute('aria-pressed', loud);
  if (loud && !ac) { ac = new AudioContext(); eng = ac.createOscillator(); eng.type = 'sawtooth'; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; engGain = ac.createGain(); engGain.gain.value = 0; eng.connect(f).connect(engGain).connect(ac.destination); eng.start(); }
};
const SCALE = [220, 246.9, 277.2, 329.6, 370, 440, 493.9, 554.4];
function note(i, v = .16) { if (!loud || !ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.value = SCALE[i % 8]; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .9); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 1); }

/* ---------- jumping between projects ---------- */
$('nav').innerHTML = STOPS.map(([n], i) => `<button type="button" data-i="${i}">${n}</button>`).join('');
$('nav').onclick = e => { const b = e.target.closest('button'); if (b) { jump(STOPS[b.dataset.i][1] + (+b.dataset.i ? 4 : 0)); canvas.focus(); } };
let s = 0, v = 0, lat = 0, steer = 0, bump = 0, bv = 0, inHole = false, shownCap = -1, shownStop = -1, shownTally = -1, camS = 0, camLat = 0;
const resetBlocks = () => { for (const b of blocks) if (b.hit) { b.hit = false; b.m.position.copy(b.home); b.m.quaternion.copy(b.rot); b.v.set(0, 0, 0); b.a.set(0, 0, 0); } };
function jump(to) { touched = true; s = camS = to; v = 0; lat = camLat = 0; wheelPush = 0; resetBlocks(); setWorld(); }

/* ---------- world colour follows the car ---------- */
const tmp = new THREE.Color();
function setWorld() {
  let i = 0; while (i < WORLDS.length - 1 && s > WORLDS[i + 1].s - 12) i++;
  const a = WORLDS[Math.max(0, i - 1)], b = WORLDS[i], t = i ? ramp(s, b.s - 12, b.s + 12) : 1;
  scene.background.lerpColors(a.sky, b.sky, t); scene.fog.color.copy(scene.background); groundMat.color.lerpColors(a.ground, b.ground, t); roadMat.color.lerpColors(a.road, b.road, t); kerbMat.color.lerpColors(a.kerb, b.kerb, t);
  let far = mix(a.fog, b.fog, t); if (i === 2) far = mix(far, 190, (ramp(s, 612, 626) + ramp(s, 640, 654) + ramp(s, 668, 682)) / 3); if (i === 3) far = mix(190, b.fog, t);
  scene.fog.far = far; scene.fog.near = far * .32; amb.color.copy(tmp.set('#ffffff').lerp(scene.background, .25));
  document.body.style.setProperty('--ink', (t > .5 ? b : a).ink);
  document.body.style.setProperty('--sky', '#' + scene.background.getHexString());
  let c = 0; while (c < CAPS.length - 1 && s >= CAPS[c + 1][0]) c++;
  if (c !== shownCap) { shownCap = c; $('ti').textContent = CAPS[c][1]; $('tx').textContent = CAPS[c][2]; $('li').innerHTML = CAPS[c][3]; }
  let n = 0; while (n < STOPS.length - 1 && s >= STOPS[n + 1][1]) n++;
  if (n !== shownStop) { shownStop = n; [...$('nav').children].forEach((x, k) => { x.setAttribute('aria-current', k === n); if (k === n) $('nav').scrollTo({ left: x.offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' }); }); }
}

/* ---------- one step of the simulation ---------- */
const q = new THREE.Quaternion(), ax = new THREE.Vector3();
function step(dt, time) {
  const ghost = s > 1322 && s < 1440;                      // The Driver of God: the wheel is not yours
  let gas = (keys.f || ptr.on ? 1 : 0) - (keys.b ? 1 : 0), turn = (keys.r ? 1 : 0) - (keys.l ? 1 : 0); if (ptr.on) turn = clamp(ptr.x * 1.7, -1, 1);
  if (!touched && !calm) gas = s < 14 ? .3 : 0;            // roll gently towards the first letters
  const limit = !touched ? 7 : 27;
  v += (gas > 0 ? 15 * gas * (1 - v / limit) : gas < 0 ? (v > 0 ? -34 : -9 * (1 + v / 9)) : -v * .85) * dt;
  if (wheelPush) { v += wheelPush * dt * 3; wheelPush *= Math.exp(-dt * 5); if (Math.abs(wheelPush) < .05) wheelPush = 0; }
  if (ghost) { v += (17 - v) * dt * 2; turn = 0; const want = 2.7 * Math.sin((s - 1322) / 13); steer += ((want - lat) * .9 - steer) * dt * 6; }
  else steer += (turn - steer) * Math.min(1, dt * 7);
  v = clamp(v, -8, 30);
  const old = s; s = clamp(s + v * dt, -8, END); if (s === END || s === -8) v = 0;
  lat = clamp(lat + steer * Math.min(1, Math.abs(v) / 8) * 6.4 * Math.sign(v || 1) * dt, -4.1, 4.1);
  const dHole = Math.hypot(s - HOLE, lat - .4); if (dHole < 2.2 && !inHole && Math.abs(v) > 2) { inHole = true; bv = 4.6; v *= .7; note(0, .3); } if (dHole > 4) inHole = false;
  bv += (-bump * 130 - bv * 7) * dt; bump += bv * dt;

  const a = yaw(s), h = -a - steer * .2 * Math.min(1, Math.abs(v) / 6);
  car.position.set(cx(s) + lat * Math.cos(a), 0, -s + lat * Math.sin(a)); car.rotation.y = h;
  body.position.y = Math.max(-.12, bump) + (calm ? 0 : Math.sin(time * 31) * .006); body.rotation.z = steer * .06 * Math.min(1, v / 14); body.rotation.x = clamp(gas * .02 + bv * .02, -.09, .09);
  for (const w of wheels) w.rotation.x -= (s - old) / .39; for (const w of steerers) w.rotation.y = -steer * .42;

  for (const b of blocks) {
    if (!b.hit) {
      if (Math.abs(b.s - s) > 5) continue; const p = car.worldToLocal(ax.copy(b.m.position));
      if (Math.abs(p.x) < b.w / 2 + .95 && Math.abs(p.z) < 2.9 && Math.abs(v) > 1) { b.hit = true; const f = Math.max(7, Math.abs(v)), sg = Math.sign(p.x || 1); b.v.set(Math.sin(-h) * f * .85 * Math.sign(v) + sg * (2 + f * .16), 3.6 + f * .24, -Math.cos(h) * f * .95 * Math.sign(v)); b.a.set(-f * .24, sg * 1.4, -sg * f * .13); v *= .955; note(b.note); }
      continue;
    }
    if (s < b.s - 60 || s > b.s + 150) { b.hit = false; b.m.position.copy(b.home); b.m.quaternion.copy(b.rot); b.v.set(0, 0, 0); b.a.set(0, 0, 0); continue; }
    if (b.v.lengthSq() < .02 && b.m.position.y < b.h * .3) continue;
    b.v.y -= 19 * dt; b.m.position.addScaledVector(b.v, dt); const w = b.a.length(); if (w > .01) b.m.quaternion.premultiply(q.setFromAxisAngle(ax.copy(b.a).divideScalar(w), w * dt));
    const up = Math.abs(ax.set(0, 1, 0).applyQuaternion(b.m.quaternion).y), rest = mix(b.h * .17, b.h * .5, up);
    if (b.m.position.y < rest) { b.m.position.y = rest; if (b.v.y < -2) { b.v.y *= -.34; note(b.note + 2, .05); } else b.v.y = 0; b.v.x *= .82; b.v.z *= .82; b.a.multiplyScalar(up > .25 && w > .3 ? .97 : .7); }
  }
}

/* ---------- things driven by where you are ---------- */
const eul = new THREE.Euler();
function scenery(time) {
  if (s > 280 && s < 560) for (const p of papers) { const t = ramp(s, 392 + p.d * 40, 424 + p.d * 40), w = calm ? 0 : time; p.m.position.lerpVectors(p.from, p.to, t); p.m.position.y += (Math.sin(w * 1.3 + p.r1) * .8 + Math.sin(t * Math.PI) * 5) * (t < 1 ? 1 - t * .6 : 0) * (t === 1 ? 0 : 1); p.m.rotation.copy(eul.set((p.r1 + w * .9) * (1 - t), p.ry * t + (p.r2 + w * .5) * (1 - t), p.r2 * (1 - t))); }
  if (s > 900 && s < 1110) {
    let n = 0; for (const p of pins) { const f = ramp(s, 978 + p.i * 2.6, 985 + p.i * 2.6), m = ramp(s, 1026, 1040); if (f > .9) n++; p.g.position.lerpVectors(p.at, p.one, m); p.g.position.y = (1 - f) * 34 + Math.sin(m * Math.PI) * 4; p.g.visible = f > 0 && (p.i === 0 || m < .995); }
    if (n !== shownTally) { shownTally = n; tallyMat.map = tally[n]; tallyMat.needsUpdate = true; }
  }
  if (s > 1050 && s < 1330) { if (!calm) brain.rotation.y += .0035; for (const t of thoughts) { const a = calm ? t.i : time * .5 + t.i * 1.7; place(t.g, t.s, Math.sin(a) * 9, 3 + Math.cos(a * .7) * 1.3); t.g.visible = true; t.g.material.opacity = ramp(Math.abs(t.s - s), 4, 13); } }
  for (const [o, at] of [[orb, 1486]]) { o.visible = s > 1270 && s < at - 2; }
}

let ratio = 0;
function resize() { const w = canvas.clientWidth, h = Math.max(1, canvas.clientHeight); renderer.setPixelRatio(ratio || Math.min(devicePixelRatio, w < 700 ? 1.75 : 2)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 64 : 48; cam.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(canvas); resize();
const look = new THREE.Vector3();
function view(dt) {
  camS += (s - camS) * Math.min(1, dt * 9); camLat += (lat - camLat) * Math.min(1, dt * 3.5);
  const tall = cam.aspect < 1, back = (tall ? 13 : 10.5) + Math.max(0, v) * .09, cs = camS - back, a = yaw(cs), l = camLat * .7;
  cam.position.set(cx(cs) + l * Math.cos(a), (tall ? 6.4 : 4.9) + bump * .25, -cs + l * Math.sin(a));
  const ls = camS + 13; look.set(cx(ls) + camLat * .45, tall ? 3 : 2.7, -ls); cam.lookAt(look);
  ground.position.set(car.position.x, 0, car.position.z);
  sun.target.position.set(car.position.x, 0, car.position.z - 18); sun.position.copy(sun.target.position).add(ax.set(-26, 44, 24));
}
const odo = $('odo'); let slow = 0, last = 0, acc = 0, time = 0;
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; acc += dt; let n = 0;
  while (acc >= 1 / 90 && n++ < 10) { step(1 / 90, time); time += 1 / 90; acc -= 1 / 90; } if (n > 10) acc = 0;
  setWorld(); scenery(time); view(dt);
  slow = slow * .97 + dt * .03; if (now > 4000 && slow > .03 && (ratio || renderer.getPixelRatio()) > .8) { ratio = (ratio || renderer.getPixelRatio()) * .8; renderer.setPixelRatio(ratio); slow = .016; } // keep it smooth on slower machines
  odo.textContent = (61380 + Math.round(Math.max(0, s) * 1.85)).toLocaleString('en-GB') + ' miles';
  if (engGain) { engGain.gain.value = loud ? .02 + Math.abs(v) * .0011 : 0; eng.frequency.value = 42 + Math.abs(v) * 4.2; }
  renderer.render(scene, cam);
}
setWorld(); renderer.setAnimationLoop(frame);
window.__drive = { jump, run(sec, k = {}) { Object.assign(keys, k); touched = true; for (let i = 0; i < sec * 90; i++) { step(1 / 90, time); time += 1 / 90; } view(1); }, get s() { return s; }, get v() { return v; }, hits: () => blocks.filter(b => b.hit).length };
