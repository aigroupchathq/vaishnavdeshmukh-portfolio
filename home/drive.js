import * as THREE from 'three';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { FontLoader } from './lib/FontLoader.js';
import { TextGeometry } from './lib/TextGeometry.js';
import { makeSky, dressGround, dressRoad, makeScenery, makeMotes, makeStudio, makeCar, planetMat, ringTexture } from './look.js';

const $ = id => document.getElementById(id);
const canvas = $('c');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt); // same feel at any frame rate

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: /__shot/.test(location.search) }); }
catch (e) { window.engine.fail('no-3d'); throw e; }
canvas.addEventListener('webglcontextlost', () => window.engine.fail('The graphics chip stopped responding'));
const low = location.hash === '#light' || innerWidth < 700, SHADOW = low ? 1024 : 2048;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

/* ---------- worlds: s is distance along the road ---------- */
/* sky is the colour at the horizon, which is also the haze; far and near are the distant ridges; shape is [height, how flat-topped, how busy] */
const WORLDS = [
  { s: -60, sky: '#ff8a58', top: '#a5143c', glow: '#ffd9a0', far: '#d8483f', near: '#8c1b34', ground: '#b5322a', ground2: '#e0633c', road: '#4a1a26', kerb: '#ffffff', ink: '#ffffff', key: '#ffd2a0', mote: '#ffd9a0', fog: 330, sun: [-.42, .13], disc: .062, shape: [.2, 1, 3.2], cloud: .55, water: 0, stars: 0, rows: 0, night: .12, space: 0 },
  { s: 318, sky: '#d5f2b4', top: '#0f7f6b', glow: '#fff3b0', far: '#5fb98a', near: '#146a52', ground: '#1f7f55', ground2: '#5cb560', road: '#23403a', kerb: '#ffe9a8', ink: '#ffffff', key: '#fff0c4', mote: '#fffbd0', fog: 330, sun: [.5, .3], disc: .04, shape: [.17, 0, 2.6], cloud: .8, water: 0, stars: 0, rows: 0, night: 0, space: 0 },
  { s: 528, sky: '#ffe3f0', top: '#a68af5', glow: '#ffffff', far: '#c3a6f5', near: '#8a69e0', ground: '#b39cf2', ground2: '#8f74dc', road: '#473080', kerb: '#ffffff', ink: '#160b33', key: '#ffe9f4', mote: '#ffffff', fog: 34, sun: [-.3, .22], disc: .05, shape: [.12, 0, 2], cloud: .8, water: 0, stars: 0, rows: .8, night: .1, space: 0 },
  { s: 742, sky: '#fff2b4', top: '#ffb42e', glow: '#ffffff', far: '#f2b04a', near: '#c98a1e', ground: '#f0b024', ground2: '#ffcf45', road: '#a81720', kerb: '#ffffff', ink: '#140d08', key: '#fff2c8', mote: '#ff8a1f', fog: 330, sun: [.38, .2], disc: .07, shape: [.11, 0, 2.4], cloud: .7, water: 0, stars: 0, rows: .75, night: 0, space: 0 },
  { s: 962, sky: '#f4ffc4', top: '#5fd0c2', glow: '#ffffff', far: '#9fd9b0', near: '#5cb59a', ground: '#a9d84a', ground2: '#8cc63c', road: '#33464c', kerb: '#ffffff', ink: '#0d2a33', key: '#fffbe0', mote: '#ffffff', fog: 300, sun: [-.5, .34], disc: .035, shape: [.2, .85, 9], cloud: .95, water: 0, stars: 0, rows: 0, night: 0, space: 0 },
  { s: 1112, sky: '#7a5fd0', top: '#0b1038', glow: '#ffc4e6', far: '#3b3a9c', near: '#191d58', ground: '#1b2264', ground2: '#262e80', road: '#2a2c66', kerb: '#9fe6e0', ink: '#ffffff', key: '#b9b4ff', mote: '#ffe6b0', fog: 300, sun: [.36, .27], disc: .055, shape: [.13, 0, 2.8], cloud: .28, water: 1, stars: 1, rows: 0, night: 1, space: 0 },
  { s: 1312, sky: '#fff0d4', top: '#ff9d5c', glow: '#ffffff', far: '#f0b27a', near: '#d98a4e', ground: '#e9b878', ground2: '#f8d6a0', road: '#e2460f', kerb: '#1a0f08', ink: '#1a0f08', key: '#ffe6bd', mote: '#ffffff', fog: 340, sun: [0, .2], disc: 0, shape: [.13, 0, 1.7], cloud: .4, water: 0, stars: 0, rows: .3, night: 0, space: 0 },
  { s: 1500, sky: '#ffa48c', top: '#6c1f78', glow: '#ffe0a0', far: '#c14a86', near: '#6d2468', ground: '#8c2f66', ground2: '#a83e70', road: '#33182f', kerb: '#ffe14d', ink: '#ffffff', key: '#ffc9a0', mote: '#ffe14d', fog: 340, sun: [-.24, .1], disc: .08, shape: [.12, .3, 3], cloud: .7, water: 0, stars: .35, rows: 0, night: .3, space: 0 },
  { s: 1700, sky: '#0b0a26', top: '#05060f', glow: '#ffd9b0', far: '#5a2a9c', near: '#c2457e', ground: '#0c0d2b', ground2: '#0c0d2b', road: '#33182f', kerb: '#ffe14d', ink: '#ffffff', key: '#ffffff', mote: '#ffffff', fog: 420, sun: [-.24, .1], disc: 0, shape: [0, 0, 3], cloud: 0, water: 0, stars: 1, rows: 0, night: 0, space: 1, blend: 84 },
];
const TINTS = ['sky', 'top', 'glow', 'far', 'near', 'ground', 'ground2', 'road', 'kerb', 'key', 'mote'], NUMS = ['fog', 'disc', 'cloud', 'water', 'stars', 'rows', 'night', 'space'];
for (const w of WORLDS) for (const k of TINTS) w[k] = new THREE.Color(w[k]);
const GRID = 1556, EDGE = 1624, FIN = 2440, END = 2580; // starting grid, where the road runs out, finish line, last stop
const STOPS = [['Start', 0], ['Datum Atelier', 78], ['Vedic Tree OS', 322], ['Rulers Language', 534], ['Hidden Leaf', 748], ['CivicFlow', 966], ['iTHINK', 1116], ['The Driver of God', 1318], ['Space race', 1500], ['Contact', 2530]];

const link = (h, t) => `<a href="${h}">${t}</a>`;
/* Captions: [from s, title, text, links] */
const CAPS = [
  [-60, 'I design software. Drive through it.', 'Scroll, hold anywhere, or use the arrow keys.', ''],
  [78, 'You’re driving on a car’s service book.', 'Every owner’s ink is fainter than the last.', ''],
  [196, 'The timing belt was changed. Probably.', 'That’s all the next owner gets to go on.', ''],
  [236, 'Datum Atelier', 'Services, mileage and drives on one line that moves on with the car. The app is in development.', link('https://datumatelier.uk/', 'See the site')],
  [322, 'Monday morning at a school group.', 'Fees, absences, enquiries, repairs. All of it at once.', ''],
  [430, 'Vedic Tree OS', 'It sorts the storm into the few things that need you today. A demo with sample data.', link('https://aigroupchathq.github.io/vtsystem/', 'Look around')],
  [534, '“Make the car page pop.”', 'This is how an AI sees that request.', ''],
  [604, 'Say what you mean.', 'Each clear instruction lifts the fog.', ''],
  [690, 'Rulers Language', 'A free guide to directing AI, and checking what it gives back.', link('https://aigroupchathq.github.io/rulers-language/', 'Use it')],
  [748, 'Go on. Hit the word.', 'Kainaat: the universe, the whole created world.', ''],
  [802, 'कायनात', 'The same word, in its own letters.', ''],
  [828, 'It leaves a rhyme behind.', 'Zaat: self, being, essence.', ''],
  [858, 'Hidden Leaf Studio', 'Jazbaat: emotions, strongly felt. A lyric tool for Hindi, Urdu and English words.', link('https://aigroupchathq.github.io/hidden-leaf-studio/', 'Write something')],
  [966, 'Everyone reports the pothole.', 'Every report becomes another ticket.', ''],
  [1052, 'CivicFlow', 'Twelve reports, one pothole, one crew. An interface study with sample data.', link('civicflow.html', 'Open it')],
  [1116, 'Thoughts will drift past.', 'You don’t have to follow them.', ''],
  [1222, 'iTHINK', 'You are not the thought. A 3D brain beside short attention exercises.', link('ithink/', 'Try it')],
  [1318, 'Let go of the wheel.', 'It isn’t yours on this stretch.', ''],
  [1408, 'The Driver of God', 'So who was driving? An essay in English and Hindi, on pride and self-will.', link('https://aigroupchathq.github.io/the-driver-of-god/', 'Read it')],
  [1486, 'The road runs out here.', 'So does everything I’ve actually built.', ''],
  [1540, 'Five red lights.', 'When they go out, go.', ''],
  [1604, 'Formula 1, but with rockets.', 'Not built yet. One day. Fly through the rings to go faster.', ''],
  [2030, 'Let Saturn throw you.', 'It does the work. You hold the line.', ''],
  [2230, 'Delulu? Maybe.', 'So was everything on this road, once.', ''],
  [FIN, () => `P${place6 || 6}, in a race that doesn’t exist yet.`, 'The rockets are on the to-do list.', ''],
  [2516, 'I trained in logistics. I still look for the bottleneck first.', 'I’m Vaishnav, in London. Tell me what’s broken.', link('mailto:deshmukhvaishnav@gmail.com', 'deshmukhvaishnav@gmail.com') + link('https://github.com/aigroupchathq', 'GitHub') + link('page.html#progress', 'More projects')],
];

/* ---------- road ---------- */
const cx = s => 9 * Math.sin(s / 62) + 5 * Math.sin(s / 31 + 1) * ramp(s, 0, 80) + (s > 1970 ? 70 * (ramp(s, 1970, 2130) - ramp(s, 2150, 2320)) : 0); // the last part swings round Saturn
const cy = s => s < 1590 ? 0 : 150 * ramp(s, 1590, 1800) + 9 * Math.sin((s - 1760) / 58) * ramp(s, 1760, 1880) * (1 - ramp(s, 2380, 2480)); // height: zero until the launch
const yaw = s => Math.atan((cx(s + .5) - cx(s - .5)));
const ROAD = 5.2;
const scene = new THREE.Scene();
renderer.toneMapping = THREE.NeutralToneMapping; scene.environment = makeStudio(renderer); scene.environmentIntensity = .55; scene.fog = new THREE.Fog(0, 10, 200);
const cam = new THREE.PerspectiveCamera(50, 1, 1, 1500);
const lambert = c => new THREE.MeshLambertMaterial({ color: c });
const place = (o, s, lat = 0, y = 0) => { const a = yaw(s); o.position.set(cx(s) + lat * Math.cos(a), y + cy(s), -s + lat * Math.sin(a)); o.rotation.y = -a; return o; };
const add = (o, ...p) => { place(o, ...p); scene.add(o); return o; };
const shade = (m, cast = true, recv = false) => { m.traverse(x => { if (x.isMesh) { x.castShadow = cast; x.receiveShadow = recv; } }); return m; };

const sun = new THREE.DirectionalLight('#fff', 2.7), fill = new THREE.DirectionalLight('#fff', 1.25); fill.position.set(.35, .5, 1);
sun.castShadow = true; sun.shadow.mapSize.set(SHADOW, SHADOW); sun.shadow.normalBias = .06;
Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 210 });
const amb = new THREE.HemisphereLight('#ffffff', '#ffffff', 1.3);
scene.add(fill, sun, sun.target, amb);

const groundMat = lambert('#fff'), roadMat = lambert('#fff');
Object.assign(groundMat, { polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 40 }); // the road always wins over the ground
const kerbMat = lambert('#fff'), landU = {}, roadU = {}; dressGround(groundMat, landU); dressRoad(roadMat, roadU);
const dome = makeSky(), motes = makeMotes(low ? 140 : 320); scene.add(dome, motes);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2), groundMat); ground.receiveShadow = true; scene.add(ground);

function ribbon(a, b, half, y, mat, step = 2) {
  const p = [], u = [], al = [], ix = []; const n = Math.ceil((b - a) / step);
  for (let i = 0; i <= n; i++) {
    const s = mix(a, b, i / n), w = yaw(s);
    for (const k of [-half, half]) { p.push(cx(s) + k * Math.cos(w), y + cy(s), -s + k * Math.sin(w)); u.push(k > 0 ? 1 : 0, i / n); al.push(k, s); }
    if (i < n) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('along', new THREE.Float32BufferAttribute(al, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
}
ribbon(-80, EDGE, ROAD, .02, roadMat);

/* kerb stones give the eye something to measure speed by */
{
  const n = Math.floor((EDGE + 60) / 4), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.62, .16, 4.02), kerbMat, n * 2), tone = new THREE.Color(), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) for (const k of [0, 1]) { const at = i * 4 - 60, paper = at > 82 && at < 234; o.scale.setScalar(paper ? 0 : 1); place(o, at, k ? ROAD + .3 : -ROAD - .3, .1); o.updateMatrix(); im.setMatrixAt(i * 2 + k, o.matrix); im.setColorAt(i * 2 + k, tone.setScalar(i % 2 ? 1 : .24)); }
  im.receiveShadow = true; im.castShadow = true; im.frustumCulled = false; scene.add(im);
}

/* ---------- lettering drawn to textures ---------- */
await Promise.all(['800 expanded 40px Anek', '700 condensed 40px Anek', '40px "Homemade Apple"', '40px "Nothing You Could Do"', '40px "Reenie Beanie"', '40px "Shadows Into Light"', '40px "Over the Rainbow"'].map(f => document.fonts.load(f))).catch(() => {});
function label(text, { w = 1024, h = 256, bg = null, fg = '#fff', size = 100, font = '800 expanded {}px Anek', align = 'center', alpha = 1 } = {}) {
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

/* ---------- the car ---------- */
const { car, body, wheels, steerers, beam, tail } = makeCar(label('VD 1996', { w: 512, h: 128, bg: '#ffd21f', fg: '#14120c', size: 96, font: '800 condensed {}px Anek' })); scene.add(car);
const sceneryAt = makeScenery(scene, place, low);

/* ---------- letters you can knock over ---------- */
const blocks = [];
const font = await new Promise((ok, no) => new FontLoader().load(new URL('./fonts/letters.json', import.meta.url).href, ok, undefined, no));
function word(text, s, size, color, space = .1) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: .6 }), parts = [...text].map(ch => { const g = new TextGeometry(ch, { font, size, depth: size * .32, curveSegments: 5, bevelEnabled: true, bevelSize: size * .012, bevelThickness: size * .02, bevelSegments: 1 }); g.computeBoundingBox(); const b = g.boundingBox, w = b.max.x - b.min.x; g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -(b.min.z + b.max.z) / 2); return { g, w, h: b.max.y - b.min.y }; });
  const gap = size * space, total = parts.reduce((a, p) => a + p.w + gap, -gap); let x = -total / 2;
  for (const p of parts) {
    const m = new THREE.Mesh(p.g, mat); shade(m, true, true); add(m, s, x + p.w / 2, p.h / 2); x += p.w + gap;
    blocks.push({ m, w: p.w, h: p.h, s, home: m.position.clone(), rot: m.quaternion.clone(), v: new THREE.Vector3(), a: new THREE.Vector3(), hit: false, note: blocks.length });
  }
}
word('VAISHNAV', 32, 2.35, '#ffffff');
word('KAINAAT', 786, 2.7, '#140d08'); word('\uE000\uE001\uE002\uE003', 814, 4.4, '#ffffff', 0); // कायनात, one block per letter
word('ZAAT', 848, 3.4, '#140d08'); word('JAZBAAT', 900, 2.7, '#140d08');

/* ---------- 1 Datum: the road is the service book ---------- */
{
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#efe6cf'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#8fa9c4'; x.fillRect(0, 120, 256, 5); x.fillStyle = '#d9707a'; x.fillRect(26, 0, 3, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 26); t.anisotropy = 8;
  ribbon(84, 232, 8.4, .05, new THREE.MeshLambertMaterial({ map: t }));
  /* four owners, four handwritings */
  const hand = (family, size, more) => ({ font: `400 {}px "${family}"`, fg: '#1d2f66', size, h: 440, ...more });
  onRoad('12.4.96\nOil + filter', 108, 14.5, 17, hand('Homemade Apple', 135));
  onRoad('3.3.99\nClutch, Le Mans trip', 134, 15, 17, hand('Nothing You Could Do', 170, { fg: '#23232b', alpha: .74 }));
  onRoad('11.03\nBrakes all round', 160, 14.5, 17, hand('Reenie Beanie', 235, { alpha: .5 }));
  onRoad('Timing belt + pump, 64,2', 185, 15, 13, hand('Shadows Into Light', 190, { h: 300, alpha: .26 }));
  onRoad('receipt in glovebox?', 211, 14, 12, hand('Over the Rainbow', 170, { h: 260, fg: '#c0182b', alpha: .88 }));
  const tyre = new THREE.TorusGeometry(1, .42, 10, 22).rotateX(Math.PI / 2), tm = lambert('#1c1014');
  [[92, 13], [120, -14], [144, 13], [170, -13], [196, 14], [222, -13]].forEach(([s, l], i) => { for (let k = 0; k < 2 + i % 3; k++) add(shade(new THREE.Mesh(tyre, tm)), s, l + (k % 2) * .16, .42 + k * .82); });
  ribbon(236, 312, .22, .06, new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  [['61,380', 'Change of keeper', 250, 1], ['62,905', 'Annual service', 270, -1], ['64,210', 'Timing belt, water pump', 290, 1]].forEach(([m, d, s, k]) => board(label(m + '\n' + d, { bg: '#0a0a0c', size: 150, h: 360, font: '700 condensed {}px Anek' }), 7.4, 2.6, s, k * 9.6, 1.4));
}

/* ---------- 2 Vedic Tree: a storm that sorts itself ---------- */
const papers = []; let paperMesh; const PO = new THREE.Object3D();
{
  const geo = new THREE.BoxGeometry(1.5, .05, 2.05), tints = ['#ffffff', '#ffe9a8', '#ffc4b8', '#c9f0de'], heads = ['Admissions', 'Attendance', 'Operations', 'Finance'];
  paperMesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#fff', emissive: '#6d7a66' }), 132); paperMesh.castShadow = true; paperMesh.frustumCulled = false; paperMesh.visible = false; scene.add(paperMesh);
  for (let i = 0; i < 132; i++) {
    paperMesh.setColorAt(i, new THREE.Color(tints[i % 4])); const q = i % 4, k = Math.floor(i / 4), r = n => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
    const from = new THREE.Object3D(), to = new THREE.Object3D();
    place(from, 352 + r(1) * 78, (r(2) - .5) * 24, 1.8 + r(3) * 9); place(to, 446, (q < 2 ? -1 : 1) * (8.2 + (q % 2) * 4), .1 + k * .09);
    papers.push({ from: from.position, to: to.position, ry: to.rotation.y, r1: r(4) * 6, r2: r(5) * 6, d: r(6) * .3 });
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
  onRoad('STOP', 709, 8.4, 8, { w: 512, h: 512, size: 330, font: '800 condensed {}px Anek' });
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
  const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), k = 22 / Math.max(...b.getSize(new THREE.Vector3()).toArray()); o.position.copy(c).multiplyScalar(-k); o.scale.setScalar(k); brain.add(o); renderer.compile(o, cam, scene);
});
['Did I lock the door?', 'They saw that.', 'I’m behind.', 'What if it fails?', 'Say something clever.', 'I should reply.', 'Not good enough.', 'Remember this.'].forEach((t, i) => {
  const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: label(t, { h: 200, size: 120, fg: ['#9fe6e0', '#ffe27a', '#ffffff', '#c9b3ff'][i % 4] }), transparent: true, depthWrite: false })); g.scale.set(8.6, 1.7, 1); g.visible = false; scene.add(g); thoughts.push({ g, s: 1144 + i * 13, i });
});

/* ---------- 7 The Driver of God ---------- */
const orb = new THREE.Group(); add(orb, 1486, 0, 5); orb.scale.setScalar(.8);
orb.add(new THREE.Mesh(new THREE.CircleGeometry(24, 72), new THREE.MeshBasicMaterial({ color: '#1b1d2a', fog: false })), new THREE.Mesh(new THREE.RingGeometry(26, 27, 90), new THREE.MeshBasicMaterial({ color: '#ff4a0a', fog: false, side: 2 })), new THREE.Mesh(new THREE.RingGeometry(30, 30.4, 90), new THREE.MeshBasicMaterial({ color: '#1a0f08', fog: false, side: 2 })));
onRoad('Who is', 1366, 9, 6, { fg: '#fff6e6', size: 400, h: 420, font: '800 condensed {}px Anek' }); onRoad('driving?', 1376, 9, 6, { fg: '#fff6e6', size: 400, h: 420, font: '800 condensed {}px Anek' });

/* ---------- 8 the daydream: Formula 1 with rockets ---------- */
const basic = (c, o) => new THREE.MeshBasicMaterial({ color: c, ...o }), fire = c => new THREE.MeshBasicMaterial({ color: c, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, side: 2 }), glow = fire('#ff8a2a'), core = fire('#cfe0ff');
const shell = new THREE.LatheGeometry([[0, -3.9], [.1, -3.8], [.2, -3.1], [.42, -1.6], [.6, -.2], [.64, 1.2], [.5, 2.2], [.38, 2.3], [0, 2.1]].map(([a, b]) => new THREE.Vector2(a, b)), 20).rotateX(Math.PI / 2);
const pod = new THREE.LatheGeometry([[0, -1.3], [.26, -1.05], [.37, -.3], [.37, 1.1], [.28, 1.35], [0, 1.2]].map(([a, b]) => new THREE.Vector2(a, b)), 14).rotateX(Math.PI / 2), flameGeo = new THREE.LatheGeometry([[.2, 0], [.31, .25], [.3, .7], [.2, 1.6], [.09, 2.6], [0, 3.4]].map(p => new THREE.Vector2(...p)), 14).rotateX(Math.PI / 2);
{ const p = flameGeo.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const k = Math.pow(1 - p.getZ(i) / 3.4, 1.3); c.push(k, k * (.55 + .45 * k), k * k); } flameGeo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
function rocket(main, trim) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: main, roughness: .35, side: 2 }), k = lambert(trim), dark = lambert('#15171c'), flames = [];
  const put = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); g.add(o); return o; }, box = (w, h, d, ...p) => put(new THREE.BoxGeometry(w, h, d), ...p);
  put(shell, m, 0, .8, 0); put(new THREE.SphereGeometry(.3, 16, 12), k, 0, 1.42, -.25);
  put(new THREE.TorusGeometry(.46, .06, 8, 20, Math.PI), dark, 0, 1.36, -.5); box(.07, .5, .07, dark, 0, 1.45, -.98).rotation.x = .5;
  box(3.1, .07, .7, k, 0, .5, -3.35); box(2.5, .06, .3, m, 0, .68, -3.05); box(2.5, .09, .7, k, 0, 1.95, 2.05); box(2.5, .07, .3, m, 0, 1.72, 2.4);
  for (const x of [-1, 1]) { box(.06, .5, .95, m, x * 1.55, .66, -3.3); box(.07, .72, 1, m, x * 1.25, 1.75, 2.1); box(.08, 1, .5, dark, x * .3, 1.45, 1.95); put(pod, m, x * .95, .72, .7); box(1, .08, .8, dark, x * .6, .7, .6); }
  for (const [x, y, z, sc] of [[0, .8, 2.25, 1.25], [-.95, .72, 2, .85], [.95, .72, 2, .85]]) for (const [mat, q] of [[glow, 1], [core, .55]]) { const f = put(flameGeo, mat, x, y, z); f.userData = { sc: sc * q }; flames.push(f); }
  shade(g); for (const f of flames) f.castShadow = false;
  g.userData.burn = p => { for (const f of flames) { f.visible = p > .02; f.scale.set(f.userData.sc, f.userData.sc, Math.max(.01, f.userData.sc * p)); } }; g.userData.burn(0); return g;
}
const ship = rocket('#ffffff', '#ff1f33'); car.add(ship); car.rotation.order = 'YXZ';
const rivals = [['#ffd52e', '#140d08'], ['#35d0a0', '#0b342b'], ['#ff6a1a', '#ffffff'], ['#8f6bff', '#ffe14d'], ['#3fb2ff', '#ffffff']].map(([a, b], i) => { const g = rocket(a, b); g.rotation.order = 'YXZ'; g.visible = false; scene.add(g); return { g, i, s: 0, v: 0, lat: 0, pace: 56.5 + i * 2.9, nudge: 0 }; });
const lamps = [];
{
  const g = new THREE.Group(), d = lambert('#3a1030'); const bar = new THREE.Mesh(new THREE.BoxGeometry(14, 2.6, .5), d); bar.position.y = 8.6; g.add(bar);
  for (const k of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.4, 8, .4), d); l.position.set(k * 6.8, 4, 0); g.add(l); }
  for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.CircleGeometry(.95, 28), basic('#6b2352')); l.position.set((i - 2) * 2.5, 8.6, .27); g.add(l); lamps.push(l.material); }
  add(shade(g), 1590);
  const slot = new THREE.BoxGeometry(2.6, .03, .22); for (let i = 0; i < 6; i++) add(new THREE.Mesh(slot, basic('#ffffff')), GRID - 4.4 + i * 5.4, i % 2 ? 2.3 : -2.3, .06);
}
/* rings to fly through, and a trail of lights that shows how fast you're going */
const ringGlow = new THREE.TorusGeometry(4.6, .85, 8, 44);
const rings = Array.from({ length: 13 }, (_, i) => { const at = 1690 + i * 56, l = Math.sin(i * 2.4) * 5.4, g = new THREE.Mesh(new THREE.TorusGeometry(4.6, .3, 10, 44), basic(['#ffe14d', '#ff5a8a', '#5fe3c8'][i % 3])); g.add(new THREE.Mesh(ringGlow, basic(['#ffb02e', '#ff2f74', '#2fd0c0'][i % 3], { transparent: true, opacity: .28, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); add(g, at, l, 1); g.rotation.order = 'YXZ'; g.rotation.x = Math.atan(cy(at + .5) - cy(at - .5)); return { g, s: at, l, pop: 0, done: false }; });
{
  const n = Math.floor((FIN - 1630) / 9), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.22, .22, 2.6), basic('#ffffff'), n * 2), o = new THREE.Object3D(); o.rotation.order = 'YXZ';
  for (let i = 0; i < n; i++) for (const k of [0, 1]) { const at = 1630 + i * 9; place(o, at, k ? 12 : -12, -.6); o.rotation.x = Math.atan(cy(at + .5) - cy(at - .5)); o.updateMatrix(); im.setMatrixAt(i * 2 + k, o.matrix); }
  im.frustumCulled = false; scene.add(im);
}
/* planets */
const space = new THREE.Group(); scene.add(space);
const ball = (rad, mat, at, l, y) => { const m = new THREE.Mesh(new THREE.SphereGeometry(rad, 48, 32), mat); place(m, at, l, y); space.add(m); return m; };
ball(34, planetMat(['#c9391f', '#ff7d4a', '#ffd0a0'], { bands: 3, seed: 3, rim: '#ff9a6b' }), 1960, -120, 34); ball(6, planetMat(['#b9a68a', '#efe0bd', '#8d7a66'], { bands: 2, seed: 9 }), 1880, -52, 26);
ball(24, planetMat(['#1c9c93', '#7ff0dc', '#d9fff4'], { bands: 5, seed: 5, rim: '#8ff5ff' }), 2420, 120, 30);
const saturn = ball(38, planetMat(['#d98a35', '#ffd38a', '#fff0cf'], { bands: 9, seed: 2, rim: '#ffd9a0' }), 2140, -60, 2); saturn.rotation.z = .3;
{ const g = new THREE.RingGeometry(46, 78, 128, 1).rotateX(-Math.PI / 2), p = g.attributes.position, q = g.attributes.uv; for (let i = 0; i < p.count; i++) q.setXY(i, (Math.hypot(p.getX(i), p.getZ(i)) - 46) / 32, .5); saturn.add(new THREE.Mesh(g, basic('#fff', { map: ringTexture(), side: 2, fog: false, transparent: true, depthWrite: false }))); }
const earthMap = await new THREE.TextureLoader().loadAsync(new URL('./earth.webp', import.meta.url).href).catch(() => null); if (earthMap) earthMap.colorSpace = THREE.SRGBColorSpace;
const earth = ball(17, planetMat(['#1f6fc4', '#3f9a5a', '#ffffff'], { bands: 2, rim: '#7fc4ff', map: earthMap }), END + 200, 62, -14); earth.rotation.y += 3.4;
/* chequered finish */
{
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#ffffff' : '#0c0d2b'; x.fillRect(i * 16, j * 16, 16, 16); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
  const g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(27, 3.4, .4), basic('#ffffff', { map: t })); b.position.y = 11; g.add(b); for (const k of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.5, 22, .5), basic('#ffffff')); l.position.set(k * 13.3, 1.7, 0); g.add(l); } add(g, FIN);
}
/* stars, then the stars that spell HELLO */
const rnd = i => { const q = Math.sin(i * 91.17 + 7.3) * 47453.21; return q - Math.floor(q); };
const points = (pos, size, cols) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (cols) g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: !!cols, transparent: true, fog: false, depthWrite: false })); p.frustumCulled = false; scene.add(p); return p; };
const tint = (list, i) => { const c = new THREE.Color(list[i % list.length]); return [c.r, c.g, c.b]; };
const sky = (() => { const p = [], c = []; for (let i = 0; i < 1500; i++) { const a = rnd(i) * 6.2832, y = rnd(i + 5000) * 2 - 1, k = Math.sqrt(1 - y * y); p.push(1200 * k * Math.cos(a), 1200 * y, 1200 * k * Math.sin(a)); c.push(...tint(['#ffffff', '#ffffff', '#ffe9a8', '#ffb3c7', '#a9e8ff'], i)); } return points(p, 2, c); })();
const hello = (() => {
  const w = 200, h = 56, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.font = '800 expanded 58px Anek'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('HELLO', w / 2, h / 2 + 3, w); const d = x.getImageData(0, 0, w, h).data, to = [], from = [], col = [];
  for (let j = 0; j < h; j += 3) for (let i = 0; i < w; i += 3) if (d[(j * w + i) * 4 + 3] > 120) { const n = to.length; to.push((i - w / 2) * .8 + (rnd(n) - .5) * 1.1, (h / 2 - j) * .8 + (rnd(n + 1) - .5) * 1.1, 0); from.push((rnd(n + 2) - .5) * 560, (rnd(n + 3) - .35) * 300, (rnd(n + 4) - .5) * 200); col.push(...tint(['#ffffff', '#ffe14d', '#ff8fb8', '#5fe3c8'], n / 3)); }
  const p = points(to.slice(), 4.5, col); return { p, to, from, k: -1 };
})();
function aimHello() {                                      // centred on where the camera comes to rest, on any screen
  const tall = (hello.aspect = cam.aspect) < 1, from = new THREE.Vector3(cx(END - 11), 0, 11 - END), dir = new THREE.Vector3(cx(END + 14), 0, -END - 14).sub(from).normalize(), side = new THREE.Vector3(-dir.z, 0, dir.x);
  hello.p.position.copy(from).addScaledVector(dir, 185); hello.p.position.y = cy(END) + (tall ? 22 : 9); hello.p.rotation.y = Math.atan2(-dir.x, -dir.z); hello.p.scale.setScalar(Math.min(1, cam.aspect * 1.05));
  earth.position.copy(from).addScaledVector(dir, 235).addScaledVector(side, tall ? 38 : 66); earth.position.y = cy(END) - 14;
}
let launched = false, clock = 0, boost = 0, morph = 0, place6 = 0;
function lineUp(to) {                                      // put the race where the visitor lands
  launched = to > GRID; clock = boost = 0; place6 = 0; morph = launched ? 1 : 0;
  for (const p of rings) { p.done = p.s < to; p.pop = 0; }
  for (const p of rivals) { p.s = launched ? to + 9 + p.i * 7 : GRID + 5.4 * (p.i + 1); p.v = launched ? 40 : 0; p.lat = p.i % 2 ? -2.3 : 2.3; p.nudge = 0; }
}
lineUp(0);
/* ---------- input ---------- */
const keys = {}, ptr = { on: false, x: 0 }; let touched = false, wheelPush = 0, wheelAge = 9, parked = false;
const K = { ArrowUp: 'f', w: 'f', W: 'f', ' ': 'f', ArrowDown: 'b', s: 'b', S: 'b', ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r' };
addEventListener('keydown', e => { if (e.target.closest?.('a,button') && (e.key === ' ' || e.key === 'Enter')) return; const k = K[e.key]; if (k && !e.metaKey && !e.ctrlKey) { keys[k] = touched = true; e.preventDefault(); } });
addEventListener('keyup', e => { const k = K[e.key]; if (k) keys[k] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; ptr.on = false; });
canvas.addEventListener('pointerdown', e => { ptr.on = touched = true; ptr.x = e.clientX / innerWidth * 2 - 1; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { ptr.x = e.clientX / innerWidth * 2 - 1; });
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { ptr.on = false; });
addEventListener('wheel', e => { if (e.target.closest?.('#nav')) return; e.preventDefault(); touched = true; parked = false; wheelAge = 0; wheelPush = clamp((wheelPush || (e.deltaY > 0 ? Math.max(v, cruise()) : v)) + e.deltaY * (e.deltaMode ? 33 : 1) * .07, -8, 28) || .01; }, { passive: false });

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
$('next').onclick = () => { travel(STOPS[(shownStop + 1) % STOPS.length][1]); canvas.focus({ preventScroll: true }); };
$('nav').onclick = e => { const b = e.target.closest('button'); if (b) { travel(STOPS[b.dataset.i][1]); canvas.focus({ preventScroll: true }); } };
let camV = 0, camSteer = 0, pedal = 0, turnNow = 0, pitch = 0, roll = 0;
let s = 0, v = 0, lat = 0, steer = 0, bump = 0, bv = 0, inHole = false, shownCap = -1, shownStop = -1, shownTally = -1, camLat = 0, camS = 0;
const resetBlocks = () => { for (const b of blocks) if (b.hit) { b.hit = false; b.m.position.copy(b.home); b.m.quaternion.copy(b.rot); b.v.set(0, 0, 0); b.a.set(0, 0, 0); } };
let going = 0; const veil = document.createElement('canvas'); veil.id = 'veil'; canvas.after(veil);
function travel(to) {                                      // dissolve, then roll into the next world
  if (calm) return jump(to);
  touched = true; clearTimeout(going); // the last picture stays on top and fades while the next world is already moving
  renderer.render(scene, cam); veil.width = canvas.width; veil.height = canvas.height; veil.getContext('2d').drawImage(canvas, 0, 0); veil.style.transition = 'none'; veil.style.opacity = 1; veil.offsetWidth; veil.style.transition = ''; veil.style.opacity = 0;
  document.body.classList.add('shift'); going = setTimeout(() => document.body.classList.remove('shift'), 800);
  jump(Math.max(0, to - (to ? 14 : 0))); v = camV = to ? 13 : 0;
}
function jump(to) { touched = true; parked = false; s = to; v = 0; lat = camLat = 0; lineUp(to); wheelPush = pedal = steer = turnNow = pitch = 0; resetBlocks(); }

/* ---------- world colour follows the car ---------- */
const goal = Object.fromEntries(TINTS.map(k => [k, new THREE.Color()])), now = { ...Object.fromEntries(TINTS.map(k => [k, new THREE.Color()])), ...Object.fromEntries(NUMS.map(k => [k, 0])), sun: [0, .2], shape: [.1, 0, 3] }, BLEND = 24;
const WHITE = new THREE.Color('#fff'), mixIn = (o, k, to, q) => { o[k] += (to - o[k]) * q; };
let inkNow = '', lowNow = '', headNow = '', skyNow = '', capTimer = 0;
function setCaption(c) {
  const put = () => { const ti = typeof CAPS[c][1] === 'function' ? CAPS[c][1]() : CAPS[c][1]; $('ti').textContent = ti; $('ti').lang = /[\u0900-\u097f]/.test(ti) ? 'hi' : 'en-GB'; $('tx').textContent = CAPS[c][2]; $('li').innerHTML = CAPS[c][3]; $('cap').classList.remove('out'); };
  clearTimeout(capTimer); if (shownCap < 0 || calm) put(); else { $('cap').classList.add('out'); capTimer = setTimeout(put, 170); } shownCap = c;
}
function setWorld(k = 1) {
  let i = 0; while (i < WORLDS.length - 1 && s > WORLDS[i + 1].s - (WORLDS[i + 1].blend || BLEND)) i++;
  const a = WORLDS[Math.max(0, i - 1)], b = WORLDS[i], wb = b.blend || BLEND, t = i ? ramp(s, b.s - wb, b.s + wb) : 1;
  for (const p of TINTS) now[p].lerp(goal[p].lerpColors(a[p], b[p], t), k);
  for (const p of NUMS) if (p !== 'fog') mixIn(now, p, mix(a[p], b[p], t), k);
  for (const j of [0, 1, 2]) { if (j < 2) mixIn(now.sun, j, mix(a.sun[j], b.sun[j], t), k); mixIn(now.shape, j, mix(a.shape[j], b.shape[j], t), k); }
  let fog = mix(a.fog, b.fog, t); const clear = 330; if (i === 2) fog = mix(fog, clear, (ramp(s, 608, 630) + ramp(s, 636, 658) + ramp(s, 664, 686)) / 3); if (i === 3) fog = mix(clear, b.fog, t); mixIn(now, 'fog', fog, k);
  const U = dome.u; for (const p of ['sky', 'top', 'glow', 'far', 'near']) U[p].value.copy(now[p]); for (const p of ['disc', 'cloud', 'stars', 'space']) U[p].value = now[p]; U.shape.value.set(...now.shape); U.slide.value = s * .0016;
  { const [x, y] = now.sun, c = Math.sqrt(1 - y * y); U.sun.value.set(Math.sin(x) * c, y, -Math.cos(x) * c); roadU.sunX.value = Math.sin(x); }
  const mist = 1 - ramp(now.fog, 40, 280); if (mist > 0) { U.shape.value.x *= 1 - mist * .85; U.disc.value *= 1 - mist; } // in thick fog the distance goes too
  scene.fog.color.copy(now.sky); scene.fog.far = now.fog; scene.fog.near = now.fog * .16; groundMat.color.copy(now.ground); landU.ground2.value.copy(now.ground2); landU.skyC.value.copy(now.sky); landU.topC.value.copy(now.top); landU.water.value = now.water; landU.rows.value = now.rows;
  roadMat.color.copy(now.road); roadU.mark.value.copy(now.kerb); roadU.gloss.value.copy(now.sky); kerbMat.color.copy(now.kerb); motes.u.col.value.copy(now.mote); motes.u.amount.value = .8 * (1 - now.space);
  sun.color.copy(now.key); sun.intensity = mix(2.7, .9, now.night); amb.color.copy(now.sky).lerp(WHITE, .45); amb.groundColor.copy(now.ground).lerp(WHITE, .25); amb.intensity = mix(1.3, 1, now.night); beam.material.opacity = .75 * ramp(now.night, .15, .9) * (1 - morph); tail.material.opacity = .3 + .5 * now.night;
  const ink = (t > .5 ? b : a).ink, foot = '#' + now.road.getHexString(), head = '#' + (ink === '#ffffff' ? now.top : now.sky).getHexString(), sky = '#' + now.sky.getHexString();
  if (ink !== inkNow) document.body.style.setProperty('--ink', inkNow = ink);
  if (foot !== lowNow) document.body.style.setProperty('--low', lowNow = foot);
  if (head !== headNow) document.body.style.setProperty('--head', headNow = head);
  if (sky !== skyNow) document.body.style.setProperty('--sky', skyNow = sky);
  let c = 0; while (c < CAPS.length - 1 && s >= CAPS[c + 1][0]) c++;
  if (c !== shownCap) setCaption(c);
  let n = 0; while (n < STOPS.length - 1 && s >= STOPS[n + 1][1]) n++;
  if (n !== shownStop) { shownStop = n; $('next').textContent = n < STOPS.length - 1 ? 'Next: ' + STOPS[n + 1][0] : 'Back to the start'; [...$('nav').children].forEach((x, k) => { x.setAttribute('aria-current', k === n); if (k === n) $('nav').scrollTo({ left: x.offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' }); }); }
}

/* ---------- pace: it drives itself, and takes its time wherever there is work to read ---------- */
const READ = CAPS.filter(c => c[3] && c[0] < GRID).map(c => c[0]);
function slowAt() { let z = 0; for (const c of READ) z = Math.max(z, ramp(s, c - 14, c + 6) * (1 - ramp(s, c + 34, c + 56))); return z; }
function cruise() { return mix(14, 6.5, slowAt()); }

/* ---------- one step of the simulation ---------- */
const q = new THREE.Quaternion(), ax = new THREE.Vector3();
function step(dt, time) {
  const ghost = s > 1322 && s < 1440;                      // The Driver of God: the wheel is not yours
  let gas = (keys.f || ptr.on ? 1 : 0) - (keys.b ? 1 : 0), turn = (keys.r ? 1 : 0) - (keys.l ? 1 : 0); if (ptr.on) turn = clamp(ptr.x * 1.7, -1, 1);
  if (keys.b) parked = true; if (keys.f || ptr.on) parked = false; // braking parks it until you ask for more
  const auto = !calm && !parked && !gas && !wheelPush && !ghost && s < FIN; if (auto) gas = .7;
  pedal += (gas - pedal) * ease(auto ? 2 : gas ? 5 : 3.2, dt); turnNow += (turn - turnNow) * ease(9, dt); // feet and hands take a moment
  if (s < GRID - 40 && (launched || clock)) lineUp(s);
  if (!launched && s > GRID - .6) {                        // held on the grid until the lights go out
    const was = clock; clock += dt; const n = Math.floor(clock / .55), m = Math.floor(was / .55); if (n > m && n <= 5) note(0, .2);
    if (clock > 3.7) { launched = true; bv = 2; note(7, .3); note(4, .3); }
  }
  const fly = launched && s >= GRID - 1, sling = fly ? ramp(s, 2040, 2110) * (1 - ramp(s, 2200, 2300)) : 0; morph = launched ? Math.min(1, morph + dt) : ramp(clock, .3, 3);
  if (fly && !keys.b) pedal = Math.max(pedal, .55);        // rockets don't idle
  boost *= Math.exp(-dt * .75);
  const limit = !touched && s < 24 ? 7 : auto && !fly ? cruise() : fly ? mix(30, 57, ramp(s, GRID, 1680)) + boost + sling * 20 : mix(27, 17, slowAt()), v0 = v, push = fly ? 46 : 16;
  if (wheelPush && fly) { if (wheelPush > 0) pedal = Math.max(pedal, .95); wheelPush *= Math.exp(-dt * 1.5); if (Math.abs(wheelPush) < 3) wheelPush = 0; }
  if (wheelPush && !fly) { v += (wheelPush * (wheelPush > 0 ? mix(1, .62, slowAt()) : 1) - v) * ease(1.9, dt); wheelPush *= Math.exp(-dt * .55); wheelAge += dt; if (wheelAge > .9 && (wheelPush > 0 ? wheelPush < cruise() : wheelPush > -2)) wheelPush = 0; }
  else if (pedal > 0 && v > limit) v += (limit - v) * ease(1.4, dt);
  else v += ((pedal > 0 ? push * pedal * (1 - v / limit) : v > 0 ? 32 * pedal : 9 * pedal * (1 + v / 9)) - v * .8 * (1 - Math.min(1, Math.abs(pedal)))) * dt;
  if (!launched && s > GRID - 60) { const most = .5 + (GRID - s) * .6; if (v > most) v += (most - v) * ease(5, dt); } // roll up to the line
  if (ghost) { v += (17 - v) * dt * 2; turnNow = 0; const want = 2.7 * Math.sin((s - 1322) / 13); steer += ((want - lat) * .9 - steer) * dt * 6; }
  else steer += (turnNow - steer) * ease(8, dt);
  v = clamp(v, -8, fly ? 100 : 30); if (s > FIN) { const most = 3 + (END - s) * .24; if (v > most) v += (most - v) * ease(3, dt); } // coast in, with time to read the result
  const old = s; s = clamp(s + v * dt, -8, launched ? END : GRID); if (s === END || s === -8 || (s === GRID && !launched)) v = 0;
  const wide = mix(4.1, 10, ramp(s, 1630, 1710));
  const edge = 1 - Math.pow(Math.min(1, Math.abs(lat) / wide), 6) * (Math.sign(lat) === Math.sign(steer * v) ? 1 : 0); // ease against the kerb, no hard stop
  lat = clamp(lat + edge * steer * Math.min(1, Math.abs(v) / 8) * mix(6.4, 14, ramp(s, 1630, 1710)) * Math.sign(v || 1) * dt, -wide, wide);
  const dHole = Math.hypot(s - HOLE, lat - .4); if (dHole < 2.2 && !inHole && Math.abs(v) > 2) { inHole = true; bv = 4.6; v *= .7; note(0, .3); } if (dHole > 4) inHole = false;
  bv += (-bump * 130 - bv * 7) * dt; bump += bv * dt;

  if (s > 1400) race(dt, old, fly);
  const a = yaw(s), h = -a - steer * .2 * Math.min(1, Math.abs(v) / 6);
  car.position.set(cx(s) + lat * Math.cos(a), cy(s), -s + lat * Math.sin(a)); car.rotation.y = h; car.rotation.x = Math.atan(cy(s + .5) - cy(s - .5));
  pitch += (clamp((v - v0) / dt * .0035, -.07, .045) - pitch) * ease(7, dt); roll += (steer * .085 * Math.min(1, Math.abs(v) / 14) - roll) * ease(8, dt);
  body.position.y = Math.max(-.12, bump); body.rotation.z = roll; body.rotation.x = pitch + clamp(bv * .012, -.06, .06);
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

/* five rivals, close enough to catch and quick enough to lose to */
function race(dt, old, fly) {
  for (const p of rivals) {
    if (launched) {
      const gap = s - p.s, want = p.s > FIN ? 70 : mix(24, p.pace, ramp(p.s, GRID, 1700)) + clamp(gap * .16, -13, 9) + 16 * ramp(p.s, 2040, 2110) * (1 - ramp(p.s, 2200, 2300));
      p.v += (want - p.v) * ease(1.5, dt); p.s += p.v * dt;
      const roam = ramp(p.s, 1630, 1720), line = mix(p.i % 2 ? -2.3 : 2.3, Math.sin(p.s / (44 + p.i * 7) + p.i * 2) * 7, roam); p.nudge *= Math.exp(-dt * 2); p.lat = line + p.nudge;
      const side = lat - p.lat; if (fly && Math.abs(gap) < 5 && Math.abs(side) < 2.7) { const k = (2.7 - Math.abs(side)) * (Math.sign(side) || 1); lat += k * dt * 7; p.nudge -= k * dt * 9; }
    }
  }
  for (const p of rings) if (!p.done && old < p.s && s >= p.s) { p.done = true; if (Math.abs(lat - p.l) < 4.7) { p.pop = 1; boost = Math.min(26, boost + 13); note(Math.round((p.s - 1690) / 56), .22); } }
  if (old < FIN && s >= FIN) place6 = 1 + rivals.filter(p => p.s > s).length;
}
function raceScenery(time, dt) {
  const near = s > 1400; space.visible = s > 1640; sky.visible = s > 1600; hello.p.visible = s > 2300;
  ship.visible = morph > .5; body.visible = morph < .5; const shrink = 1 - ramp(morph, .12, .5), grow = ramp(morph, .5, .92), spin = calm ? 0 : (1 - grow) * 2.4;
  body.scale.setScalar(Math.max(.01, shrink)); wheels.forEach((w, i) => { const h = w.parent; h.visible = morph < .4; h.position.x = (i > 1 ? .92 : -.92) * (1 - ramp(morph, 0, .4)); });
  if (ship.visible) { ship.scale.setScalar(Math.max(.01, grow)); ship.position.y = calm ? 0 : Math.sin(time * 2.1) * .1 * ramp(s, 1640, 1700) + (launched ? 0 : .12); ship.rotation.set(0, spin, calm ? 0 : -steer * .55 * ramp(s, 1600, 1680)); ship.userData.burn(launched ? (.45 + Math.min(1.5, Math.abs(v) / 50) + boost * .03) * (calm ? 1 : 1 + Math.sin(time * 47) * .08) : 0); }
  const on = launched ? 0 : Math.min(5, Math.floor(clock / .55)); lamps.forEach((m, i) => m.color.set(i < on ? '#ff1f33' : '#6b2352'));
  for (const p of rivals) {
    const behind = ramp(p.s - s, -8, -4.5); p.g.scale.setScalar(Math.max(.01, behind)); p.g.visible = near && behind > .02 && p.s < END - 20 && s < FIN + 30; if (!p.g.visible) continue;
    const away = Math.max(0, p.s - FIN); place(p.g, p.s, p.lat + away * (p.i % 2 ? .5 : -.5), away * .3 + (calm ? 0 : Math.sin(time * 1.9 + p.i) * .12 * ramp(p.s, 1640, 1700)));
    p.g.rotation.x = Math.atan(cy(p.s + .5) - cy(p.s - .5)); p.g.rotation.z = calm ? 0 : -Math.cos(p.s / (44 + p.i * 7) + p.i * 2) * .3 * ramp(p.s, 1630, 1720); p.g.userData.burn(launched ? .5 + p.v / 50 : 0);
  }
  if (s > 1640) {
    for (const p of rings) { p.pop *= Math.exp(-dt * 3.2); p.g.scale.setScalar(1 + p.pop * .5); if (!calm) p.g.rotation.z += dt * .5; }
    if (!calm) { saturn.rotation.y += dt * .03; earth.rotation.y += dt * .05; }
  }
  if (sky.visible) { sky.position.copy(cam.position); sky.material.opacity = ramp(s, 1620, 1730); sky.rotation.y = calm ? 0 : 2.4 * ramp(s, 2020, 2300); }
  if (hello.p.visible) { const k = ramp(s, 2430, 2555); if (k !== hello.k) { hello.k = k; const a = hello.p.geometry.attributes.position; for (let i = 0; i < hello.to.length; i++) a.array[i] = mix(hello.from[i], hello.to[i], k); a.needsUpdate = true; } hello.p.material.opacity = ramp(s, 2300, 2400); }
  if (s > 2300 && cam.aspect !== hello.aspect) aimHello();
}

/* ---------- things driven by where you are ---------- */
function scenery(time, dt = 0) {
  raceScenery(time, dt);
  paperMesh.visible = s > 215 && s < 560;
  if (paperMesh.visible) {
    papers.forEach((p, i) => { const k = ramp(s, 386 + p.d * 40, 424 + p.d * 40), w = calm ? 0 : time, o = 1 - k; PO.position.lerpVectors(p.from, p.to, k); PO.position.y += Math.sin(w * 1.1 + p.r1) * .9 * o + Math.sin(k * Math.PI) * 5; PO.position.x += Math.sin(w * .6 + p.r2) * 1.1 * o; PO.rotation.set((p.r1 + w * .7) * o, p.ry * k + (p.r2 + w * .4) * o, p.r2 * o); PO.scale.setScalar(Math.max(.001, ramp(PO.position.distanceTo(cam.position), 7, 15))); PO.updateMatrix(); paperMesh.setMatrixAt(i, PO.matrix); });
    paperMesh.instanceMatrix.needsUpdate = true;
  }
  if (s > 900 && s < 1110) {
    let n = 0; for (const p of pins) { const f = ramp(s, 978 + p.i * 2.6, 985 + p.i * 2.6), m = ramp(s, 1026, 1040); if (f > .9) n++; p.g.position.lerpVectors(p.at, p.one, m); p.g.position.y = (1 - f) * 34 + Math.sin(m * Math.PI) * 4; p.g.visible = f > 0 && (p.i === 0 || m < .995); }
    if (n !== shownTally) { shownTally = n; tallyMat.map = tally[n]; tallyMat.needsUpdate = true; }
  }
  if (s > 1050 && s < 1330) { if (!calm) brain.rotation.y += .0035; for (const t of thoughts) { const a = calm ? t.i : time * .5 + t.i * 1.7; place(t.g, t.s, Math.sin(a) * 9, 3 + Math.cos(a * .7) * 1.3); t.g.visible = true; t.g.material.opacity = ramp(Math.abs(t.s - s), 4, 13); } }
  for (const [o, at] of [[orb, 1486]]) { o.visible = s > 1270 && s < at - 2; o.position.y = 5 - 34 * ramp(s, 1412, 1470); } // it sets before you reach it
}

let ratio = 0;
function resize() { const w = canvas.clientWidth, h = Math.max(1, canvas.clientHeight); renderer.setPixelRatio(ratio || Math.max(.6, Math.min(devicePixelRatio, w < 700 ? 1.5 : 1.75, Math.sqrt(2.2e6 / (w * h))))); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(canvas); resize();
const look = new THREE.Vector3(), LR = new THREE.Vector3(), LU = new THREE.Vector3(), LD = new THREE.Vector3(34, -30, 16).normalize(), TEXEL = 110 / SHADOW;
LR.crossVectors(LD, new THREE.Vector3(0, 1, 0)).normalize(); LU.crossVectors(LR, LD);
function view(dt) {
  camV += (Math.max(0, v) - camV) * ease(2.2, dt); camLat += (lat - camLat) * ease(4, dt); camSteer += (steer - camSteer) * ease(3, dt);
  camS = s;                                                // locked to the car along the road, so it can never judder
  const tall = cam.aspect < 1, slowV = Math.min(30, camV), fastV = camV - slowV, back = (tall ? 11.6 + 5.5 * (1 - ramp(s, 14, 60)) : 8.4) + slowV * .11 + fastV * .03, cs = camS - back, a = yaw(cs), l = camLat * .72;
  cam.position.set(cx(cs) + l * Math.cos(a), cy(cs) + (tall ? 5.2 : 3.7) + slowV * .012 + bump * .2, -cs + l * Math.sin(a));
  const ls = camS + 13 + slowV * .25; look.set(cx(ls) + camLat * .45, cy(ls) + (tall ? 1.9 : 2.2), -ls); cam.lookAt(look); if (!calm) cam.rotateZ(-camSteer * .022 * Math.min(1, camV / 12));
  const fov = (tall ? 64 : 48) + (calm ? 0 : slowV * .34 + fastV * .2); if (Math.abs(fov - cam.fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  dome.position.copy(cam.position); dome.u.T.value = calm ? 0 : time; motes.u.eye.value.copy(cam.position); motes.u.T.value = calm ? 0 : time; motes.u.px.value = canvas.height; sceneryAt(s);
  ground.position.set(car.position.x, 0, car.position.z); ground.visible = s < 1790;
  look.set(car.position.x, car.position.y, car.position.z - 18);        // move the shadow map in whole texels so shadow edges hold still
  const u = look.dot(LR), w = look.dot(LU); look.addScaledVector(LR, Math.round(u / TEXEL) * TEXEL - u).addScaledVector(LU, Math.round(w / TEXEL) * TEXEL - w);
  sun.target.position.copy(look); sun.position.copy(look).addScaledVector(LD, -100);
}
const odo = $('odo'), nameTag = $('name'); let sdt = 1 / 60, wait = 0, last = 0, time = 0, milesNow = -1, stretch = -1;
function advance(dt) {                                     // split each frame evenly: every frame moves exactly its own share
  const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) step(h, time += h);
  setWorld(ease(12, dt)); view(dt); scenery(time, dt);
}
/* watch real frames in short batches and trade sharpness for smoothness; stop if that doesn't help, because then it isn't the picture */
let batch = 0, frames = 0, before = 0, vain = 0;
function tune(raw, now) {
  if (now < wait || vain > 1) { batch = frames = 0; return; } batch += raw; if (++frames < 24) return; const ms = batch / frames * 1000; batch = frames = 0;
  if (before) { vain = ms > before * .9 ? vain + 1 : 0; before = 0; if (vain > 1) return; }
  const r = renderer.getPixelRatio(); if (ms < 19.5 || r <= .5) return; before = ms; ratio = Math.max(.5, r * Math.max(.7, Math.sqrt(14 / ms))); resize(); renderer.render(scene, cam); wait = now + 500;
}
function frame(now) {
  const raw = Math.min(.1, (now - last) / 1000 || 1 / 60); last = now; sdt += (raw - sdt) * (Math.abs(raw - sdt) > .012 ? .5 : .12); // timers wobble, screens don't
  advance(sdt);
  const racing = launched && s > GRID && s < FIN, miles = racing ? -1 - rivals.filter(p => p.s > s).length : 61380 + Math.round(Math.max(0, s) * 1.85);
  if (miles !== milesNow) { milesNow = miles; odo.textContent = racing ? `P${-miles} of 6` : miles.toLocaleString('en-GB') + ' miles'; document.body.classList.toggle('race', racing); }
  const wide = calm ? 100 : Math.round(90 + Math.min(innerWidth < 700 && !racing ? 10 : 35, camV * 1.35)); if (wide !== stretch) nameTag.style.fontStretch = (stretch = wide) + '%'; // the name widens with speed
  tune(raw, now);
  if (engGain) { engGain.gain.setTargetAtTime(loud ? .02 + Math.abs(v) * .0011 : 0, ac.currentTime, .06); eng.frequency.setTargetAtTime(42 + Math.min(60, Math.abs(v)) * 4.2, ac.currentTime, .08); }
  renderer.render(scene, cam);
}
/* draw every world once behind the curtain, so nothing stutters the first time you reach it */
morph = 1; for (const p of rivals) p.s = 1700;
for (const [, at] of STOPS) for (const d of [0, 70, 500]) { s = at + d; setWorld(); scenery(0); view(1); renderer.render(scene, cam); }
s = 0; lineUp(0); camLat = camV = 0; shownCap = -1; clearTimeout(capTimer); setWorld(); scenery(0); view(1);
window.engine.done(); canvas.focus({ preventScroll: true });
renderer.setAnimationLoop(n => { if (!last) { last = n; wait = n + 1200; canvas.classList.remove('away'); } frame(n); });
window.__drive = { info: () => ({ ...renderer.info.render }), draw: () => renderer.render(scene, cam), jump, advance, keys, hold(k) { Object.assign(keys, k); touched = true; }, run(sec, k = {}) { this.hold(k); for (let i = 0; i < sec * 60; i++) advance(1 / 60); setWorld(); }, stop() { renderer.setAnimationLoop(null); }, pose: () => [car.position.x, car.position.z, cam.position.x, cam.position.z, cam.rotation.y], get s() { return s; }, get v() { return v; }, get lat() { return lat; }, get place() { return place6; }, rings: () => rings.map(p => [p.s, p.l, p.pop > 0]), rivals: () => rivals.map(p => Math.round(p.s - s)), hits: () => blocks.filter(b => b.hit).length };
