import { clamp, mix, ease, span, rnd, calm, pane, play } from './kit.js';
import { grain } from './paper.js';
const $ = i => document.getElementById(i);

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D view,rough,ask,chain,mine,wipe;uniform vec2 res,look;uniform float T,zoom,fog,askLife,chainAt,chainLife,mineAt,mineLife,breath,drops,foot,tall;uniform vec4 patch_;
out vec4 o;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 uvOf(vec2 q){float ia=1600./1067.,sa=res.x/res.y;vec2 s=sa>ia?vec2(1.,ia/sa):vec2(sa/ia,1.);return clamp(vec2(mix(.5,.56,tall),mix(.372,.44,tall))+look*.012+(q-.5)*s/zoom,.002,.998);}
// a finger mark: r wet line, g the drips under it, b when it was written
float mark(sampler2D t,vec2 q,float at,float life){
 vec3 k=texture(t,q).rgb;float wrote=smoothstep(at+.012,at-.012,k.b)*step(.001,at);
 float run=smoothstep(.02,.0,k.b-at+.10+(1.-life)*-.35);
 float n=texture(rough,q*vec2(res.x/res.y,1.)*1.7).b*.75+texture(rough,q*vec2(res.x/res.y,1.)*5.).b*.25;
 float keep=mix(smoothstep(n-.24,n+.24,life*1.5-.24),1.,smoothstep(.85,1.,life));
 return max(k.r*wrote,k.g*run*.95)*keep;}
float wet(vec2 q){float m=0.;if(askLife>.001)m=mark(ask,q,1.2,askLife);if(chainLife>.001&&chainAt>0.)m=max(m,mark(chain,q,chainAt,chainLife));if(mineLife>.001)m=max(m,mark(mine,q,mineAt,mineLife));return max(m,texture(wipe,q).r*.95);}
// beads of rain on the outside. xy: which way each one bends the light, z: cover
vec3 rain(vec2 p,float n,float seed){vec2 c=floor(p*n),f=fract(p*n)-.5;float a=h1(c+seed);if(a>.36)return vec3(0.);vec2 j=(vec2(h1(c+seed+3.1),h1(c+seed+7.7))-.5)*.55;float r=mix(.07,.21,a/.36);vec2 d=(f-j)*vec2(1.12,.92);d.x+=(texture(rough,p*1.7).b-.5)*.10;float l=length(d);return vec3(d/r,smoothstep(r,r*.82,l));}
void main(){
 vec2 q=vec2(gl_FragCoord.x/res.x,1.-gl_FragCoord.y/res.y),asp=vec2(res.x/res.y,1.),p=q*asp;
 float sm=texture(rough,p*3.1).b-.5;vec2 wob=(vec2(texture(rough,p*7.).r,texture(rough,p*7.+.5).r)-.5)*.0022;
 vec2 e=vec2(1.6/res.y,0.);float m=wet(q+wob),mx=wet(q+wob+e/asp.x*asp.y),my=wet(q+wob+e.yx);
 float w=smoothstep(.30,.62,m),near=smoothstep(.02,.45,m)*(1.-w);vec2 g=vec2(mx-m,my-m);
 // breath sits thicker in places
 float cloud=texture(rough,p*.55+.2).b*.6+texture(rough,p*1.3).b*.4,f=fog;
 if(breath>.001){vec2 d=(q-patch_.xy)/patch_.zw;float b=smoothstep(1.15,.35,length(d)+(cloud-.5)*.7)*breath;f=max(f,b);}
 f*=mix(1.,.82+cloud*.36,.8);f=clamp(f,0.,1.);
 // the view, out of focus through fog: eight looks round a circle
 vec2 v=uvOf(q);float ang=h1(gl_FragCoord.xy)*6.283;vec3 soft=vec3(0.);for(int i=0;i<8;i++){float a=ang+float(i)*2.399,r=.030*sqrt((float(i)+.5)/8.);soft+=textureLod(view,v+vec2(cos(a),sin(a)*1.5)*r,4.2).rgb;}soft/=8.;
 vec2 bend=g*-.030*w;vec3 clear=texture(view,v+bend).rgb;
 vec3 r1=rain(p+vec2(0.,0.),11.,1.),r2=rain(p*1.0+.37,27.,5.);float rc=max(r1.z,r2.z)*drops;
 if(rc>.01){vec2 d=r1.z>r2.z?r1.xy:r2.xy;float rr=dot(d,d);vec3 lens=textureLod(view,clamp(vec2(.5,.42)-d*vec2(.24,.30)*(.6+.5*rr),0.,1.),2.5).rgb;lens*=.35+.95*smoothstep(-.7,1.,d.y*.9+.1);lens*=1.-.55*smoothstep(.55,1.,rr);lens+=smoothstep(.10,.0,length(d-vec2(-.32,-.42)))*.7;clear=mix(clear,lens,rc*.92);}
 clear=pow(clear,vec3(mix(1.45,1.12,1.-fog)))*mix(vec3(.80,.90,.98),vec3(1.02,1.02,.99),1.-fog);soft=pow(soft,vec3(1.3))*vec3(.80,.90,1.);
 // condensation: thousands of tiny beads, brighter where it is thick
 float tooth=texture(rough,p*6.3).r*.5+texture(rough,p*15.).r*.5,bead=smoothstep(.52,.80,texture(rough,p*3.7+.3).r);
 vec3 mist=soft*.52+vec3(.235,.27,.295)*(.72+cloud*.5);mist*=.93+.14*tooth;mist+=bead*.022;
 float a=f*(1.-w);vec3 under=mix(clear,clear*.46,w*f);
 vec3 c=mix(under,mist,a);
 // water gathers at the edge of every stroke and catches the sky
 float rim=clamp(dot(g,vec2(-.35,-.94))*7.,-1.,1.)*f;c+=max(rim,0.)*vec3(.42,.47,.5)*.40;c*=1.-max(-rim,0.)*.45;c+=near*f*.045;
 vec2 z=q-.5;c*=1.-dot(z,z)*.85;c*=1.-foot*.80*mix(smoothstep(.95,.0,length((q-vec2(0.,1.))*vec2(1.05,1.1))),smoothstep(.36,.80,q.y),tall);c*=1.-.45*smoothstep(.16,0.,q.y);
 c+=(h1(gl_FragCoord.xy+fract(T)*61.)-.5)*.028;o=vec4(max(c,0.),1.);
}`;

/* ---------- handwriting on glass ---------- */
const HAND = 'Two', ASK = [['Do you have', 'to follow', 'every thought?'], ['Do you', 'have to', 'follow', 'every', 'thought?']];
const CHAIN = ['I should reply.', 'It’s been two days.', 'They’ll think I’m rude.', 'Was I rude last time?', 'I was. I was rude.', 'Why do I always do this?', 'I should reply.', 'It’s too late now.', 'What’s wrong with me?'];
const SPOT = [ // x, y, size, tilt for wide screens, then for phones
  [[.10, .27, .095, -.03], [.50, .20, .075, .03], [.40, .43, .092, -.02], [.06, .50, .075, .03], [.55, .60, .088, -.04], [.12, .72, .088, -.02], [.63, .33, .062, .05], [.60, .80, .075, .02], [.43, .925, .085, -.02]],
  [[.07, .16, .115, -.03], [.20, .27, .092, .03], [.05, .37, .092, -.02], [.12, .46, .088, .03], [.06, .55, .092, -.03], [.05, .65, .074, .02], [.40, .215, .062, .05], [.24, .74, .086, -.03], [.05, .835, .080, .02]]];
const blank = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); return c; };
/* every line: text, x, y (parts of the pane), size (part of its height, or of its width on phones), tilt, and the slice of time it's written in */
function write(W, Hh, lines) {
  const c = blank(W, Hh), g = c.getContext('2d'), base = W > Hh ? Hh : W; g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
  for (const [n, [s, x, y, size, tilt, t0, t1]] of lines.entries()) {
    let px = size * base; g.font = `${px}px ${HAND}, sans-serif`; const room = W * (1 - x) - W * .04; let wide = g.measureText(s).width; if (wide > room) { px *= room / wide; g.font = `${px}px ${HAND}, sans-serif`; wide = room; }
    const place = f => { g.save(); g.translate(x * W, y * Hh); g.rotate(tilt); f(); g.restore(); };
    place(() => { const time = g.createLinearGradient(0, 0, wide, 0); time.addColorStop(0, `rgb(0,0,${Math.round(t0 * 255)})`); time.addColorStop(1, `rgb(0,0,${Math.round(t1 * 255)})`); g.globalCompositeOperation = 'lighten'; g.fillStyle = time; g.fillRect(-px * .25, -px * 1.05, wide + px * .5, px * 1.5); g.globalCompositeOperation = 'lighter';
      g.fillStyle = g.strokeStyle = 'rgb(255,0,0)'; g.lineWidth = px * .072; g.strokeText(s, 0, 0); });
    // where a stroke ends, water runs
    const k = Math.max(2, Math.round(s.length / 4)); for (let i = 0; i < k; i++) { const at = rnd(n * 31 + i * 7 + 1), dx = at * wide, long = px * (.35 + rnd(n * 13 + i) * 1.15), t = mix(t0, t1, at), X = x * W + dx * Math.cos(tilt), Y = y * Hh + dx * Math.sin(tilt) - px * .06, r = px * .016; const go = g.createLinearGradient(0, Y, 0, Y + long); go.addColorStop(0, `rgb(0,0,${Math.round(t * 255)})`); go.addColorStop(1, `rgb(0,0,${Math.round(Math.min(1, t + .22) * 255)})`);
      g.globalCompositeOperation = 'lighten'; g.fillStyle = go; g.fillRect(X - r * 5, Y, r * 10, long + r * 5); g.globalCompositeOperation = 'lighter'; g.strokeStyle = g.fillStyle = 'rgb(0,235,0)'; g.lineWidth = r * 1.5; g.beginPath(); g.moveTo(X, Y); g.bezierCurveTo(X + r * 2, Y + long * .3, X - r * 2, Y + long * .6, X, Y + long); g.stroke(); g.beginPath(); g.ellipse(X, Y + long, r * 1.7, r * 2.5, 0, 0, 7); g.fill(); }
  }
  return c;
}

/* ---------- the practice, after iTHINK's own "fire a thought" ---------- */
const OFFER = ['Did I lock the door?', 'I should check my phone.', 'What time is it?', 'I’m bad at this.', 'What’s for dinner?'], AFTER = ['Why did I touch it?', 'And now this one.', 'And this.'];
const SAY = { ready: ['Watch one pass.', 'Send a thought. Then do nothing at all.'], here: ['Leave it alone.', 'Don’t move, don’t touch. Just notice that it’s there.'], chased: ['You followed it.', 'Everyone does. Look how many there are now. They’ll go too, if you let them.'], passed: ['It went by itself.', 'You noticed it, and you’re still here. That’s the whole practice.'] };
const STEP = ['Thought appears', 'You notice', 'Return to now'];
let shot = null, turn = 0; // the thought on the glass: { t, chased }
const panel = k => { [$('gsay').textContent, $('gtell').textContent] = SAY[k]; $('fire').disabled = k === 'here' || k === 'chased'; $('fire').textContent = k === 'passed' ? 'Fire another' : 'Fire a thought'; };
const steps = n => [...$('steps').children].forEach((e, i) => e.classList.toggle('on', i <= n));

async function film() {
  const cv = $('gc'), P = pane(cv, FRAG); if (!P) return flat(); const { gl, U, tex, paint } = P, sec = $('ithink'), stage = cv.parentElement;
  const img = new Image(); img.src = 'home/q/outside.webp'; await Promise.all([img.decode(), document.fonts.load(`40px ${HAND}`, 'Do')]);
  tex('view', img); tex('rough', grain(), { repeat: true }); const setAsk = tex('ask', blank(4, 4)), setChain = tex('chain', blank(4, 4)), setMine = tex('mine', blank(4, 4), { mip: false }), wc = blank(256, 256), wg = wc.getContext('2d'), setWipe = tex('wipe', wc, { mip: false });
  let w = 1, h = 1, tw, th, phone, shape = '';
  function resize(a, b) { w = a; h = b; phone = w < 761; const s = (w / h).toFixed(2); if (s === shape) return; shape = s; const m = phone ? 1500 : 1800; tw = w > h ? m : Math.round(m * w / h); th = w > h ? Math.round(m * h / w) : m;
    const L = ASK[phone ? 1 : 0], z = phone ? .215 : .235; setAsk(write(tw, th, L.map((s, i) => [s, phone ? .07 : .06 + i * .012, phone ? .20 + i * .135 : .335 + i * .255, z, -.03 + i * .012, i / L.length * .92, (i + .9) / L.length * .92])));
    let t = 0; const cut = CHAIN.map((_, i) => 1 / (1 + i * .28)), all = cut.reduce((x, y) => x + y); setChain(write(tw, th, CHAIN.map((s, i) => { const p = SPOT[phone ? 1 : 0][i], t0 = t / all * .96; t += cut[i]; return [s, p[0], p[1], p[2], p[3], t0, t / all * .96]; }))); }

  // a finger on the glass
  let px = 0, py = 0, had = false, inked = 0, moved = 0; const look = { x: 0, y: 0, tx: 0, ty: 0 }, box = { x: .5, y: .4, w: .3, h: .2 };
  const touch = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; look.tx = x - .5; look.ty = y - .5;
    if (had && (e.pointerType === 'mouse' || e.type === 'pointerdown' || e.pressure)) { const d = Math.hypot((x - px) * w, (y - py) * h); wg.strokeStyle = 'rgba(255,0,0,.9)'; wg.lineCap = 'round'; wg.save(); wg.scale(1, w / h); wg.lineWidth = 256 * 15 / w * (phone ? 1.5 : 1); wg.beginPath(); wg.moveTo(px * 256, py * 256 * h / w); wg.lineTo(x * 256 + .01, y * 256 * h / w); wg.stroke(); wg.restore(); inked = 3.5; if (shot && !shot.chased && shot.t > 1.9 && !e.target.closest?.('#gpanel')) { moved += d; if (moved > 90 || e.type === 'pointerdown') chase(); } }
    px = x; py = y; had = true; };
  stage.addEventListener('pointermove', touch, { passive: true }); stage.addEventListener('pointerdown', e => { if (e.target.closest('#gpanel')) return; had = true; touch(e); }, { passive: true }); stage.addEventListener('pointerleave', () => had = false);

  function fire(s) { moved = 0; const size = phone ? .135 : .15, x = phone ? .08 : .44, y = phone ? .27 : .34; shot = { t: 0, chased: 0, s }; setMine(write(tw, th, [[s, x, y, size, -.03, .02, .93]])); Object.assign(box, phone ? { x: .5, y: .25, w: .62, h: .13 } : { x: .68, y: .32, w: .36, h: .26 }); panel('here'); steps(0); }
  function chase() { shot.chased = shot.t; const p = phone ? [[.08, .27, .135], [.16, .36, .105], [.07, .44, .105], [.5, .50, .10]] : [[.44, .34, .15], [.50, .50, .10], [.42, .65, .105], [.66, .79, .10]]; setMine(write(tw, th, [[shot.s, ...p[0], -.03, 0, .02], ...AFTER.map((s, i) => [s, ...p[i + 1], [.03, -.03, .05][i], .1 + i * .27, .33 + i * .28])])); Object.assign(box, phone ? { x: .5, y: .35, w: .66, h: .24 } : { x: .68, y: .5, w: .40, h: .46 }); shot.t = 0; panel('chased'); steps(0); }
  $('gform').onsubmit = e => { e.preventDefault(); if (shot) return; const own = $('own').value.trim().slice(0, 34); $('own').value = ''; $('own').blur(); fire(own || OFFER[turn++ % OFFER.length]); };
  let warm = 0, said = -1;
  const LINES = [[1.15, 1.75, 'A thought turns up.'], [1.95, 3.0, 'You follow it.'], [3.2, 4.0, 'Now there are nine.'], [4.3, 5.2, 'Or you leave them alone.'], [5.75, 6.6, 'This was here the whole time.']];
  function draw(u, dt, T) {
    if (warm < 1) warm = Math.min(1, warm + dt / 2.6);
    const f = 1 - Math.exp(-dt * 2.2); look.x += (look.tx + Math.sin(T * .21) * .25 - look.x) * f; look.y += (look.ty - look.y) * f;
    if (inked > 0) { inked -= dt; wg.fillStyle = 'rgba(0,0,0,.022)'; wg.fillRect(0, 0, 256, 256); if (inked <= 0) { wg.fillStyle = '#000'; wg.fillRect(0, 0, 256, 256); } setWipe(wc); }
    const askLife = 1 - ease(span(u, .35, 1.1)), chainAt = Math.pow(span(u, 1.05, 3.5), .8) * 1.0, leave = span(u, 4.05, 5.1), chainLife = 1 - ease(leave), open = ease(span(u, 4.9, 5.75)), thick = ease(span(u, 1.2, 3.6)) * .12;
    let mineAt = 0, mineLife = 0, breath = 0;
    if (shot) { shot.t += dt; const t = shot.t, hold = shot.chased ? 5.6 : 4.2, out = shot.chased ? 9.6 : 8.4; mineAt = shot.chased ? .06 + .94 * span(t, .1, 3.2) : span(t, .5, 2.1); mineLife = 1 - ease(span(t, hold, out)); breath = (shot.chased ? 1 : ease(span(t, 0, .9))) * (1 - ease(span(t, hold + .6, out + .5))) * .97;
      if (t > 2.4 && !shot.chased) steps(1); if (t > out + .5) { const c = shot.chased; shot = null; steps(2); panel('passed'); if (c) $('gsay').textContent = 'And they went.'; } }
    const n = LINES.findIndex(l => u > l[0] - .02 && u < l[1] + .02); if (n >= 0 && n !== said) { said = n; $('gline').textContent = LINES[n][2]; } const lineOn = n < 0 ? 0 : ease(span(u, LINES[n][0], LINES[n][0] + .16)) * (1 - ease(span(u, LINES[n][1] - .16, LINES[n][1]))); $('gline').style.opacity = lineOn;
    const pan = ease(span(u, 6.75, 7.1)); $('gpanel').style.opacity = pan; $('gpanel').style.visibility = pan > .01 ? 'visible' : 'hidden';
    gl.uniform2f(U.res, cv.width, cv.height); gl.uniform2f(U.look, look.x, look.y); gl.uniform1f(U.T, T); gl.uniform1f(U.zoom, 1.34 + thick * .8 - open * .10 + span(u, 5.75, 8) * .05); gl.uniform1f(U.fog, (1 - open)); gl.uniform1f(U.askLife, askLife); gl.uniform1f(U.chainAt, chainAt); gl.uniform1f(U.chainLife, chainLife);
    gl.uniform1f(U.mineAt, mineAt); gl.uniform1f(U.mineLife, mineLife); gl.uniform1f(U.breath, breath); gl.uniform1f(U.drops, mix(.25, 1, open) * (1 - .55 * ease(span(u, 5.6, 6.4)))); gl.uniform1f(U.foot, Math.max(lineOn, pan)); gl.uniform1f(U.tall, phone ? 1 : 0); gl.uniform4f(U.patch_, box.x, box.y, box.w, box.h); paint();
  }
  window.__g = play({ section: sec, stage, cv, gl, end: 7.6, resize, draw, lost: flat });
}
function flat() { shot = null; panel('ready'); $('ithink').classList.add('flat'); $('gline').textContent = 'A thought turns up. You can leave it alone.'; $('gform').onsubmit = e => { e.preventDefault(); if (shot) return; shot = 1; const s = $('own').value.trim() || OFFER[turn++ % OFFER.length]; $('own').value = ''; $('gline').textContent = s; panel('here'); steps(0); setTimeout(() => steps(1), 2400); setTimeout(() => { $('gline').textContent = '\u00a0'; steps(2); panel('passed'); shot = null; }, 7000); }; }
$('steps').innerHTML = STEP.map(s => `<li>${s}</li>`).join(''); panel('ready');
if (calm) flat(); else new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); film().catch(x => { console.error(x); flat(); }); } }, { rootMargin: '250% 0px' }).observe($('ithink'));
