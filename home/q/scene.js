import { VERT, FRAG } from './shader.js';
import { ROWS, H, X0, pageCanvas, grain } from './paper.js';

const $ = i => document.getElementById(i), root = document.documentElement, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = t => (t = clamp(t), t * t * t * (t * (t * 6 - 15) + 10)), span = (u, a, b) => clamp((u - a) / (b - a)), rnd = n => { const x = Math.sin(n * 78.233) * 43758.5; return x - Math.floor(x); };

/* ---------- the record: words and symbols as the app has them ---------- */
const ICON = { service: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>', read: '<path d="m12 14 4-4M3.34 19a10 10 0 1 1 17.32 0"/>', keeper: '<path d="M12 3l9 9-9 9-9-9z"/>', lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>' };
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`, num = n => n.toLocaleString('en-GB');
const LIST = [
  { mi: 412, t: 'Delivered', d: '1 Jun 1991 · Book stamped', i: 'read' },
  { mi: 18300, t: 'Oil and filter', d: '2 Apr 1994', i: 'service', mine: 'Photo' },
  { mi: 28940, t: 'Change of keeper', d: '1996 · Second keeper', i: 'keeper', key: 1 },
  { mi: 41200, t: 'Clutch', d: '3 Mar 1999', i: 'service', mine: 'Note' },
  { mi: 52700, t: 'Change of keeper', d: '2003 · Third keeper', i: 'keeper', key: 1 },
  { mi: 64210, t: 'Timing belt', d: '2008 · Water pump', i: 'service', mine: 'Receipt' },
  { mi: 71880, t: 'Today', d: 'In your care', i: 'read', now: 1 },
];
const rowHTML = r => `<li class="${r.key ? 'key' : ''}${r.now ? 'now' : ''}"><span class="m">${num(r.mi)}</span>${svg(r.i)}<div class="t">${r.t}<span>${r.d}</span></div>${r.mine ? `<span class="mine">${svg('lock')}${r.mine}</span>` : ''}</li>`;
$('rows').innerHTML = [...LIST].reverse().map(rowHTML).join('');
const li = [...$('rows').children].reverse(), chips = [...document.querySelectorAll('#rows .mine')];

/* ---------- hand it on ---------- */
const BELT = 'The timing belt was changed at <span>64-thousand-</span>something. Probably.'; let sold = false; const calm = root.classList.contains('still') || matchMedia('(prefers-reduced-motion:reduce)').matches;
function fly(els, change) { // measure, change, then play the difference
  const was = els.map(e => e.getBoundingClientRect()); change(); if (calm || !els[0]?.animate) return;
  els.forEach((e, i) => { const n = e.getBoundingClientRect(); e.animate([{ transform: `translate(${was[i].x - n.x}px,${was[i].y - n.y}px)` }, { transform: 'none' }], { duration: 850, delay: i * 90, easing: 'cubic-bezier(.65,0,.15,1)', fill: 'backwards' }); });
}
const homes = chips.map(c => c.parentElement);
$('hand').onclick = () => {
  sold = !sold; const now = li[6];
  fly(chips, () => chips.forEach((c, i) => { if (sold) { const w = document.createElement('li'); w.append(c); $('tray').append(w); } else homes[i].append(c); })); if (!sold) $('tray').textContent = '';
  now.className = sold ? 'key' : 'now'; now.querySelector('svg').innerHTML = ICON[sold ? 'keeper' : 'read']; now.querySelector('.t').innerHTML = sold ? 'Change of keeper<span>Today · Fourth keeper</span>' : 'Today<span>In your care</span>';
  if (!calm) li.forEach((e, i) => e.animate?.([{ opacity: 1 }, { opacity: .35 }, { opacity: 1 }], { duration: 700, delay: i * 70 }));
  $('say').textContent = sold ? 'Nothing faded.' : 'Now sell the car.';
  $('tell').textContent = sold ? 'Every service and every mile went to the next keeper. Your photo, note and receipt never left you.' : 'Go on. See what goes with it, and what stays with you.';
  $('hand').textContent = sold ? 'Take it back' : 'Hand it on'; $('hand').className = sold ? 'back' : '';
};
$('say').setAttribute('aria-live', 'polite');
function still() { root.className = 'still'; $('line').innerHTML = BELT; $('line').removeAttribute('aria-hidden'); }

/* ---------- the film ---------- */
const W0 = 1.15, STEP = .6, WROTE = W0 + ROWS.length * STEP, BACK = WROTE + .95, LIFT = BACK + .75, DONE = LIFT + 1.75, END = 9.8; // in screens scrolled
async function film() {
  const cv = $('c'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return still();
  const img = new Image(); img.src = 'home/q/car.webp';
  await Promise.all([img.decode(), ...['600 40px Archivo', '500 40px Plex', '40px One', '40px Two', '40px Three'].map(f => document.fonts.load(f, 'Service 0123'))]);
  const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(h)); return still(); } gl.attachShader(P, h); }
  gl.linkProgram(P); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = new Proxy({}, { get: (o, k) => o[k] ??= gl.getUniformLocation(P, k) }), small = innerWidth < 760;
  const tex = (n, name, up, wrap) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); up(); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); gl.uniform1i(U[name], n); };
  const px = s => () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s);
  tex(0, 'ink', px(pageCanvas(small ? 2048 : 2800)), gl.CLAMP_TO_EDGE); const gr = grain(); tex(1, 'rough', () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gr.N, gr.N, 0, gl.RGBA, gl.UNSIGNED_BYTE, gr.d), gl.REPEAT); tex(2, 'car', px(img), gl.CLAMP_TO_EDGE);
  gl.uniform1fv(U.x1, ROWS.map(r => r.x1)); gl.uniform1fv(U.rowY, ROWS.map(r => r.y));

  // the question, letter by letter, so it can be forgotten
  const letters = []; { const walk = n => { for (const c of [...n.childNodes]) { if (c.nodeType === 3) { const f = document.createDocumentFragment(); for (const ch of c.data) { if (ch === ' ') { f.append(' '); continue; } const s = document.createElement('s'); s.textContent = ch; f.append(s); letters.push(s); } c.replaceWith(f); } else walk(c); } }; walk($('question').firstElementChild); }
  const fade = letters.map((s, i) => s.closest('i') ? .62 + rnd(i) * .1 : rnd(i + 4) * .42);

  let w, h, dpr, cap = 1.5, budget = small ? 9e5 : 1.5e6;
  const size = () => { w = $('stage').clientWidth; h = $('stage').clientHeight; dpr = Math.min(devicePixelRatio, cap, Math.sqrt(budget / (w * h))); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); gl.viewport(0, 0, cv.width, cv.height); rest(); };
  // camera
  let cam; const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
  const FL = 1.55;
  function look(p) { // p: tx ty (where), wide (page widths across the screen), tilt, turn, roll, sx sy (screen offset)
    const dist = p.wide * FL * h / w, st = Math.sin(p.tilt), C = [p.x + dist * st * Math.sin(p.turn), p.y + dist * st * Math.cos(p.turn), dist * Math.cos(p.tilt)], f = unit([p.x - C[0], p.y - C[1], -C[2]]), k = f[1], d0 = unit([-f[0] * k, 1 - f[1] * k, -f[2] * k]), r0 = cross(f, d0), c = Math.cos(p.roll), s = Math.sin(p.roll);
    const R = r0.map((v, i) => v * c + d0[i] * s), D = d0.map((v, i) => v * c - r0[i] * s); cam = { C, f, R, D, dist, sx: p.sx, sy: p.sy };
  }
  const project = (x, y) => { const q = [x - cam.C[0], y - cam.C[1], -cam.C[2]], z = dot(q, cam.f); return [(.5 + cam.sx) * w + dot(q, cam.R) / z * FL * h, (.5 + cam.sy) * h + dot(q, cam.D) / z * FL * h]; };
  const blend = (a, b, t) => Object.fromEntries(Object.keys(a).map(k => [k, mix(a[k], b[k], t)]));

  /* where each entry ends up, measured once per size */
  let slot = [], phone = false;
  const rest = () => { phone = w <= 760; li.forEach(e => e.style.transform = ''); const s = $('stage').getBoundingClientRect(); slot = li.map(e => { const b = e.getBoundingClientRect(); return [b.left - s.left, b.top - s.top]; }); };

  const lamp = { x: .12, y: -.05, tx: .12, ty: -.05 }; let touched = 0;
  addEventListener('pointermove', e => { lamp.tx = e.clientX / innerWidth - .5; lamp.ty = e.clientY / innerHeight - .5; touched = performance.now(); }, { passive: true });

  const wrote = new Float32Array(6), level = new Float32Array(6), lift = new Float32Array(6); let u = 0, last = 0, T = 0, shown = '', said = '';
  const text = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  function draw() {
    const g = gl; let on = 1;
    // 1. the question
    const forget = span(u, .28, .98); for (let i = 0; i < letters.length; i++) { const o = 1 - ease(span(forget, fade[i], fade[i] + .26)); if (letters[i].o !== o) letters[i].style.opacity = letters[i].o = o; }
    const photo = 1 - ease(span(u, .55, 1.02)); $('question').style.visibility = forget >= 1 ? 'hidden' : 'visible';
    // 2. the book: which entry, how far along
    const r = (u - W0) / STEP, i = clamp(Math.floor(r), 0, 5), inRow = clamp(r - i), pull = ease(span(u, WROTE - .05, BACK)), go = ease(span(u, LIFT, LIFT + .5)), gone = ease(span(u, DONE - .75, DONE));
    let k = -1; for (let j = 0; j < 6; j++) { wrote[j] = clamp((r - j - .16) / .72); if (r - j > .1) k = ROWS[j].k; }
    for (let j = 0; j < 6; j++) { let l = 1; const kj = ROWS[j].k; if (kj < 1) l = mix(l, .7, ease(span(r, 2, 2.9))); if (kj < 2) l = mix(l, kj < 1 ? .44 : .74, ease(span(r, 4, 4.9))); level[j] = l; lift[j] = ease(span(u, LIFT + .18 + j * .17, LIFT + .5 + j * .17)); }
    const pose = j => { const R = ROWS[j], t = clamp((r - j - .16) / .72), at = X0 + (R.x1 - X0) * t, big = R.k == 2 ? 1.2 : 1, wide = (phone ? .34 : .56) * big; return { x: mix(X0 + wide * .3, R.x1 - wide * .16, ease(t * .6 + .2) * .5 + t * .5) , y: R.y - .012, wide, tilt: [.86, .62, .74, .9, .6, .8][j], turn: [-.55, -.3, -.12, -.5, -.25, -.4][j], roll: [.05, -.03, -.06, .02, .05, -.02][j], sx: 0, sy: -.04, at }; };
    let p = pose(i); if (i < 5) p = blend(p, pose(i + 1), ease(span(inRow, .8, 1)) * .5); if (i > 0) p = blend(pose(i - 1), p, .5 + ease(span(inRow, 0, .2)) * .5); if (r < 0) p.wide *= 1 + span(-r, 0, .3) * .15;
    const tall = Math.max(1.1, 1.24 * w / h), whole = phone ? { x: .53, y: .76, wide: Math.max(1.0, 2.15 * w / h), tilt: .34, turn: -.12, roll: .03, sx: 0, sy: -.18, at: 0 } : { x: .5, y: .78, wide: tall, tilt: .5, turn: -.34, roll: .05, sx: .17, sy: 0, at: 0 };
    const side = phone ? { ...whole, y: .74, wide: Math.max(1.3, 2.85 * w / h), sy: -.26, tilt: .12, roll: 0, turn: 0 } : { ...whole, wide: tall * 1.12, sx: -.23, tilt: .2, roll: -.02, turn: .2 };
    p = blend(blend(p, whole, pull), side, go); look(p);
    const paper = ease(span(u, .92, 1.3)) * (1 - gone); on = photo + paper;
    // the pen
    const up = 1 - clamp(Math.min((r - i - .1) / .06, (.95 - inRow) / .07)), writing = r > .02 && r < 6 && !(i === 5 && inRow > .93), wob = Math.sin(inRow * 90) * .011 + Math.sin(inRow * 47) * .006, pen = [mix(X0, ROWS[i].x1, wrote[i]) , ROWS[i].y - .012 + wob * (1 - up), .0005 + ease(up) * .07 + ease(span(u, WROTE - .06, WROTE + .1)) * .5];
    const penOn = r > -.4 && r < 6.1 ? 1 : 0; if (r < .1) pen[2] += ease(span(-r + .1, 0, .5)) * .4;
    if (paper > .001 || photo > .001) {
      const la = p.wide; g.uniform2f(U.res, cv.width, cv.height); g.uniform1f(U.T, T); g.uniform1f(U.photo, photo); g.uniform1f(U.paper, paper); g.uniform2f(U.lamp, lamp.x, lamp.y); g.uniform1f(U.carZoom, 1.04 + u * .14); g.uniform2f(U.carAt, phone ? .56 : .53, phone ? .5 : .54);
      g.uniform3fv(U.C, cam.C); g.uniform3fv(U.F, cam.f.map(v => v * FL)); g.uniform3fv(U.R, cam.R); g.uniform3fv(U.D, cam.D); g.uniform2f(U.shift, cam.sx, cam.sy); g.uniform1f(U.foc, mix(dot([pen[0] - cam.C[0], pen[1] - cam.C[1], -cam.C[2]], cam.f), cam.dist, pull)); g.uniform1f(U.aper, mix(.011, .002, pull)); g.uniform1f(U.dark, go * .35); g.uniform1f(U.spread, mix(13, 2.4, pull)); g.uniform1f(U.gain, mix(4.4, 3.1, pull)); g.uniform1f(U.circle, ease(span(u, BACK - .3, BACK + .25)) * 1.02 * (1 - lift[5]));
      const sway = Math.sin(T * .23) * .06; g.uniform3f(U.key, mix(p.x - .20 + sway + lamp.x * .12, .25 + sway + lamp.x * .15, pull), mix(p.y - .19, .35, pull) + lamp.y * .06, mix(.13, .62, pull)); g.uniform3fv(U.pen, pen); g.uniform1f(U.penOn, penOn);
      g.uniform1fv(U.wrote, wrote); g.uniform1fv(U.level, level); g.uniform1fv(U.lift, lift); g.drawArrays(g.TRIANGLES, 0, 3);
    } else if (shown !== 'dark') { g.clearColor(.0196, .0196, .0235, 1); g.clear(g.COLOR_BUFFER_BIT); } shown = on > .001 ? '' : 'dark';
    // small facts while it's being written
    const facts = ease(span(u, W0 + .05, W0 + .25)) * (1 - ease(span(u, WROTE - .05, WROTE + .2))); $('keeper').style.opacity = $('miles').style.opacity = facts;
    if (facts) { const R = ROWS[Math.max(0, i)], prev = i ? ROWS[i - 1].mi : 0; text($('keeper').firstChild, ['First keeper', 'Second keeper', 'Third keeper'][Math.max(k, 0)]); text($('keeper').lastChild, String(R.year)); text($('miles').firstChild, num(Math.round(mix(prev, R.mi, ease(span(inRow, .02, .4)))))); }
    const l1 = ease(span(u, WROTE + .3, WROTE + .6)) * (1 - ease(span(u, LIFT - .12, LIFT + .12))) ; $('line').style.opacity = l1; if (said !== 'a') { said = 'a'; $('line').innerHTML = BELT; }
    // 3. each entry leaves the page and becomes part of the record
    for (let j = 0; j < 7; j++) { const e = li[j], st = LIFT + .2 + j * .17, t = j < 6 ? ease(span(u, st, st + .55)) : ease(span(u, DONE - .5, DONE - .15)), o = j < 6 ? ease(span(u, st + .1, st + .3)) : t; if (e.t === t && e.o === o && e.w === w) continue; e.t = t; e.o = o; e.w = w; const a = j < 6 ? project(X0, ROWS[j].y - .02) : [slot[6][0], slot[6][1] - 20]; const arc = Math.sin(t * Math.PI) * (phone ? 0 : -26); e.style.transform = t >= 1 ? '' : `translate(${((a[0] - slot[j][0]) * (1 - t)).toFixed(2)}px,${((a[1] - 20 - slot[j][1]) * (1 - t) + arc).toFixed(2)}px)`; e.style.opacity = o; e.classList.toggle('air', t < 1); }
    $('rows').style.setProperty('--grow', ease(span(u, LIFT + .5, DONE - .15)).toFixed(4)); $('top').style.opacity = ease(span(u, DONE - .5, DONE - .1));
    const af = ease(span(u, DONE - .15, DONE + .2)); $('after').style.opacity = af; $('after').style.visibility = af > .01 ? 'visible' : 'hidden';
  }
  /* sharpness gives way before smoothness does */
  let slow = 0, seen = 0; const top = () => $('scene').getBoundingClientRect().top; let live = true;
  new IntersectionObserver(e => { live = e[0].isIntersecting; if (live) { last = 0; requestAnimationFrame(frame); } }).observe($('scene'));
  function frame(n) {
    if (!live) return; requestAnimationFrame(frame); const dt = last ? Math.min(.1, (n - last) / 1000) : 1 / 60; last = n; T += dt;
    if (dt > .021) slow++; if (++seen === 40) { if (slow > 9 && budget > 4e5) { budget = Math.max(4e5, Math.min(budget, w * h * dpr * dpr) * .68); size(); } seen = slow = 0; }
    const to = clamp(-top() / h, 0, END); u += (to - u) * (1 - Math.exp(-dt * 7.5)); if (Math.abs(to - u) < .0004) u = to;
    const idle = n - touched > 2600, ax = idle ? (phone ? .05 : .14) + Math.sin(T * .31) * .2 : lamp.tx, ay = idle ? -.02 + Math.sin(T * .47) * .08 : lamp.ty, f = 1 - Math.exp(-dt * 2.6); lamp.x += (ax - lamp.x) * f; lamp.y += (ay - lamp.y) * f; draw();
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); live = false; still(); });
  new ResizeObserver(size).observe($('stage')); size(); u = clamp(-top() / h, 0, END); draw();
  window.__q = { at(x) { live = false; u = x; draw(); }, get info() { return { u, w: cv.width, h: cv.height, budget }; }, draw };
}
if (calm) still(); else film().catch(e => { console.error(e); still(); });
