import * as THREE from 'three';
import { FullScreenQuad } from '../lib/post/Pass.js';
import { UnrealBloomPass } from '../lib/post/UnrealBloomPass.js';
import { NOISE, bake, clamp, ramp, mix, ease, rnd } from './gl.js';
import { FILM, GRID, FIN, END, cx, cy, yaw, tilt, put, place } from './path.js';
import { build, soft, sun, sunC, clock, px, anchors } from './sets.js';
import { makeShip } from './ship.js';
import { makeDragon } from './dragon.js';

const $ = id => document.getElementById(id), canvas = $('c'), C = c => new THREE.Color(c), V = (...a) => new THREE.Vector3(...a);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); }
catch (e) { window.flight.fail('no-3d'); throw e; }
canvas.addEventListener('webglcontextlost', () => window.flight.fail('The graphics chip stopped responding'));
const chip = (() => { try { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { return ''; } })();
const low = location.hash === '#light' || /swiftshader|llvmpipe|basic render/i.test(chip) && !new URLSearchParams(location.search).has('full') || innerWidth < 700 || (navigator.deviceMemory && navigator.deviceMemory < 4) || new URLSearchParams(location.search).has('light');
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
await Promise.race([new Promise(r => setTimeout(r, 4000)), Promise.all(['600 condensed 40px Anek', '700 condensed 40px Anek', '500 40px Anek'].map(f => document.fonts.load(f)).concat(document.fonts.load('500 40px Anek', 'कायनात'))).catch(() => {})]); window.flight.at(.1);

/* ---------- light and colour for each place: [from s, sun direction, sun colour, gas colour, show sun, exposure, back light] ---------- */
const PLACES = [
  [-100, [.2, -.045, -1], '#ffe9cf', '#0c1a3a', 1, 1.05, .95],
  [FILM.hull, [.7, .36, -.38], '#ffc98f', '#2a1608', 0, 1.0, .35],
  [FILM.orbit, [.72, .45, .5], '#fff2df', '#06302e', 0, 1.0, .3],
  [FILM.fog, [-.55, .5, .35], '#f1e2ff', '#2a1a5e', 0, 1.0, .7],
  [FILM.words, [-.45, .55, .5], '#ffe6c9', '#2b0f33', 0, 1.0, .4],
  [FILM.moon, [-.52, .62, -.42], '#fff4e6', '#10131c', 0, 1.0, .35],
  [FILM.mind, [.3, .5, .6], '#ffd3dc', '#2a1030', 0, .95, .4],
  [FILM.hole, [.7, .3, .2], '#ffb27a', '#1c0b05', 0, .84, .35],
  [FILM.intro, [.55, .3, .28], '#ffe7c4', '#1d120a', 0, 1.0, .35],
  [4470, [.86, .22, -.42], '#fff1e0', '#0a1430', 0, 1.0, .5],
].map(([s, d, c, n, v, e, f]) => ({ s, d: V(...d).normalize(), c: C(c), n: C(n), v, e, f }));
const STOPS = [['Start', 0], ['Datum Atelier', 420], ['Vedic Tree OS', 915], ['Rulers Language', 1415], ['Hidden Leaf', 1845], ['CivicFlow', 2325], ['iTHINK', 2735], ['The Driver of God', 3145], ['Space race', 3600], ['Contact', 4500]];
const link = (h, t) => `<a href="${h}">${t}</a>`, G = 'https://aigroupchathq.github.io/';
/* [from s, title, text, links] */
const CAPS = [
  [-100, 'I design software. Fly through it.', 'Scroll, hold anywhere, or use the arrow keys.', ''],
  [425, 'Every car has a history. It wears off.', 'Each owner’s record is fainter than the last.', ''],
  [700, 'Datum Atelier', 'Services, mileage and drives on one line that moves on with the car. The app is in development.', link('https://datumatelier.uk/', 'See the site')],
  [915, 'Monday morning at a school group.', 'Fees, absences, enquiries, repairs. All of it at once.', ''],
  [1130, 'Vedic Tree OS', 'It settles the noise into the few things that need you today. A demo with sample data.', link(G + 'vtsystem/', 'Look around')],
  [1415, '“Make the car page pop.”', 'This is how an AI sees that request.', ''],
  [1545, 'Say what you mean.', 'Each clear instruction parts the cloud.', ''],
  [1730, 'Rulers Language', 'A free guide to directing AI, and checking what it gives back.', link(G + 'rulers-language/', 'Use it')],
  [1850, 'कायनात', 'Kainaat: the universe, the whole created world.', ''],
  [2036, 'It leaves a rhyme behind.', 'ज़ात, zaat: self, being, essence.', ''],
  [2162, 'Hidden Leaf Studio', 'जज़्बात, jazbaat: emotions, strongly felt. A lyric tool for Hindi, Urdu and English.', link(G + 'hidden-leaf-studio/', 'Write something')],
  [2325, 'Twelve people report the same hole.', 'Each report becomes another ticket.', ''],
  [2470, 'CivicFlow', 'Twelve reports, one place, one crew. An interface study with sample data.', link('civicflow.html', 'Open it')],
  [2735, 'Thoughts will drift past.', 'You don’t have to follow them.', ''],
  [2925, 'iTHINK', 'You are not the thought. A 3D brain beside short attention exercises.', link('ithink/', 'Try it')],
  [3145, 'Let go of the controls.', 'They aren’t yours on this stretch.', ''],
  [3375, 'The Driver of God', 'So who was driving? An essay in English and Hindi, on pride and self-will.', link(G + 'the-driver-of-god/', 'Read it')],
  [3592, 'Everything so far, I made.', 'This last part, I haven’t. Yet.', ''],
  [GRID - 22, 'Five red lights.', 'When they go out, go.', ''],
  [GRID + 60, 'Formula 1 rockets. And one dragon.', 'Fly through the gates to go faster.', ''],
  [4130, 'A daydream, for now.', 'So was everything before it, once.', ''],
  [FIN, () => `P${finish || 6}, in a race that doesn’t exist yet.`, 'One day.', ''],
  [4505, 'I trained in logistics. I still look for the bottleneck first.', 'I’m Vaishnav, in London. Tell me what’s broken.', link('mailto:deshmukhvaishnav@gmail.com', 'deshmukhvaishnav@gmail.com') + link('https://github.com/aigroupchathq', 'GitHub') + link('page.html#progress', 'More projects')],
];

/* ---------- stage ---------- */
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .6, 9000);
const skyTex = bake(renderer, low ? 2048 : 4096, low ? 1024 : 2048, `void main(){vec3 p=dirOf(vUv);vec3 gn=normalize(vec3(.35,.8,.42));float b=dot(p,gn);float w=fbm(p*2.2),f=fbm(p*6.+w*2.),dust=ridge(p*3.4+w*1.4);float band=exp(-pow(b*3.3+(w-.5)*.9,2.));float core=exp(-pow(b*8.+(w-.5)*1.2,2.))*smoothstep(-.4,1.,dot(p,normalize(vec3(.5,.1,-.9))));float lane=smoothstep(.52,.78,dust)*band;
  vec3 c=mix(vec3(.30,.36,.52),vec3(.9,.72,.55),core)*(band*.34*(.35+f)+core*.42*f);c*=1.-lane*.9;c*=vec3(.62,.72,1.);c+=vec3(.012,.014,.02);float s=pow(noise(p*560.),18.)*(band*2.6+.25);c+=s*vec3(1.,.95,.9);float neb=smoothstep(.46,.86,fbm(p*1.7+3.)*.75+fbm(p*5.+8.)*.4)*(.35+.65*f);gl_FragColor=vec4(sqrt(c*.26),neb);}`);
const skyU = { map: { value: skyTex }, gas: { value: C('#000') } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(6000, 64, 40), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D map;uniform vec3 gas;varying vec2 vUv;void main(){vec4 t=texture2D(map,vUv);gl_FragColor=vec4(t.rgb*t.rgb*.62+gas*t.a*t.a*1.1+gas*.06,1.);}' })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
{
  const n = low ? 3600 : 9000, p = [], c = [], z = []; for (let i = 0; i < n; i++) { const a = rnd(i) * 6.2832, y = rnd(i + .5) * 2 - 1, k = Math.sqrt(1 - y * y), m = rnd(i + .25) ** 14, t = rnd(i + .75); p.push(5600 * k * Math.cos(a), 5600 * y, 5600 * k * Math.sin(a)); const q = t < .2 ? [1, .74, .52] : t < .6 ? [1, .96, .9] : [.7, .83, 1], l = .16 + rnd(i + .35) ** 3 * .75 + m * 5; c.push(q[0] * l, q[1] * l, q[2] * l); z.push(1.15 + m * 2.6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('col', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('z', new THREE.Float32BufferAttribute(z, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px }, vertexShader: 'attribute vec3 col;attribute float z;uniform float px;varying vec3 vC;void main(){vC=col;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=z*px*1.25;}', fragmentShader: 'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC*smoothstep(.5,.05,d),1.);}' })); m.renderOrder = -9; m.frustumCulled = false; sky.add(m);
}
const flare = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: { value: 1 }, col: { value: C('#fff') } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float a;uniform vec3 col;varying vec2 vUv;void main(){float r=length(vUv);float c=smoothstep(.03,.022,r)*11.;float h=.016/(r*r*30.+.05)*smoothstep(1.,.2,r)+.16*exp(-abs(vUv.y)*150.)*exp(-abs(vUv.x)*4.5);gl_FragColor=vec4(col*(c+h)*a,1.);}' })); flare.scale.setScalar(4200); flare.frustumCulled = false; scene.add(flare);

const key = new THREE.DirectionalLight('#fff', 3.6), back = new THREE.DirectionalLight('#bcd0ff', .5), amb = new THREE.HemisphereLight('#8fa6d0', '#3a2c22', .22);
key.castShadow = false; key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = .03; key.shadow.bias = -.0004; Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 60 }); scene.add(key, key.target, back, back.target, amb);
{ /* soft boxes for the paint to reflect, like a car in a studio */
  const e = new THREE.Scene(); e.background = C('#05070c'); const panel = (c, k, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  panel('#dfe9ff', 5, 9, 1.6, 0, 8, 1); panel('#ffd9b0', 3.4, 2, 8, 9, 2, 3); panel('#9fc0ff', 2.6, 2, 8, -9, 2, 2); panel('#ffffff', 1.6, 10, .8, 0, 3, 11); panel('#53627e', .7, 20, 6, 0, -9, 0);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(e, .02).texture; scene.environmentIntensity = .62; pm.dispose();
}

const { sets, gates, lights } = await build({ renderer, scene, low, calm }); window.flight.at(.4);
anchors.hole.material.uniforms.sky.value = skyTex;
const ship = new THREE.Group(), dragon = makeDragon({ sun, sunC, low }); ship.rotation.order = 'YXZ'; dragon.rotation.order = 'YXZ'; ship.add(dragon); scene.add(ship);
const rivals = [['#1c1d21', '#c9a227', '#c9a227', '#e8e2d2'], ['#1d3f38', '#cfd6cf', '#d8dcd4', '#e9ece6'], ['#c2501a', '#f0ebe2', '#1b1c1f', '#1b1c1f'], ['#23376b', '#d7dbe6', '#c33', '#f0f2f6'], ['#8d9298', '#16181c', '#35b6c9', '#111']].map(([base, spine, accent, ink], i) => { const g = makeShip({ base, spine, accent, ink }); g.rotation.order = 'YXZ'; g.visible = false; scene.add(g); return { g, i, s: 0, v: 0, lat: 0, nudge: 0, pace: 77 + i * 3.5 }; });

/* fine dust: the only thing out here that shows how fast you're going */
const dustU = { cam: { value: V() }, vel: { value: V() }, a: { value: 1 }, col: sunC }, dust = (() => {
  const n = low ? 260 : 620, p = [], e = []; for (let i = 0; i < n; i++) for (const k of [0, 1]) { p.push(rnd(i) * 130, rnd(i + .3) * 80, rnd(i + .6) * 190); e.push(k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(e, 1));
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: dustU, vertexShader: 'attribute float e;uniform vec3 cam,vel;varying float vA;void main(){vec3 b=vec3(130.,80.,190.);vec3 p=mod(position-cam,b)-b*.5;p.z-=70.;float d=length(p);vA=smoothstep(170.,50.,d)*smoothstep(5.,22.,length(p.xy))*(1.-e*.85);p+=cam+vel*e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform vec3 col;uniform float a;varying float vA;void main(){gl_FragColor=vec4(col*vA*a,1.);}' })); m.frustumCulled = false; scene.add(m); return m;
})();

/* ---------- lens ---------- */
/* How much picture this machine can carry. Measured before take-off, and lowered if it still struggles. */
const TIERS = { full: { dots: 2.3e6, samples: 4, taps: 8, shadow: true }, mid: { dots: 1.4e6, samples: 2, taps: 6, shadow: true }, lite: { dots: 7e5, samples: 0, taps: 4, shadow: false } };
let tier = low ? TIERS.lite : TIERS.mid, dots = tier.dots, ready = false, small = 0;
const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: tier.samples }), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .34, .62, 1.0); bloom.keep = true;
const lens = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, defines: { TAPS: tier.taps }, uniforms: { tDiffuse: { value: target.texture }, glow: { value: bloom.renderTargetsHorizontal[0].texture }, t: { value: 0 }, blur: { value: 0 }, mid: { value: new THREE.Vector2(.5, .5) }, flash: { value: 0 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D tDiffuse,glow;uniform float t,blur,flash;uniform vec2 mid;varying vec2 vUv;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 d=vUv-.5;float r=dot(d,d);vec2 q=vUv-mid;float pull=blur*smoothstep(.06,.62,length(q));vec2 ca=d*r*(.004+blur*.03);vec3 c=vec3(texture2D(tDiffuse,vUv-ca).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv+ca).b);
if(pull>.004){float j=h(gl_FragCoord.xy+t);c=min(c,vec3(8.));for(int i=0;i<TAPS;i++)c+=min(texture2D(tDiffuse,vUv-q*pull*(float(i)+j)/float(TAPS)).rgb,vec3(8.));c/=float(TAPS)+1.;}
gl_FragColor=vec4(c+texture2D(glow,vUv).rgb,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
c=gl_FragColor.rgb+flash*vec3(1.,.8,.62)*(1.-r);c*=1.-r*.62;c+=(h(gl_FragCoord.xy+fract(t)*917.)-.5)*.022;gl_FragColor=vec4(c,1.);}` }), lensQuad = new FullScreenQuad(lens);
const LU = lens.uniforms;
function setTier(q) { tier = q; dots = q.dots; if (target.samples !== q.samples) { target.dispose(); target.samples = q.samples; } if (lens.defines.TAPS !== q.taps) { lens.defines.TAPS = q.taps; lens.needsUpdate = true; } /* nothing casts a shadow on itself any more */ }
function resize() { const w = canvas.clientWidth, h = Math.max(1, canvas.clientHeight), r = small || Math.max(.4, Math.min(devicePixelRatio, 1.6, Math.sqrt(dots / (w * h)))), W = Math.floor(w * r), H = Math.floor(h * r); renderer.setPixelRatio(r); renderer.setSize(w, h, false); target.setSize(W, H); bloom.setSize(W / 2, H / 2); for (const l of soft) l.rt.setSize(Math.ceil(W * l.scale), Math.ceil(H * l.scale)); cam.aspect = w / h; if (w > h) cam.setViewOffset(w, h, -w * Math.min(.15, .11 * w / h - .04), 0, w, h); else cam.setViewOffset(w, h, 0, h * .13, w, h); /* leave room for the words */ px.value = r * h / 900 * (w < h ? .8 : 1); if (ready) draw(); } // resizing wipes the picture, so repaint at once
new ResizeObserver(resize).observe(canvas); resize();

/* ---------- small labels pinned to things in space ---------- */
const labels = [], tag = (text, at, on, cls = '') => { const e = document.createElement('span'); e.textContent = text; e.className = cls; e.style.opacity = 0; $('lab').append(e); labels.push({ e, at: typeof at === 'function' ? at : () => at, on, o: 0 }); };
['Attendance', 'Admissions', 'Operations', 'Finance'].forEach((t, i) => tag(t, anchors.orbit[i], s => ramp(s, 1120 + i * 12, 1150 + i * 12) * (1 - ramp(s, 1235, 1275)), 'pin'));
[['Know the terrain', 1600, -13, 9], ['Name the choice', 1670, 12, 10], ['Set the stop point', 1740, -9, 9]].forEach(([t, at, l, y], i) => tag(t, put(V(), at, l, y), s => ramp(s, at - 95, at - 70) * (1 - ramp(s, at - 26, at - 14)), 'big'));
tag('12 reports', () => anchors.crater, s => ramp(s, 2398, 2410) * (1 - ramp(s, 2446, 2454)), 'pin'); tag('1 place', () => anchors.crater, s => ramp(s, 2466, 2478) * (1 - ramp(s, 2580, 2610)), 'pin');
['Did I lock the door?', 'They saw that.', 'I’m behind.', 'What if it fails?', 'I should reply.', 'Not good enough.', 'Remember this.'].forEach((t, i) => { const s0 = 2815 + i * 23, p = V(); tag(t, () => put(p, s0, Math.sin(i * 2.3 + (calm ? 0 : clock.value * .16)) * 25, 6 + ((i * 4) % 7 - 2) * 4.6), s => ramp(s, s0 - 110, s0 - 70) * (1 - ramp(s, s0 - 30, s0 - 16)) * .8, 'thought'); });
const lp = V();
function pin(dt) { const w = canvas.clientWidth, h = canvas.clientHeight; for (const l of labels) { const o = l.on(s); if (o < .01) { if (l.o) { l.e.style.opacity = l.o = 0; l.e.style.visibility = 'hidden'; } continue; } lp.copy(l.at()).project(cam); const x = (lp.x + 1) / 2 * w, y = (1 - lp.y) / 2 * h, ok = lp.z < 1 && x > 8 && x < w - 70 && y > 56 && y < h - 80 ? o : 0; l.e.style.visibility = ok ? 'visible' : 'hidden'; l.e.style.opacity = l.o = ok; l.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } }

/* ---------- input ---------- */
const keys = {}, ptr = { on: false, x: 0 }; let touched = false, wheelPush = 0, wheelAge = 9, idle = 0, parked = false;
const K = { ArrowUp: 'f', w: 'f', W: 'f', ' ': 'f', ArrowDown: 'b', s: 'b', S: 'b', ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r' };
addEventListener('keydown', e => { if (e.target.closest?.('a,button') && (e.key === ' ' || e.key === 'Enter')) return; const k = K[e.key]; if (k && !e.metaKey && !e.ctrlKey) { keys[k] = touched = true; e.preventDefault(); } });
addEventListener('keyup', e => { const k = K[e.key]; if (k) keys[k] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; ptr.on = false; });
canvas.addEventListener('pointerdown', e => { ptr.on = touched = true; ptr.x = e.clientX / innerWidth * 2 - 1; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', e => { ptr.x = e.clientX / innerWidth * 2 - 1; }); for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { ptr.on = false; });
addEventListener('wheel', e => { if (e.target.closest?.('#nav')) return; e.preventDefault(); touched = true; parked = false; idle = 0; wheelAge = 0; wheelPush = clamp((wheelPush || (e.deltaY > 0 ? Math.max(v, mix(36, 14, slowAt(s))) : v)) + e.deltaY * (e.deltaMode ? 33 : 1) * .17, -28, 60) || .01; }, { passive: false });

/* ---------- sound, off until asked: engine rumble and a slow chord ---------- */
let ac = null, rumble, rumF, pad, loud = false;
$('snd').onclick = () => {
  loud = !loud; $('snd').textContent = loud ? 'Sound on' : 'Sound off'; $('snd').setAttribute('aria-pressed', loud);
  if (loud && !ac) { ac = new AudioContext(); const b = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2; } const n = ac.createBufferSource(); n.buffer = b; n.loop = true; rumF = ac.createBiquadFilter(); rumF.type = 'lowpass'; rumble = ac.createGain(); rumble.gain.value = 0; n.connect(rumF).connect(rumble).connect(ac.destination); n.start(); pad = ac.createGain(); pad.gain.value = 0; pad.connect(ac.destination); [55, 82.4, 110.3, 164.6, 247.2].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), m = ac.createOscillator(), mg = ac.createGain(); o.frequency.value = f; g.gain.value = .22 / (i + 1); m.frequency.value = .05 + i * .023; mg.gain.value = .1 / (i + 1); m.connect(mg).connect(g.gain); o.connect(g).connect(pad); o.start(); m.start(); }); }
};
function note(f, v = .1, len = 1.6) { if (!loud || !ac) return; const t = ac.currentTime; for (const [k, a] of [[1, 1], [2.01, .3], [3.02, .12]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len / k); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); } }

/* ---------- jumping ---------- */
$('nav').innerHTML = STOPS.map(([n], i) => `<button type="button" data-i="${i}">${n}</button>`).join('');
$('next').onclick = () => { travel(STOPS[(shownStop + 1) % STOPS.length][1]); canvas.focus({ preventScroll: true }); };
$('nav').onclick = e => { const b = e.target.closest('button'); if (b) { travel(STOPS[b.dataset.i][1]); canvas.focus({ preventScroll: true }); } };
let roared = false, warping = 0, warp = 0, flash = 0, opening = calm ? 1 : 0;
let s = 0, v = 0, lat = 0, steer = 0, pedal = 0, turnNow = 0, pitch = 0, going = 0, launched = false, hold = 0, boost = 0, finish = 0, camLat = 0, camV = 0, camSteer = 0, shake = 0, shownCap = -1, shownStop = -1, capTimer = 0;
/* a jump dissolves: the last picture stays on top and fades while the new place is already moving */
const veil = document.createElement('canvas'); veil.id = 'veil'; canvas.after(veil);
function dissolve() { draw(); veil.width = canvas.width; veil.height = canvas.height; veil.getContext('2d').drawImage(canvas, 0, 0); veil.style.transition = 'none'; veil.style.opacity = 1; veil.offsetWidth; veil.style.transition = ''; veil.style.opacity = 0; }
function travel(to) { if (calm) return jump(to); dragon.userData.breathe(1.1); clearTimeout(going); touched = true; warping = 1; going = setTimeout(() => { dissolve(); jump(to + (to ? 8 : 0)); v = camV = to ? 30 : 0; warping = 0; warp = .7; choose(1); }, 560); }
function jump(to) { touched = true; parked = false; idle = 0; s = to; v = camV = 0; lat = camLat = wheelPush = pedal = steer = turnNow = pitch = 0; lineUp(to); }
function lineUp(to) { launched = to > GRID; hold = boost = finish = 0; for (const g of gates) { g.done = g.s < to; g.pop = 0; } for (const p of rivals) { p.s = launched ? to + 12 + p.i * 9 : GRID + 8 * (p.i + 1); p.v = launched ? 60 : 0; p.lat = p.i % 2 ? -3.6 : 3.6; p.nudge = 0; } }
lineUp(0);

/* ---------- one step ---------- */
/* It takes its time wherever there is work to read */
const READ = CAPS.filter(c => c[3]).map(c => c[0]), slowAt = s => { let z = 0; for (const c of READ) z = Math.max(z, ramp(s, c - 70, c + 15) * (1 - ramp(s, c + 110, c + 200))); return z; };
function step(dt) {
  const ghost = s > 3155 && s < 3480; let gas = (keys.f || ptr.on ? 1 : 0) - (keys.b ? 1 : 0), turn = (keys.r ? 1 : 0) - (keys.l ? 1 : 0); if (ptr.on) turn = clamp(ptr.x * 1.8, -1, 1);
  /* left alone, the ship flies itself; braking parks it until you ask for more */
  if (keys.b) parked = true; if (keys.f || ptr.on) parked = false; idle = keys.f || keys.b || ptr.on || wheelPush ? 0 : idle + dt; const calmly = slowAt(s);
  const auto = !calm && !parked && !gas && !ghost && s < FIN && (!touched || idle > 0); if (auto) gas = .7;
  pedal += (gas - pedal) * ease(auto ? 2 : gas ? 5 : 2.8, dt); turnNow += (turn - turnNow) * ease(9, dt);
  if (s < GRID - 60 && (launched || hold)) lineUp(s);
  if (!launched && s > GRID - .8) { const a = Math.floor(hold / .7); hold += dt; const b = Math.floor(hold / .7); if (b > a && b <= 5) note(330, .14, .5); if (hold > 4.3) { launched = true; v = 14; shake = 1.6; flash = .55; dragon.userData.breathe(1.5); note(660, .2, 1.4); } }
  const fly = launched && s >= GRID - 1; if (fly && !keys.b) pedal = Math.max(pedal, .5); boost *= Math.exp(-dt * .7); shake *= Math.exp(-dt * 1.1);
  const limit = !touched && s < 130 ? 14 : auto && !fly ? mix(36, 14, calmly) : fly ? mix(40, 84, ramp(s, GRID, GRID + 170)) + boost : mix(48, 30, calmly), v0 = v;
  if (wheelPush && fly) { if (wheelPush > 0) pedal = Math.max(pedal, .95); wheelPush *= Math.exp(-dt * 1.5); if (Math.abs(wheelPush) < 4) wheelPush = 0; }
  if (wheelPush && !fly) { const cruise = mix(36, 14, calmly); v += (wheelPush * (wheelPush > 0 ? mix(1, .62, calmly) : 1) - v) * ease(1.7, dt); wheelPush *= Math.exp(-dt * .55); wheelAge += dt; if (wheelAge > .9 && (wheelPush > 0 ? wheelPush < cruise : wheelPush > -5)) wheelPush = 0; }
  else if (pedal > 0 && v > limit) v += (limit - v) * ease(1.3, dt);
  else v += ((pedal > 0 ? (fly ? 60 : 34) * pedal * (1 - v / limit) : v > 0 ? 50 * pedal : 14 * pedal * (1 + v / 16)) - v * .42 * (1 - Math.min(1, Math.abs(pedal)))) * dt;
  if (!launched && s > GRID - 160) { const most = .6 + (GRID - s) * .55; if (v > most) v += (most - v) * ease(5, dt); } /* roll up to the line */
  if (ghost) { v += (40 - v) * dt * 1.4; turnNow = 0; const want = 7 * Math.sin((s - 3155) / 30) + 4 * ramp(s, 3300, 3460) * -1; steer += ((want - lat) * .35 - steer) * dt * 4; } else steer += (turnNow - steer) * ease(6, dt);
  if (s > FIN) { const most = 2.5 + (END - s) * .26; if (v > most) v += (most - v) * ease(2.6, dt); }
  v = clamp(v, -14, fly ? 130 : 72); const old = s; s = clamp(s + v * dt, -20, launched ? END : GRID); if (s === END || s === -20 || (s === GRID && !launched)) v = 0;
  const near = ramp(s, GRID - 170, GRID - 60) * (1 - ramp(s, GRID, GRID + 90)), wide = mix(15, 4.5, near), edge = 1 - Math.min(1, Math.abs(lat) / wide) ** 6 * (Math.sign(lat) === Math.sign(steer * v) ? 1 : 0);
  if (Math.abs(lat) > wide) lat += (Math.sign(lat) * wide - lat) * ease(4, dt); else lat = clamp(lat + edge * steer * Math.min(1, Math.abs(v) / 14) * 17 * Math.sign(v || 1) * dt, -wide, wide);
  if (s > 3500) race(dt, old, fly);
  pitch += (clamp((v - v0) / dt * .0016, -.05, .05) - pitch) * ease(3.5, dt);
}
const paceLine = p => mix(p.i % 2 ? -3.6 : 3.6, Math.sin(p.s / (62 + p.i * 9) + p.i * 2) * 9.5, ramp(p.s, GRID + 90, GRID + 220));
function race(dt, old, fly) {
  if (launched) for (const p of rivals) { const gap = s - p.s, want = p.s > FIN ? 100 : mix(34, p.pace, ramp(p.s, GRID, GRID + 190)) + clamp(gap * .2, -17, 13); p.v += (want - p.v) * ease(1.4, dt); p.s += p.v * dt; p.nudge *= Math.exp(-dt * 1.6); p.lat = paceLine(p) + p.nudge; const side = lat - p.lat; if (fly && Math.abs(gap) < 9 && Math.abs(side) < 4.4) { const k = (4.4 - Math.abs(side)) * (Math.sign(side) || 1); lat += k * dt * 5; p.nudge -= k * dt * 7; } }
  for (const g of gates) if (!g.done && old < g.s && s >= g.s) { g.done = true; if (Math.abs(lat - g.l) < 6.2) { g.pop = 1; flash = Math.max(flash, .1); dragon.userData.breathe(.75); boost = Math.min(34, boost + 15); note([440, 554.4, 659.3, 740, 880][gates.indexOf(g) % 5], .12); } }
  if (old < FIN && s >= FIN) finish = 1 + rivals.filter(p => p.s > s).length;
}

/* ---------- picture ---------- */
const tallNow = () => cam.aspect < 1, look = V(), sunV = V(), flat = V(), prev = V(); let inkTimer = 0;
function dress(k) {
  let i = 0; while (i < PLACES.length - 1 && s > PLACES[i + 1].s - 55) i++; const a = PLACES[Math.max(0, i - 1)], b = PLACES[i], t = i ? ramp(s, b.s - 55, b.s + 55) : 1;
  sunV.lerpVectors(a.d, b.d, t).normalize(); sun.value.lerp(sunV, k).normalize(); sunC.value.lerpColors(a.c, b.c, t); skyU.gas.value.lerpColors(a.n, b.n, t); renderer.toneMappingExposure = mix(a.e, b.e, t); back.intensity = mix(a.f, b.f, t) * 1.5; key.color.copy(sunC.value); key.intensity = mix(1.1, 3.6, ramp(s, 260, 430)); flare.material.uniforms.a.value = mix(a.v, b.v, t); flare.material.uniforms.col.value.copy(sunC.value); flare.visible = flare.material.uniforms.a.value > .01;
  let c = 0; while (c < CAPS.length - 1 && s >= CAPS[c + 1][0]) c++; if (c !== shownCap) caption(c);
  let n = 0; while (n < STOPS.length - 1 && s >= STOPS[n + 1][1]) n++; if (n !== shownStop) { shownStop = n; $('next').textContent = n < STOPS.length - 1 ? 'Next: ' + STOPS[n + 1][0] : 'Back to the start'; [...$('nav').children].forEach((x, j) => { x.setAttribute('aria-current', j === n); if (j === n) $('nav').scrollTo({ left: x.offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' }); }); }
}
function caption(c) { const show = () => { const t = typeof CAPS[c][1] === 'function' ? CAPS[c][1]() : CAPS[c][1]; $('ti').replaceChildren(...t.split(' ').flatMap((w, i) => { const e = document.createElement('span'); e.textContent = w; e.style.animationDelay = i * 55 + 'ms'; return [e, ' ']; })); $('ti').lang = /^[\u0900-\u097f]/.test(t) ? 'hi' : 'en-GB'; $('tx').textContent = CAPS[c][2]; $('li').innerHTML = CAPS[c][3]; $('cap').classList.remove('out'); }; clearTimeout(capTimer); if (shownCap < 0 || calm) show(); else { $('cap').classList.add('out'); capTimer = setTimeout(show, 320); } shownCap = c; }
/* one camera move per place: [s, swing round the ship, height, distance, roll, lens] */
const SHOTS = [[0, .2, .6, 1, 0, 0], [180, -.1, 0, 1, 0, 0], [400, .3, -1.6, .86, .05, 4], [640, .24, -2.2, .78, .07, 6], [830, .05, 0, 1, 0, 0], [960, -.1, 2.6, 1.3, -.04, 4], [1200, -.24, 3.6, 1.42, -.08, 5], [1400, 0, 0, 1, 0, 0], [1540, .16, -.8, .78, .06, 3], [1760, .1, 1.2, 1.12, 0, 0], [1900, 0, -2, 1.12, 0, 4], [2230, 0, -2, 1.12, 0, 4], [2350, -.08, 2, 1.12, .04, 0], [2480, -.05, 2.8, 1.25, .07, 2], [2700, .1, 0, 1, 0, 0], [2830, .14, -1, 1.35, -.03, 5], [2960, -.1, .4, .95, .04, 8], [3150, 0, 0, 1, 0, 0], [3260, .12, 1.6, 1.3, .1, 3], [3420, .24, 3, 1.42, .2, 8], [3580, 0, 0, 1, 0, 0], [3680, .22, -2.3, .74, 0, 4], [3712, 0, -1.9, .8, 0, 2], [3820, 0, -.8, .92, 0, 0], [4100, -.05, -1.2, .86, 0, 4], [4420, 0, 0, 1, 0, 0], [4540, .22, 1.6, 1.2, -.04, -2], [4620, .34, 2.6, 1.42, 0, -5]];
const shot = [0, 0, 1, 0, 0], aimShot = [0, 0, 1, 0, 0];
function choose(k) { let i = 0; while (i < SHOTS.length - 2 && s > SHOTS[i + 1][0]) i++; const a = SHOTS[i], b = SHOTS[i + 1], f = ramp(s, a[0], b[0]); for (let j = 0; j < 5; j++) { aimShot[j] = mix(a[j + 1], b[j + 1], f); shot[j] += (aimShot[j] - shot[j]) * k; } }
/* light trails from the rear thrusters */
const TN = 46, trailPast = [], trails = [-1, 1].map(x => { const g = new THREE.BufferGeometry(), a = [], ix = []; for (let i = 0; i < TN; i++) { a.push(i / (TN - 1), 0, i / (TN - 1), 1); if (i < TN - 1) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TN * 6), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(a, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { p: { value: 0 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float p;varying vec2 vUv;void main(){float e=1.-abs(vUv.y*2.-1.);gl_FragColor=vec4(mix(vec3(.6,.85,1.5),vec3(.45,.2,.8),vUv.x)*e*e*pow(1.-vUv.x,1.6)*p,1.);}' })); m.frustumCulled = false; scene.add(m); return { x, m }; });
const tp = V(), tq = V();
function trail(p) { /* laid back along the route, bending with every turn that was taken */
  if (trailPast.length && Math.abs(s - trailPast[0][0]) > 30) trailPast.length = 0; if (!trailPast.length || s - trailPast[0][0] > .4) trailPast.unshift([s, lat, dragon.rotation.z, dragon.userData.tip.x, dragon.userData.tip.y]); if (trailPast.length > 90) trailPast.pop();
  for (const { x, m } of trails) { const a = m.geometry.attributes.position; let j = 0; for (let i = 0; i < TN; i++) { const at = s - dragon.userData.tip.z - i * .62; while (j < trailPast.length - 1 && trailPast[j][0] > at) j++; const B = trailPast[j] || [s, lat, 0, 4, 0], A = trailPast[Math.max(0, j - 1)] || B, mx = A[0] > B[0] ? clamp((at - B[0]) / (A[0] - B[0]), 0, 1) : 0, q = B.map((b, k) => mix(b, A[k], mx)), w = .025 + i * .003, X = x * q[3], Y = q[4], c = Math.cos(q[2]), z = Math.sin(q[2]); put(tp, at, q[1] + X * c - Y * z, Y * c + X * z); a.setXYZ(i * 2, tp.x, tp.y - w, tp.z); a.setXYZ(i * 2 + 1, tp.x, tp.y + w, tp.z); } a.needsUpdate = true; m.material.uniforms.p.value = p; m.visible = p > .01; }
}
function view(dt, t) {
  camV += (Math.max(0, v) - camV) * ease(1.7, dt); camLat += (lat - camLat) * ease(tallNow() ? 5 : 3.6, dt); camSteer += (steer - camSteer) * ease(2, dt);
  const tall = cam.aspect < 1, sl = Math.min(62, camV), fa = camV - sl, a = yaw(s), bob = calm ? 0 : Math.sin(t * .9) * .1;
  put(ship.position, s, lat, bob); ship.rotation.y = -a - steer * .2 * Math.min(1, Math.abs(v) / 14); ship.rotation.x = tilt(s) + pitch; dragon.rotation.z = calm ? 0 : -steer * .62 * Math.min(1, Math.abs(v) / 18) + Math.sin(t * .6) * .015;
  dragon.userData.fly({ dt, t, calm, work: clamp(Math.max(0, pedal) * .85 + .1 - fa * .004, 0, 1), rush: clamp(boost / 26 + warp + fa / 70, 0, 1), turn: calm ? 0 : steer * Math.min(1, Math.abs(v) / 14), lift: pitch * 9 }); trail(clamp((camV - 12) / 40, 0, 1) * (.16 + boost * .035) + warp * .6);
  const g = tall ? -5 * ramp(s, 380, 450) * (1 - ramp(s, 830, 900)) - 6 * ramp(s, 880, 960) * (1 - ramp(s, 1080, 1180)) + 7 * ramp(s, 2300, 2380) * (1 - ramp(s, 2560, 2640)) - 9 * ramp(s, 3170, 3240) * (1 - ramp(s, 3400, 3520)) : 0; /* on a narrow screen, glance towards the subject */
  choose(calm ? 1 : ease(1.7, dt)); const live = calm ? 0 : 1, swing = (shot[0] > 0 ? .55 : 1) * shot[0] * (tall ? .3 : 1) * live, near = calm ? 1 : mix(1, shot[2], tall ? .6 : 1);
  const back0 = ((tall ? 19 : 14.5) + sl * .035 + fa * .03 - boost * .05 * live) * near + warp * 5, cs = s - back0 * Math.cos(swing); put(cam.position, cs, camLat * .95 - Math.sin(swing) * back0, (tall ? 5.6 : 4.3) + shot[1] * live + bob * .3 + (calm ? 0 : Math.sin(t * .37) * .16)); const ls = s + 26; put(look, ls, camLat * (tall ? .9 : .84) + g, tall ? -2 : 1.1); cam.lookAt(look);
  if (opening < 1) { /* first shot: round the nose, along the flank, then in behind */
    const k = opening * opening * (3 - 2 * opening), az = mix(2.55, 0, k), d = mix(tall ? 15 : 10.5, back0, k), h = mix(-.1, 0, k); tp.set(ship.position.x + Math.sin(az) * -d, ship.position.y + mix(1.1, cam.position.y - ship.position.y, k) + h, ship.position.z + Math.cos(az) * d); cam.position.lerp(tp, 1 - k ** 6); tq.copy(ship.position).add(flat.set(mix(tall ? 0 : 1.2, 0, k), mix(.5, 0, k), 0)); look.lerp(tq, 1 - ramp(opening, .45, 1)); cam.lookAt(look);
  }
  if (!calm) { cam.rotateZ(-camSteer * .05 + shot[3] * .55 * (opening < 1 ? opening : 1) + warp * .1); const j = shake * .03 + fa * .00006; cam.rotateX((rnd(t * 60 | 0) - .5) * j); cam.rotateY((rnd((t * 60 | 0) + .5) - .5) * j); }
  const fov = (tall ? 56 : 42) + (calm ? 0 : sl * .06 + fa * .2 + shot[4] * .7 + warp * 34 + boost * .16 - (opening < 1 ? (1 - ramp(opening, .3, 1)) * 8 : 0)); if (Math.abs(fov - cam.fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
  sky.position.copy(cam.position); flare.position.copy(cam.position).addScaledVector(sun.value, 5200); flare.quaternion.copy(cam.quaternion);
  key.target.position.copy(ship.position); key.position.copy(ship.position).addScaledVector(sun.value, 30); back.target.position.copy(ship.position); back.position.copy(cam.position).add(flat.set(-4, 7, 0));
  dustU.cam.value.copy(cam.position); dustU.vel.value.set(Math.sin(a), 0, -Math.cos(a)).multiplyScalar(-Math.max(.08, camV * .035 + warp * 46)); dustU.a.value = .06 + Math.min(.3, camV * .0036) + warp * 1.1;
}
function scenery(dt, t) {
  for (const q of sets) { q.g.visible = s >= q.a && s <= q.b; if (!q.g.visible) continue; const f = ramp(s, q.a, q.a + q.rise); if (f !== q.f) { q.f = q.fade.value = f; for (const { m, c } of q.solid) { m.color.copy(c).multiplyScalar(f); m.envMapIntensity = f; } } q.update(s, dt, t, cam); }
  const n = launched ? 0 : Math.min(5, Math.floor(hold / .7)); lights.forEach((m, i) => m.color.setRGB(i < n ? 9 : .06, i < n ? .22 : .008, i < n ? .12 : .008));
  for (const g of gates) { g.pop *= Math.exp(-dt * 2.2); const k = g.done && g.pop < .02 ? .35 : 1; g.lamp.color.setRGB(3.2 * k + g.pop * 6, 1.9 * k + g.pop * 8, .8 * k + g.pop * 9); }
  for (const p of rivals) { const seen = s > 3540 && p.s < END - 30 && s < FIN + 60, behind = ramp(p.s - s, -13, -8.5); p.g.visible = seen && behind > .02; if (!p.g.visible) continue; const away = Math.max(0, p.s - FIN); p.g.scale.setScalar(Math.max(.01, behind)); place(p.g, p.s, p.lat + away * (p.i % 2 ? .4 : -.4), away * .16 + (calm ? 0 : Math.sin(t * .8 + p.i) * .12)); p.g.rotation.z = calm ? 0 : -Math.cos(p.s / (62 + p.i * 9) + p.i * 2) * .4 * ramp(p.s, GRID + 90, GRID + 220); p.g.userData.burn(launched ? .5 + p.v / 170 : .14, t + p.i); }
}
const odo = $('odo'); let time = 0, last = 0, sdt = 1 / 60, wait = 0, shownOdo = '';
function advance(dt) { const n = Math.max(1, Math.ceil(dt * 120)); for (let i = 0; i < n; i++) step(dt / n); time += dt; warp += (warping - warp) * ease(warping ? 5.5 : 3.6, dt); flash *= Math.exp(-dt * 3.4); if (opening < 1) opening = Math.min(1, opening + dt / (touched ? 2.6 : 6.5)); if (!calm && !roared && opening > .1 && opening < 1) { roared = true; dragon.userData.breathe(1.25); } if (!calm) clock.value = time; dress(ease(10, dt)); view(dt, time); scenery(dt, time); }
function draw() { LU.t.value = calm ? 0 : time; LU.blur.value = calm ? 0 : Math.min(.42, Math.max(0, camV - 30) * .0011 + boost * .0016 + warp * .34); LU.flash.value = calm ? 0 : flash; lp.copy(look).project(cam); LU.mid.value.set(clamp((lp.x + 1) / 2, .2, .8), clamp((lp.y + 1) / 2, .2, .8)); render(); pin(); }
function render() {
  renderer.setClearColor(0, 0); for (const l of soft) if (l.parent.visible && l.quad.visible) { renderer.setRenderTarget(l.rt); renderer.render(l.scene, cam); }
  renderer.setRenderTarget(target); renderer.render(scene, cam); bloom.render(renderer, null, target); renderer.setRenderTarget(null); lensQuad.render(renderer);
}
/* Watch real frames in short batches. Shrink straight to what fits; stop if shrinking does not help, because then it isn't the picture. */
let batch = 0, frames = 0, before = 0, vain = 0;
function tune(raw, now) {
  if (now < wait || vain > 1) { batch = frames = 0; return; } batch += raw; if (++frames < 24) return; const ms = batch / frames * 1000; batch = frames = 0;
  if (before) { vain = ms > before * .9 ? vain + 1 : 0; before = 0; if (vain > 1) return; }
  if (ms < 19.5) return; before = ms; if (tier === TIERS.full) setTier(TIERS.mid); else if (ms > 30 && tier !== TIERS.lite) setTier(TIERS.lite); else dots = Math.max(2.2e5, dots * Math.max(.5, 14 / ms)); resize(); wait = now + 500;
}
function frame(now) {
  const raw = Math.min(.1, (now - last) / 1000 || 1 / 60); last = now; sdt += (raw - sdt) * (Math.abs(raw - sdt) > .012 ? .5 : .12); advance(sdt); draw();
  const racing = launched && s < FIN, text = racing ? `P${1 + rivals.filter(p => p.s > s).length} of 6` : ''; if (text !== shownOdo) { odo.textContent = shownOdo = text; document.body.classList.toggle('race', racing); }
  tune(raw, now);
  if (ac) { rumble.gain.setTargetAtTime(loud ? .1 + Math.max(0, pedal) * .28 + Math.abs(v) * .0022 : 0, ac.currentTime, .15); rumF.frequency.setTargetAtTime(90 + Math.abs(v) * 5 + Math.max(0, pedal) * 160, ac.currentTime, .15); pad.gain.setTargetAtTime(loud ? .16 : 0, ac.currentTime, .8); }
}
/* visit every place once before the curtain goes up */
opening = 1; small = .3; resize(); /* small pictures: this is only to get everything ready */
renderer.setRenderTarget(target); await Promise.race([renderer.compileAsync(scene, cam).catch(() => {}), new Promise(r => setTimeout(r, 12000))]); renderer.setRenderTarget(null); window.flight.at(.6);
let seen = 0; for (const [, at] of STOPS) for (const d of [0, 190]) { s = at + d; dress(1); view(1, 0); scenery(0, 0); draw(); window.flight.at(.6 + .4 * ++seen / (STOPS.length * 2)); await new Promise(r => setTimeout(r)); }
small = 0; resize();
if (new URLSearchParams(location.search).has('full')) { setTier(TIERS.full); resize(); }
else { /* time the two heaviest places at full size, for real */
  const gl = renderer.getContext(), dot = new Uint8Array(4), look1 = at => { s = at; dress(1); view(1, 0); scenery(0, 0); let best = 1e9; for (let i = 0; i < 5; i++) { const t0 = performance.now(); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (i) best = Math.min(best, performance.now() - t0); if (best > 60 && best < 1e9) break; } return best; };
  const ms = Math.max(look1(1540), look1(3990)); if (ms > 11) { setTier(TIERS.lite); if (ms > 22) dots = Math.max(2.2e5, 7e5 * 22 / ms); } else if (ms < 4.5 && !low) setTier(TIERS.full); resize(); window.flight.ms = ms;
}
s = 0; lineUp(0); warp = flash = 0; opening = calm ? 1 : 0; trailPast.length = 0; choose(1); camLat = camV = 0; shownCap = shownStop = -1; clearTimeout(capTimer); dress(1); view(1, 0); scenery(0, 0); draw(); ready = true; window.flight.done(); canvas.focus({ preventScroll: true });
renderer.setAnimationLoop(n => { if (!last) { last = n; wait = n + 1200; canvas.classList.remove('away'); } frame(n); });
window.__fly = { open(k) { opening = k; }, warp(k) { warp = warping = k; }, jump, advance, draw, hold(k) { Object.assign(keys, k); touched = true; }, run(sec, k = {}) { this.hold(k); for (let i = 0; i < Math.round(sec * 60); i++) advance(1 / 60); }, stop() { renderer.setAnimationLoop(null); }, set(at, sp = 50) { jump(at - 90); this.hold({ f: true }); while (s < at) advance(1 / 60); this.hold({ f: false }); dress(1); }, pose: () => [ship.position.x, ship.position.y, ship.position.z], gates: () => gates.map(g => [g.s, g.l, g.pop > .02]), get s() { return s; }, get v() { return v; }, get lat() { return lat; }, get place() { return finish; }, get low() { return low; }, breathe(k) { dragon.userData.breathe(k); }, info: () => renderer.info.render };
