import { clamp, mix, ease, span, rnd, calm, pane, play } from './kit.js';
import { grain } from './paper.js';
const $ = i => document.getElementById(i);

/* Twelve real photographs of one pothole (twelve.webp, 4 across), and where the corners of each fall on the road, in units of about a metre and a half with the
   hole at 0,0. Both the match and the positions were worked out from the stones in the pictures. road.webp is the same road from straight above, put together from them. */
const ROAD = [[-.3393,-.3631,.3075,-.416,.2293,.0666,-.2108,.0823],[-.1593,-.3744,.4684,-.1785,.1979,.2212,-.2157,.0761],[-.3806,.255,-.2741,-.3564,.1277,-.1368,.0365,.306],[.3235,.3523,-.3079,.2722,-.2061,-.1541,.2443,-.1442],[-.3809,-.2321,.1803,-.5945,.2886,-.0873,-.1059,.1398],[.0118,-.4934,.4688,-.0003,.0265,.1932,-.2675,-.129],[-.2321,.5128,-.4082,-.0955,.0185,-.1847,.1495,.2646],[-.2562,-.2741,.4008,-.2349,.2694,.2261,-.1739,.185],[-.2534,.4541,-.3936,-.1625,.0434,-.2029,.1474,.2531],[-.4643,.0215,-.1036,-.512,.1998,-.137,-.0722,.2281],[.0261,-.4064,.5079,.0783,.0774,.298,-.2302,-.0198],[-.5301,-.0003,-.0899,-.4578,.1634,-.047,-.1608,.258]];
const INK = ['#ff6a50', '#ffc425', '#46bdf5', '#c7ef6a', '#ffffff', '#ff7fb2'], N = 12;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D road,tarmac,wall,words,rough;uniform vec2 res;uniform float T,dim,sun,shade,tall,box,cut,fill,wash;uniform mat3 M,Q[12];uniform vec3 ph[12];uniform vec4 qa[12],qb[12],sheet;
out vec4 o;
const vec3 INK[6]=vec3[6](${INK.map(h => `vec3(${rgb(h).map(x => x.toFixed(3))})`)});
float seg(vec2 p,vec2 a,vec2 b,out float t){vec2 e=b-a,d=p-a;t=clamp(dot(d,e)/dot(e,e),0.,1.);return length(d-e*t);}
// a line from a can of marker paint: solid in the middle, dusty at the edge
float spray(float d,float w,vec2 g,float l){if(d>w*3.4)return 0.;float n=g.x-.5,s=g.y;float a=smoothstep(w*1.25,w*.45,d+n*w*.9);a=max(a,smoothstep(w*3.4,w,d)*smoothstep(.62,.80,s)*.75);return a*smoothstep(.02,.26,l+.08);}
void main(){
 vec2 s=vec2(gl_FragCoord.x/res.x,1.-gl_FragCoord.y/res.y);vec3 g=M*vec3(s,1.);vec2 p=g.xy/g.z,gx=dFdx(p),gy=dFdy(p);
 // the road
 vec2 r=p/1.6+.5;float near=smoothstep(.5,.43,max(abs(r.x-.5),abs(r.y-.5)));
 vec2 q=p*mat2(.80,-.60,.60,.80);vec3 a=vec3(0.);
 float big=texture(rough,p*.21).b,mid=texture(rough,p*.55+.3).b;if(near<1.)a=mix(textureGrad(tarmac,(p+.8)*2.,gx*2.,gy*2.).rgb,textureGrad(tarmac,q*1.7+.37,gx*1.7,gy*1.7).rgb,smoothstep(.42,.58,mid));if(near>0.)a=mix(a,textureGrad(road,r,gx/1.6,gy/1.6).rgb,near);
 float l=dot(a,vec3(.3,.45,.25));a=(a-.5)*1.22+.5;float pt=0.;vec3 c=a*vec3(.90,.94,1.)*mix(.74,1.06,smoothstep(.3,.7,big*.6+mid*.4));
 // road-marking paint, worn where the stones stand up
 vec2 w=(p-sheet.xy)/sheet.zw;if(w.x>0.&&w.x<1.&&w.y>0.&&w.y<1.){float k=textureGrad(words,w,gx/sheet.zw,gy/sheet.zw).r,old=texture(rough,p*.8+.6).b*.7+texture(rough,p*3.7).b*.3;k*=smoothstep(.05,.30,l+.06-smoothstep(.56,.78,old)*.38);c=mix(c,vec3(.97,.96,.91)*(.60+.62*l),k*.97);pt=k;}
 {float x=min(abs(p.x-sheet.x+.30),abs(p.x-sheet.x+.17)),k=smoothstep(.034,.026,x)*smoothstep(.05,.32,l+.08-smoothstep(.55,.75,big)*.3);c=mix(c,vec3(1.,.77,.06)*(.52+.68*l),k*.96);}
 // the repair: cut square, filled, sealed
 if(cut>0.&&max(abs(p.x),abs(p.y))<.12){vec2 e=abs(p-vec2(.002,.004))-vec2(.093,.086);float d=max(e.x,e.y),in_=smoothstep(.0015,-.0015,d)*cut;vec3 pit=vec3(.05,.052,.058)*(.6+l)*mix(.45,1.25,smoothstep(0.,.05,min(p.x+.091,p.y+.082)));
  float l2=dot(textureGrad(tarmac,q*3.3,gx*3.3,gy*3.3).rgb,vec3(.333)),up=smoothstep(0.,.25,fill*1.45-textureLod(rough,p*2.3,0.).b*.9+.1);vec3 fresh=vec3(.205,.212,.232)*(.10+1.75*l2)+vec3(.30,.29,.27)*smoothstep(.60,.92,l2);
  c=mix(c,mix(pit,fresh,up),in_);float rim=smoothstep(.0085,.005,abs(d-.001)+ (textureLod(rough,p*5.,0.).b-.5)*.006)*smoothstep(.55,1.,fill);c=mix(c,vec3(.055,.057,.064)+vec3(.34)*smoothstep(.62,.85,l),rim*.93);}
 // sun through leaves
 float leaf=texture(rough,p*.36+vec2(T*.005,-T*.003)).b*.62+texture(rough,p*1.05-vec2(T*.008,T*.002)).b*.38;float lit=smoothstep(.40,.56,leaf);
 vec2 z0=vec2(s.x-.36,s.y-.27);float under=mix(z0.x,z0.y,tall)*2.6+(texture(rough,p*.5+vec2(T*.006,0.)).b-.5)*1.5+(texture(rough,p*1.6-vec2(0.,T*.006)).b-.5)*.5;lit=mix(1.-(1.-lit)*sun,min(1.-(1.-lit)*.35,smoothstep(-.10,.16,under)),shade);
 c*=mix(mix(vec3(.40,.47,.60),vec3(.62,.67,.76),pt),vec3(1.24,1.17,1.05),lit);
 // where each photograph was taken from, sprayed on
 vec2 dust=vec2(textureLod(rough,p*3.1,0.).b,texture(rough,p*9.).r);
 if(wash>0.)for(int i=0;i<12;i++){float k=ph[i].z;if(k<=0.)continue;vec4 lo=min(qa[i],qb[i]),hi=max(qa[i],qb[i]);if(any(lessThan(p,min(lo.xy,lo.zw)-.03))||any(greaterThan(p,max(hi.xy,hi.zw)+.03)))continue;float t,d=9.;vec2 A=qa[i].xy,B=qa[i].zw,C=qb[i].xy,D=qb[i].zw;k*=4.;float e=seg(p,A,B,t);if(t<k)d=min(d,e);e=seg(p,B,C,t);if(k>1.&&t<k-1.)d=min(d,e);e=seg(p,C,D,t);if(k>2.&&t<k-2.)d=min(d,e);e=seg(p,D,A,t);if(k>3.&&t<k-3.)d=min(d,e);c=mix(c,INK[i%6]*(.50+.72*l),spray(d,.0085,dust,l)*wash);}
 if(box>0.&&max(abs(p.x),abs(p.y))<.18){vec2 h=vec2(.128,.121),z=p+(vec2(textureLod(rough,p*.9,0.).b,textureLod(rough,p*.9+.5,0.).b)-.5)*.012;float t,d=9.,k=box*4.;vec2 A=-h,B=vec2(h.x,-h.y),C=h,D=vec2(-h.x,h.y);float e=seg(z,A,B,t);if(t<k)d=min(d,e);e=seg(z,B,C,t);if(k>1.&&t<k-1.)d=min(d,e);e=seg(z,C,D,t);if(k>2.&&t<k-2.)d=min(d,e);e=seg(z,D,A,t);if(k>3.&&t<k-3.)d=min(d,e);c=mix(c,INK[3]*(.52+.74*l),spray(d,.0095,dust,l));}
 c*=dim;
 // the photographs, nearest first
 vec3 top=vec3(0.);float A=0.;
 for(int i=11;i>=0;i--){if(ph[i].x<=0.)continue;vec3 u=Q[i]*vec3(s,1.);vec2 v=u.xy/u.z,vx=dFdx(v),vy=dFdy(v);if(u.z<=0.||A>.995||max(abs(v.x-.5),abs(v.y-.5))>.9)continue;
  vec2 f=max(abs(vx)+abs(vy),vec2(1e-5)),e=min(v,1.-v)/f;float in_=max(abs(v.x-.5),abs(v.y-.5))<.52?clamp(min(e.x,e.y)+.5,0.,1.)*ph[i].x:0.;
  if(in_>0.){vec2 cell=vec2(float(i%4),float(i/4)),G=vec2(4.,3.);vec3 k=textureGrad(wall,(cell+clamp(v,.003,.997))/G,vx/G,vy/G).rgb;k=(k-.5)*1.10+.5;vec2 bd=min(v,1.-v)*vec2(1.5,1.);k=mix(INK[i%6],k,smoothstep(0.,1.,(min(bd.x,bd.y)-.017)/max(f.y,1e-4)));top+=(1.-A)*in_*k;A+=(1.-A)*in_;}
  vec2 d=max(abs(v-.5-vec2(.012,.022)*(1.+2.*ph[i].y))-.5,0.)*vec2(1.5,1.);A+=(1.-A)*.50*ph[i].x*exp(-length(d)*mix(26.,12.,ph[i].y));}
 c=top+c*(1.-A);vec2 v=s-.5;c*=1.-dot(v,v)*.30;o=vec4(clamp(c,0.,1.),1.);
}`;

/* corners of a square to four points, as a matrix; then turned round, so a point on screen says where it is in the photograph */
function square([x0, y0, x1, y1, x2, y2, x3, y3]) {
  const a = x1 - x2, b = x3 - x2, c = y1 - y2, d = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, k = a * d - b * c, g = (sx * d - b * sy) / k, h = (a * sy - sx * c) / k;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
}
function inv([a, b, c, d, e, f, g, h, i]) { const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, k = a * A + b * B + c * C; return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(x => x / k); }
const at = (m, x, y) => { const w = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w]; };
/* a camera over the road: how high, how tilted, and which spot on the road sits where on screen */
function camera(H, tilt, [px, py], [sx, sy], asp) {
  const t = .46, S = Math.sin(tilt), C = Math.cos(tilt), nx = (2 * sx - 1) * asp * t, ny = (2 * sy - 1) * t, k = C + ny * S, cx = px - H * nx / k, cy = py - H * (ny * C - S) / k, w1 = 2 * t * S, w2 = C - t * S;
  return [2 * asp * t * H, cx * w1, cx * w2 - asp * t * H, 0, 2 * t * H * C + cy * w1, cy * w2 - H * (S + t * C), 0, w1, w2];
}
/* the question in tall road lettering */
function words(lines, tallness) {
  const c = document.createElement('canvas'), W = 2048, g = c.getContext('2d'), font = n => `800 ${n}px Overpass`; g.font = font(100); const wide = Math.max(...lines.map(l => g.measureText(l).width)), size = 100 * W / wide * .985, cap = size * .70 * tallness, gap = cap * .30;
  c.width = W; c.height = Math.round(lines.length * cap + (lines.length - 1) * gap + 8); g.fillStyle = '#000'; g.fillRect(0, 0, W, c.height); g.fillStyle = '#fff'; g.font = font(size);
  lines.forEach((l, i) => { g.save(); g.translate(-size * .04, cap * (i + 1) + gap * i + 3); g.scale(1, tallness); g.fillText(l, 0, 0); g.restore(); }); return c;
}

/* sorting: photograph 1 is the job, 2 4 6 are the same hole, 3 and 5 are the one the crew has just mended */
const SAME = [1, 3, 5], picked = new Set(); let sent = false;
// how each photograph of this hole has to turn to lie over the first, measured from the stones, and how far down the picture its hole is
const TURN = [[0, .681, [1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0]], [1, .502, [0.0182, 2.3386, -0.4818, -1.2114, -0.093, 1.6081, 0.3589, 0.4443, 1.0]], [3, .561, [-0.3802, -1.0051, 1.2991, 0.8078, -0.1436, 0.4181, -0.2107, 0.3476, 1.0]], [5, .553, [-1.3567, 0.238, 1.2192, 0.1935, -0.9586, 1.3455, -0.0216, 0.6362, 1.0]]];
function turn(on) {
  for (const [k, oy, m] of TURN) { const e = document.querySelectorAll('#sort i')[k]; if (!on) { e.style.transform = ''; continue; }
    const W = e.offsetWidth, z = 1.72, S = [z, 0, .56 - z * .5, 0, z, .305 - z * .681 - .5 / 1.18, 0, 0, 1], [a, b, c, d, f, g, h, i, j] = mul([1, 0, -.5, 0, 1, -oy, 0, 0, 1], mul(mul(S, m), [1, 0, .5, 0, 1, oy, 0, 0, 1])).map((x, n, M) => x / M[8]);
    e.style.transform = `matrix3d(${[a, d, 0, h / W, b, f, 0, i / W, 0, 0, 1, 0, c * W, g * W, 0, j].map(x => +x.toFixed(7))})`; }
}
const mul = (a, b) => a.map((_, n) => { const r = n / 3 | 0, c = n % 3; return a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6]; });
const count = ['', 'one', 'two', 'three', 'four', 'five'];
function send() {
  const desk = $('desk'), tiles = [...desk.querySelectorAll('#sort button')];
  if (sent) { sent = false; turn(false); picked.clear(); desk.classList.remove('sent'); tiles.forEach(b => { b.disabled = false; b.setAttribute('aria-pressed', 'false'); b.className = ''; b.querySelector('b').textContent = ''; }); $('vsay').textContent = 'Now you’re on the desk.'; $('vtell').textContent = 'Five more photos came in. Pick the ones that show this same hole.'; $('send').textContent = 'Send one crew'; return; }
  sent = true; turn(true); desk.classList.add('sent'); const wrong = [...picked].filter(i => !SAME.includes(i)).length, left = SAME.filter(i => !picked.has(i)).length;
  tiles.forEach((b, k) => { const i = k + 1, same = SAME.includes(i), on = picked.has(i); b.disabled = true; b.className = same ? 'same' : ''; b.querySelector('b').textContent = same ? (on ? 'Same hole' : 'Left out') : on ? 'A different hole' : 'Still open'; b.classList.toggle('bad', same !== on); });
  $('vsay').textContent = wrong ? 'One hole just got lost.' : left ? 'Someone will drive there twice.' : 'One crew, one visit.';
  $('vtell').textContent = wrong ? `${wrong > 1 ? 'Two of those photos show' : 'One of those photos shows'} a different hole. Its report is closed now, and nobody’s coming.` : left ? `You left out ${count[left]}. Turned the same way, they all have the pale stone in the same place.` : 'Four reports, closed together. Turned the same way, they all have the pale stone in the same place.';
  $('send').textContent = 'Try again';
}
$('send').addEventListener('click', send);
document.querySelectorAll('#sort button').forEach((b, k) => b.addEventListener('click', () => { const i = k + 1, on = !picked.has(i); picked[on ? 'add' : 'delete'](i); b.setAttribute('aria-pressed', on); }));

async function film() {
  const cv = $('vc'), P = pane(cv, FRAG); if (!P) return flat(); const { gl, U, tex, paint } = P, sec = $('civic'), stage = cv.parentElement;
  const load = async f => { const i = new Image(); i.src = `home/q/${f}.webp`; await i.decode(); return i; }, [road, tar, twelve] = await Promise.all(['road', 'tarmac', 'twelve'].map(load)); await document.fonts.load('800 100px Overpass', 'WHY');
  tex('road', road); tex('tarmac', tar, { repeat: true }); tex('wall', twelve); tex('rough', grain(), { repeat: true }); const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  gl.uniform4fv(U['qa[0]'], ROAD.flatMap(r => r.slice(0, 4))); gl.uniform4fv(U['qb[0]'], ROAD.flatMap(r => r.slice(4)));
  let w = 1, h = 1, asp = 1, phone = null, setWords, sheet, slots, said = '', state = ''; const caps = [...$('caps').children], ql = new Float32Array(108), pl = new Float32Array(36);
  const resize = (a, b) => {
    w = a; h = b; asp = w / h; const was = phone; phone = w < 761 || asp < .9;
    if (was !== phone) { const c = words(phone ? ['WHY DOES', 'ONE', 'POTHOLE', 'NEED', 'TWELVE', 'REPORTS?'] : ['WHY DOES ONE', 'POTHOLE NEED', 'TWELVE REPORTS?'], phone ? 1.62 : 1.42); if (setWords) setWords(c); else setWords = tex('words', c); if (aniso) for (const u of [1, 4]) { gl.activeTexture(gl.TEXTURE0 + u); gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); } const W = phone ? 1.24 : 3.05; sheet = [-W / 2, 1.25, W, W * c.height / c.width]; }
    // the queue: four across, or three on a phone
    const g = Math.max(w * .04, 20), n = phone ? 3 : 4, m = N / n, gap = phone ? 10 : 18, note = phone ? 0 : 38, x0 = phone ? g : w * .335, y0 = phone ? h * .335 : h * .125, W = w - g - x0, H = (phone ? h * .87 : h * .945) - y0, pw = Math.min((W - gap * (n - 1)) / n, ((H - gap * (m - 1)) / m - note) * 1.5), ph = pw / 1.5, ox = w - g - (pw * n + gap * (n - 1)), oy = y0 + Math.max(0, (H - (ph + note) * m - gap * (m - 1)) / 2);
    slots = Array.from({ length: N }, (_, i) => [ox + (i % n) * (pw + gap) + pw / 2, oy + Math.floor(i / n) * (ph + note + gap) + ph / 2, pw, ph]);
    caps.forEach((e, i) => { const s = slots[i]; e.style.width = s[2] + 'px'; e.style.transform = `translate(${s[0] - s[2] / 2}px,${s[1] + s[3] / 2 + 7}px)`; });
  };
  const LINES = [[1.62, 2.12, 'Somebody sees it, and sends a photo.'], [2.16, 3.0, 'Then somebody else does.'], [3.05, 4.02, 'In the queue, they look like twelve holes.'], [4.12, 5.42, 'CivicFlow puts each one back where it was taken.'], [5.48, 6.4, 'Twelve photographs. One hole.'], [6.46, 7.1, 'So it’s one job, and one crew.'], [7.16, 7.8, 'Mended once. Closed once.']];
  function draw(u, dt, T) {
    // forward over the lettering, then down to look at the hole
    const go = ease(span(u, .15, 1.6)), out = ease(span(u, 1.95, 2.6)), close = ease(span(u, 6.35, 6.85)), last = ease(span(u, 7.75, 8.25)), H0 = phone ? 1.56 / asp : 1.78 * Math.max(1, 1.78 / asp), near = phone ? 1.0 : .66, wide = phone ? 1.2 / asp : 1.32;
    const H = mix(mix(mix(H0, near, go), wide, out), phone ? 1.05 : .70, close) * (1 + last * .25), tilt = mix(.56, 0, ease(span(u, .5, 1.62))) + .0, spot = [0, mix(sheet[1] + sheet[3] * .5, 0, go)], scr = [mix(.5, phone ? .5 : .665, go), mix(phone ? .50 : .455, phone ? .60 : .53, go)];
    const M = camera(H, tilt, spot, scr, asp), m1 = inv(M); gl.uniformMatrix3fv(U.M, true, M);
    for (let i = 0; i < N; i++) {
      const up = 1.72 + (i ? .36 + (i - 1) * .078 : 0), rise = ease(span(u, up + .1, up + .1 + (i ? .42 : .5))), back = ease(span(u, 4.12 + i * .095, 4.12 + i * .095 + .5)), k = rise * (1 - back), gone = ease(span(u, 5.62 + (N - 1 - i) * .024, 5.82 + (N - 1 - i) * .024)), a = clamp((u - up) / .04) * (1 - gone);
      const R = ROAD[i], q = []; for (let j = 0; j < 8; j += 2) { const [x, y] = at(m1, R[j], R[j + 1]); q.push(x * w, y * h); }
      // between road and wall: move, turn and grow separately, so nothing folds over on the way
      const cx = (q[0] + q[2] + q[4] + q[6]) / 4, cy = (q[1] + q[3] + q[5] + q[7]) / 4, ex = q[2] + q[4] - q[0] - q[6], ey = q[3] + q[5] - q[1] - q[7], an = Math.atan2(ey, ex), wd = Math.hypot(ex, ey) / 2, s = slots[i], L = Math.sin(k * Math.PI) * .10, size = Math.exp(mix(Math.log(wd), Math.log(s[2]), k)) * (1 + L), g = an * (1 - k), X = mix(cx, s[0], k), Y = mix(cy, s[1], k) - L * h * .4, co = Math.cos(-an) / wd, si = Math.sin(-an) / wd, CO = Math.cos(g) * size, SI = Math.sin(g) * size, F = [-.5, -1 / 3, .5, -1 / 3, .5, 1 / 3, -.5, 1 / 3], z = [];
      for (let j = 0; j < 8; j += 2) { const x = q[j] - cx, y = q[j + 1] - cy, a1 = mix(x * co - y * si, F[j], k), b1 = mix(x * si + y * co, F[j + 1], k); z.push((X + a1 * CO - b1 * SI) / w, (Y + a1 * SI + b1 * CO) / h); }
      const Z = inv(square(z)), zw = Z[6] * X / w + Z[7] * Y / h + Z[8]; for (let j = 0; j < 9; j++) ql[i * 9 + (j % 3) * 3 + (j / 3 | 0)] = Z[j] / zw; pl[i * 3] = a; pl[i * 3 + 1] = Math.max(k * .5, L * 9); pl[i * 3 + 2] = span(u, 4.5 + i * .095, 4.95 + i * .095);
      caps[i].style.opacity = phone ? 0 : ease(span(u, 3.0 + i * .014, 3.14 + i * .014)) * (1 - ease(span(u, 4.02 + i * .03, 4.12 + i * .03)));
    }
    gl.uniformMatrix3fv(U['Q[0]'], false, ql); gl.uniform3fv(U['ph[0]'], pl); gl.uniform2f(U.res, cv.width, cv.height); gl.uniform1f(U.T, T); gl.uniform4fv(U.sheet, sheet);
    const queue = ease(span(u, 1.95, 2.6)) * (1 - ease(span(u, 4.1, 4.9))); gl.uniform1f(U.dim, mix(mix(1, .42, queue), .36, last)); gl.uniform1f(U.sun, .8); gl.uniform1f(U.shade, ease(span(u, .95, 1.6)) * (1 - last)); gl.uniform1f(U.tall, phone ? 1 : 0); gl.uniform1f(U.wash, 1 - ease(span(u, 6.36, 6.62)));
    gl.uniform1f(U.box, span(u, 6.42, 6.74)); gl.uniform1f(U.cut, ease(span(u, 6.98, 7.08))); gl.uniform1f(U.fill, span(u, 7.1, 7.5)); paint();
    const L = LINES.find(([a, b]) => u >= a && u < b); if (L) { if (L[2] !== said) $('vline').textContent = said = L[2]; $('vline').style.opacity = ease(span(u, L[0], L[0] + .1)) * (1 - ease(span(u, L[1] - .1, L[1]))); } else $('vline').style.opacity = 0;
    const j = ease(span(u, 6.54, 6.7)) * (1 - ease(span(u, 7.72, 7.85))), st = u < 6.96 ? 'Batch route' : u < 7.46 ? 'Dispatched' : 'Verified close'; $('job').style.opacity = j; $('job').style.visibility = j > .01 ? 'visible' : 'hidden'; if (st !== state) { state = st; $('job').querySelector('em').textContent = st; $('job').dataset.s = st[0]; }
    const o = ease(span(u, 7.95, 8.2)); $('desk').style.opacity = o; $('desk').style.visibility = o > .01 ? 'visible' : 'hidden';
  }
  window.__v = play({ section: sec, stage, cv, gl, end: 8.6, resize, draw, lost: flat });
}
function flat() { $('civic').classList.add('flat'); $('vline').textContent = 'Twelve photographs. One hole.'; }
if (calm) flat(); else new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); film().catch(x => { console.error(x); flat(); }); } }, { rootMargin: '250% 0px' }).observe($('civic'));
