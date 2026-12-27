/* All work: a list that changes its ground, and a small working piece of each project */
const $ = i => document.getElementById(i), all = (s, e = document) => [...e.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const swap = (el, html) => { el.innerHTML = html; if (!calm) el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' }); };

/* The horse: 72 pictures of one stride, 8 across. Drawn only where it can be seen. */
const herd = new Set(); let film, going = false;
function gallop(cv, blue) {
  const g = cv.getContext('2d'); let on = false;
  const one = { draw(i) { if (!film) return; const w = film.width / 8, h = film.height / 9; g.globalCompositeOperation = 'source-over'; g.drawImage(film, i % 8 * w + 2, (i / 8 | 0) * h + 2, w - 4, h - 4, 0, 0, cv.width, cv.height); g.globalCompositeOperation = 'lighten'; g.fillStyle = blue; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'destination-in'; g.fillStyle = edge; g.fillRect(0, 0, cv.width, cv.height); }, show(x) { if (x === on) return; on = x; x ? herd.add(one) : herd.delete(one); if (x) load().then(run); } };
  const edge = g.createLinearGradient(0, 0, cv.width, 0); for (const [p, a] of [[0, 0], [.12, 1], [.9, 1], [1, 0]]) edge.addColorStop(p, `rgba(0,0,0,${a})`);
  return one;
}
let asked; const load = () => asked ??= (async () => { const im = new Image(); im.src = 'home/q/daisy.webp'; await im.decode(); film = im; })().catch(() => { });
let last = -1; function run() { if (going || !film) return; if (calm) { for (const h of herd) h.draw(20); return; } going = true; requestAnimationFrame(function f(t) { if (!herd.size) { going = false; last = -1; return; } const i = Math.floor(t / 1000 * 62) % 72; if (i !== last) { last = i; for (const h of herd) h.draw(i); } requestAnimationFrame(f); }); }
const daisy = gallop($('daisy'), '#10315f'); new IntersectionObserver(e => daisy.show(e.at(-1).isIntersecting), { rootMargin: '10%' }).observe($('daisy'));

/* The list. It goes through the nine once by itself, then waits for you. */
{ const list = $('list'), rows = all('#lines li'), grounds = all('#ground div'), INK = { rulers: '#140a30', check: '#04200d', driver: '#10315f' }, back = gallop(list.querySelector('canvas'), '#10315f'); let at = -1, timer, seen = true;
  const go = n => { if (n === at) return; at = n; rows.forEach((r, i) => r.classList.toggle('on', i === n)); grounds.forEach((r, i) => r.classList.toggle('on', i === n)); const ink = INK[rows[n].className.split(' ')[0]] || '#fff'; list.style.setProperty('--ink', ink); $('top').style.setProperty('--ink', ink); back.show(n === 8 && seen); };
  const stop = () => { clearInterval(timer); timer = 0; };
  rows.forEach((r, i) => { r.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { stop(); go(i); } }); r.addEventListener('focusin', () => { stop(); go(i); }); r.addEventListener('pointerdown', () => { stop(); go(i); }); });
  new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; back.show(at === 8 && seen); if (!seen) stop(); }, { threshold: .1 }).observe(list);
  go(0); all('#ground img').forEach(i => i.loading = 'eager'); if (!calm) timer = setInterval(() => { go((at + 1) % 9); if (at === 0) stop(); }, 2400);
}

/* Vedic Tree OS. Every line is from the demo's sample data. */
{ const card = (k, a, b, c = '') => `<li><p>${k ? `<em class="${c}">${k}</em>` : ''}${a}</p><b>${b}</b></li>`, box = $('today');
  const say = [box.innerHTML, `<h3>One piece of homework to mark.</h3><ul>${card('08:30', 'Period 1', 'Mathematics, room 201')}${card('09:15', 'Period 2', 'Science &amp; Environmental Studies')}${card('', 'Today', '4 periods')}${card('', 'In progress', '3 curriculum topics')}</ul>`, `<h3>Nothing. All is well.</h3><ul>${card('', 'Attendance', '58 of 60 days')}${card('', 'Term 1 assessment', 'Grade A1')}${card('', 'School fees', '₹0 due')}</ul>`];
  const b = all('#roles button'); b.forEach((x, i) => x.onclick = () => { if (x.ariaPressed === 'true') return; b.forEach(y => y.ariaPressed = String(y === x)); swap(box, say[i]); }); }

/* Rulers Language */
{ const b = all('#parts button'), miss = ['It doesn’t know what you already have, so it may invent cars and move your pages.', 'You get two options and no opinion.', 'It starts building before you’ve chosen.'];
  b.forEach(x => x.onclick = () => { x.ariaPressed = String(x.ariaPressed !== 'true'); const off = b.map(y => y.ariaPressed !== 'true'), n = off.filter(Boolean).length; all('#ask s').forEach(s => s.classList.toggle('off', off[s.dataset.p])); swap($('guess'), n === 0 ? 'Nothing left to guess.' : n === 3 ? 'You may as well have said “make it feel premium”. The rest is a guess.' : miss.filter((_, i) => off[i]).join(' ')); }); }

/* Hidden Leaf Studio. Words, meanings and pairs are from its word atlas; e is how many letters they share at the end. */
{ const W = { kainaat: ['The universe; the whole created world.', ['zaat', 'jazbaat'], 'aat'], zaat: ['Self, being, essence; in some contexts, lineage or social identity.', ['kainaat', 'jazbaat'], 'aat'], jazbaat: ['Emotions or feelings, often strongly felt.', ['halaat', 'saugaat'], 'aat'], tanhaai: ['Solitude or loneliness; the emotional tone depends on context.', ['parchhaai', 'rihaai'], 'aai'], parchhaai: ['A shadow or reflected outline.', ['tanhaai', 'rihaai'], 'aai'], waqt: ['Time or a particular moment; also the right or appointed time.', ['sakht', 'takht'], 't'], safar: ['A journey or passage from one place or state to another.', ['asar', 'nazar'], 'ar'] };
  const HI = { kainaat: 'कायनात', zaat: 'ज़ात', jazbaat: 'जज़्बात', halaat: 'हालात', saugaat: 'सौग़ात', tanhaai: 'तन्हाई', parchhaai: 'परछाई', rihaai: 'रिहाई', waqt: 'वक़्त', sakht: 'सख़्त', takht: 'तख़्त', safar: 'सफ़र', asar: 'असर', nazar: 'नज़र' }, tour = ['kainaat', 'tanhaai', 'waqt', 'safar', 'jazbaat', 'parchhaai', 'zaat'], ul = $('rhyme'); let now = 'kainaat';
  const word = (w, e) => `<b>${w.slice(0, -e.length)}<i>${e}</i></b><span lang="hi">${HI[w]}</span>`;
  const fit = () => { ul.style.setProperty('--f', 1); ul.style.setProperty('--f', Math.min(1, ...all('b', ul).map(b => b.clientWidth / b.scrollWidth))); }; new ResizeObserver(fit).observe($('leaf')); document.fonts.ready.then(fit);
  const show = (k, focus) => { now = k; const [m, r, e] = W[k]; ul.innerHTML = [k, ...r].map((w, i) => i && W[w] ? `<li><button type="button" data-k="${w}">${word(w, e)}</button></li>` : `<li>${word(w, e)}</li>`).join(''); fit(); $('with').textContent = k; swap($('mean'), m);
    if (!calm) all('b', ul).forEach((b, i) => b.animate([{ transform: 'translateX(-9vw)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: i * 80, easing: 'cubic-bezier(.16,.84,.24,1)', fill: 'backwards' })); if (focus) (ul.querySelector('button') || $('next')).focus({ preventScroll: true }); };
  ul.onclick = e => { const b = e.target.closest('button'); if (b) show(b.dataset.k, e.detail === 0); }; $('next').onclick = () => show(tour[(tour.indexOf(now) + 1) % tour.length]); }

const fill = r => r.style.setProperty('--v', (r.value - r.min) / (r.max - r.min) * 100 + '%');

/* Datum ADAS. z metres ahead sits at y in the photograph: fitted to the dashes painted on the road (3 m long, 6 m apart). */
{ const y = z => 773 + 2773 / z, L = y => 65 + (1067 - y) * 2.49, R = y => 1510 - (1067 - y) * 2.552, band = (a, b) => `M${L(a)} ${a}H${R(a)}L${R(b)} ${b}H${L(b)}Z`, sp = $('speed'), wet = $('wet'), sec = $('adas'); let cur = null, raf = 0;
  const far = z => Math.max(823, Math.min(1080, y(Math.max(z, 9)))); // the road drops out of sight past here
  function draw(s) { const b = far(s); $('brake').setAttribute('d', band(1080, b)); $('stop').setAttribute('d', `M${L(b)} ${b}H${R(b)}`); }
  { const h = y(35), l = L(h) + 20, r = R(h) - 20; $('ahead').setAttribute('d', `M${l} ${h - 22}V${h}H${l + 40}M${r} ${h - 22}V${h}H${r - 40}M${l} ${h - 58}V${h - 80}H${l + 40}M${r} ${h - 58}V${h - 80}H${r - 40}`); $('aheadt').setAttribute('x', (l + r) / 2); $('aheadt').setAttribute('y', h - 92); }
  const set = () => { const v = +sp.value, w = wet.ariaPressed === 'true', stop = (Math.round(v * .3048) + Math.round(v * v * .01524)) * (w ? 2 : 1), left = 35 - stop; fill(sp); $('mph').value = v + ' mph'; sp.setAttribute('aria-valuetext', v + ' miles an hour');
    sec.style.setProperty('--hue', left >= 0 ? '#34d366' : '#ff5a4d'); $('verdict').innerHTML = left > 0 ? `<b>Yes.</b> <span>You need ${stop} metres. That leaves ${left}.</span>` : left === 0 ? '<b>Just.</b> <span>You need all 35 metres.</span>' : `<b>No.</b> <span>You need ${stop} metres. You’re ${-left} short.</span>`;
    cancelAnimationFrame(raf); if (!cur || calm) return draw(cur = stop); const from = cur, t0 = performance.now(); (function f(n) { const k = Math.min(1, Math.max(0, n - t0) / 420), e = 1 - (1 - k) ** 3; draw(cur = from + (stop - from) * e); if (k < 1) raf = requestAnimationFrame(f); })(t0); };
  sp.oninput = set; wet.onclick = () => { wet.ariaPressed = String(wet.ariaPressed !== 'true'); set(); }; set(); }

/* Checkmate's own rule: the harmonic mean of the two directions, and zero if either is zero */
{ const a = $('ab'), b = $('ba'), set = () => { const x = +a.value, y = +b.value, m = Math.round((x + y) / 2), h = x && y ? Math.round(2 * x * y / (x + y)) : 0; for (const r of [a, b]) { fill(r); r.parentNode.querySelector('output').value = r.value; } $('mean2').textContent = m; $('both').textContent = h;
    $('why').textContent = !x && !y ? 'Well, at least you agree.' : !h ? 'One firm no is enough. An average would still offer you the date.' : m - h > 2 ? 'An average hides the person who isn’t sure. Checkmate leans towards them.' : 'When you’re both about as sure, the two numbers agree.'; };
  a.oninput = b.oninput = set; set(); }

{ const c = $('copy'), m = $('mail'); c.hidden = false; c.onclick = async () => { try { await navigator.clipboard.writeText(m.textContent.trim()); c.textContent = 'Copied'; } catch { getSelection().selectAllChildren(m); c.textContent = 'Selected, now copy'; } }; }
