import { clamp, mix, ease, span, calm, pane, play } from './kit.js';
import { grain } from './paper.js';
const $ = i => document.getElementById(i);

/* daisy.webp: one stride in 72 pictures, 8 across. Twenty are Muybridge's (every third, then a gap); the rest are worked out between them. */
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D daisy,rough;uniform vec2 res;uniform float T,ph,dist,zoom,burn,wash,burn2,wash2,rush,tall,shade;uniform vec4 at_,more;
out vec4 o;
const vec2 G=vec2(8.,9.),A=vec2(3840.,3096.);
vec2 cell(float i){return vec2(mod(i,8.),floor(i/8.));}
float one(vec2 q,float i,float l){return 1.-textureLod(daisy,(cell(i)+clamp(q,.004,.996))/G,l).r;}
float fine(vec2 q,float i){ // a smoother enlargement than the graphics card's own
 vec2 p=clamp(q,.006,.994)*A/G-.5,f=fract(p),b=floor(p)+.5;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,m=(b+w2/w)/A,a=(b-1.)/A,z=(b+2.)/A,c=cell(i)/G;m+=c;a+=c;z+=c;
 #define S(x,y) textureLod(daisy,vec2(x,y),0.).r
 float s=S(m.x,a.y)*w.x*w0.y+S(a.x,m.y)*w0.x*w.y+S(m.x,m.y)*w.x*w.y+S(z.x,m.y)*w3.x*w.y+S(m.x,z.y)*w.x*w3.y,t=w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y;return 1.-s/t;}
float run(vec2 q,float t,float l){if(q.x<=0.||q.x>=1.||q.y<=0.||q.y>=1.)return 0.;float f=fract(t)*72.,i=floor(f),j=mod(i+1.,72.);f=smoothstep(.2,.8,f-i);if(l<.4)return mix(fine(q,i),fine(q,j),f);return mix(one(q,i,l),one(q,j,l),f);}
vec3 blue(float d){d=clamp(d,0.,1.);vec3 c=mix(vec3(.957,.932,.866),vec3(.66,.765,.80),smoothstep(0.,.32,d));c=mix(c,vec3(.235,.45,.625),smoothstep(.22,.62,d));return mix(c,vec3(.040,.145,.300),smoothstep(.50,.97,d));}
void main(){
 vec2 s=vec2(gl_FragCoord.x/res.x,1.-gl_FragCoord.y/res.y);float asp=res.x/res.y;vec2 px=s*vec2(asp,1.);
 // rinse: water runs down the print and takes the blue with it
 float ww=wash2>0.?wash2:wash,n0=texture(rough,vec2(px.x*.42,.3)).b,fr=ww*1.75-s.y-n0*.42-texture(rough,vec2(px.x*2.2,px.y*.12)).b*.10,edge=ww>0.&&ww<1.?exp(-fr*fr*70.):0.;
 float wetW=ww>0.&&ww<1.?smoothstep(-.02,.10,fr)*(1.-ww):0.;vec2 rip=(vec2(texture(rough,px*.9+vec2(0.,-T*.35)).b,texture(rough,px*.9+vec2(.4,-T*.5)).b)-.5)*(.05*wetW+.05*edge);
 vec2 w=(s+rip/vec2(asp,1.)-vec2(.5))*zoom+vec2(.5),id=floor(w),q=w-id;vec2 cp=q*vec2(asp,1.);float seed=id.x*.37+id.y*.61,lod=log2(max(zoom*A.y/G.y/(res.y*at_.w),1.));
 float t=ph+(id.x*3.+id.y*7.)/20.;
 // the horse
 vec2 size=vec2(at_.w*480./344./asp,at_.w),h=(q-at_.xy)/size+.5;h.y+=0.;
 float d=run(h,t,lod);
 // more hands on the reins: other moments printed over this one
 for(int i=0;i<4;i++){float g=i==0?more.x:i==1?more.y:i==2?more.z:more.w;if(g<=.001)continue;float k=float(i)+1.;vec2 off=vec2((mod(k,2.)<.5?-1.:1.)*(.035+.028*k),.012*sin(T*9.+k*2.))*g;float e=run(h+off,t+k*.19,.8);d=1.-(1.-d)*(1.-e*.62*g);}
 // the track, going by at the speed the hooves say it does
 float gy=at_.y+size.y*(334./344.-.5),y=(q.y-gy)/size.y,gx=(q.x/size.x+dist*1.146),sp=clamp(rush,0.,1.);
 if(y>-.02){float far=1./(1.+max(y,0.)*3.);float a=texture(rough,vec2(gx*.9*far*mix(.8,.5,sp),y*5.+.2)).r,b=texture(rough,vec2(gx*.35*far,y*1.8)).b;float e=y+(b-.5)*.02;d=max(d,smoothstep(-.006,.004,e)*(.20+.34*smoothstep(.42,.66,a)*smoothstep(.0,.05,y)+.34*exp(-max(e,0.)*70.)+.10*smoothstep(.1,.5,y)));}
 else{float l=abs(fract(gx*.77)-.5);d=max(d,.07*smoothstep(.006+.02*sp,.0,l)*(1.-sp*.5));}
 // light through the gaps: the sheet goes on exposing until it is all blue
 float cl=texture(rough,px*.33+.1).b*.7+texture(rough,px*1.1).b*.3;
 float b1=smoothstep(cl*.8,cl*.8+.5,burn*1.35)*(1.-(wash>0.?smoothstep(-.01,.05,fr):0.)),b2=smoothstep(cl*.8,cl*.8+.5,burn2*1.35)*(1.-(wash2>0.?smoothstep(-.01,.05,fr):0.));
 float b=max(b1,b2);if(shade>.001){vec2 e=(s-vec2(.0,mix(.30,.24,tall)))/vec2(mix(.50,1.25,tall),mix(.46,.30,tall));b=max(b,shade*(wash2>0.?1.-smoothstep(-.01,.05,fr):1.)*smoothstep(1.15,.35,length(e)+(cl-.5)*.9)*.94);}d=1.-(1.-d)*(1.-b*.97);
 // the coating was brushed on by hand, and it stops where the brush did
 float sx=texture(rough,vec2(cp.x*.23+seed,cp.y*3.2)).b,sy=texture(rough,vec2(cp.x*4.5+seed,cp.y*.2)).b;float dry=texture(rough,vec2(cp.x*.4+seed,cp.y*11.)).r,dr2=texture(rough,vec2(cp.x*11.,cp.y*.4+seed)).r;
 float top=.118+(sx-.5)*.09+(dry-.5)*.05,bot=.022+(sx-.5)*.05+(dry-.5)*.02,side=(.012+(sy-.5)*.03+(dr2-.5)*.012)/mix(asp,1.,tall)*1.2;
 float br=max(smoothstep(top+.012,top-.012,q.y),max(smoothstep(bot+.008,bot-.008,1.-q.y),max(smoothstep(side+.004,side-.004,q.x),smoothstep(side+.004,side-.004,1.-q.x))));d=max(d,br*(.86+.12*dry));
 // paper
 vec4 r=texture(rough,px*2.6);float tooth=r.r*.6+texture(rough,px*6.1).r*.4-.5,fib=r.g;d+=tooth*(.10+.34*d*(1.-d))+(texture(rough,px*.7).b-.5)*.05-fib*.05*d;
 d-=edge*.22*b+wetW*.03;vec3 c=blue(d);c*=1.+tooth*.05-fib*.03;c+=edge*vec3(.10,.13,.15)*.6;
 vec2 v=s-.5;c*=1.-dot(v,v)*.20;o=vec4(c,1.);
}`;

/* the four links and what each one says, both from the essay */
const LINK = [['Pride', '“I knew exactly what should have happened.”'], ['Self-will', '“I demand this outcome.”'], ['Self-centredness', '“Why is God punishing me?”'], ['Playing God', '“Creation refused to obey my order.”']];
const FULL = 6.4, COUNT = ['first', 'second', 'third'];
const put = (a, b) => { if ($('dsay').textContent !== a) { $('dsay').textContent = a; $('dtell').textContent = b; } };
let held = false, pull = 0, link = -1, rinse = 0, base = 0; // rinse runs 0 to 1 after letting go
function grab() { if (held) return; held = true; pull = rinse = 0; link = -1; $('reins').classList.add('on'); }
function letGo() {
  if (!held) return; held = false; rinse = 1e-4; base = pull; $('reins').classList.remove('on');
  if (link < 0) put('That was quick.', 'Hold on a little longer and see who turns up.');
  else if (link < 3) put('You let go.', `You’d got to ${LINK[link][0].toLowerCase()}, the ${COUNT[link]} of four. Daisy ran better the moment you stopped pulling.`);
  else put('You let go.', 'All four had hold of the reins, and there was no picture left. It came back when you stopped pulling.');
}
function tick(dt) { if (held) { pull = Math.min(1, pull + dt / FULL); const k = pull < .05 ? -1 : Math.min(3, Math.floor((pull - .05) / .235)); if (k !== link) { link = k; put(...LINK[k]); } } else if (rinse) { rinse = Math.min(1, rinse + dt / 2.1); if (rinse === 1) pull = rinse = base = 0; } }
const B = $('reins');
B.addEventListener('pointerdown', e => { if (e.button) return; B.setPointerCapture(e.pointerId); grab(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) B.addEventListener(n, letGo);
B.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); grab(); } }); B.addEventListener('keyup', letGo); B.addEventListener('contextmenu', e => e.preventDefault());
B.addEventListener('click', e => { if (e.detail === 0 && !held) { grab(); setTimeout(letGo, 3600); } }); // a screen reader's press has no length

async function film() {
  const cv = $('dc'), P = pane(cv, FRAG); if (!P) return flat(); const { gl, U, tex, paint } = P, sec = $('driver'), stage = cv.parentElement;
  const img = new Image(); img.src = 'home/q/daisy.webp'; await img.decode(); tex('daisy', img, { grey: true }); tex('rough', grain(), { repeat: true });
  let w = 1, h = 1, phone, hs, was = null, own = 0, speed = 0, dist = 0, quiet = 0, let_ = false, said = '', cx, cy;
  const resize = (a, b) => { w = a; h = b; phone = w < 761 || w < h * .9; hs = phone ? Math.min(.62, w * 1.13 / (480 / 344) / h) : Math.min(.88, w * .73 / (480 / 344) / h); };
  const say = (u, still) => u < 1.5 ? ['You are.', .98, 1.5] : u < 2.06 ? ['Stop, and Daisy stops.', 1.52, 2.06] : u < 3.2 ? [let_ ? 'Daisy didn’t.' : 'Now stop again.', 2.1, 3.2] : u < 4.42 ? ['Daisy was running long before you got here.', 3.5, 4.42] : u < 5.25 ? ['And still, something grabs the reins.', 4.48, 5.25] : ['The one it’s all for isn’t in the picture.', 7.2, 8.05];
  function draw(u, dt, T) {
    if (was === null) was = u; const moved = Math.abs(u - was); quiet = moved > .0012 ? 0 : quiet + dt; tick(dt);
    // to begin with the scroll is the only thing moving the horse; then the horse goes on without it
    if (u < 2.06) let_ = false; else if (!let_ && (quiet > .45 || u > 2.9)) let_ = true;
    const want = let_ ? 1.12 + (held ? pull * .95 : 0) : 0; speed += (want - speed) * (1 - Math.exp(-dt * 3)); own += speed * dt; was = u;
    const hand = Math.min(u, 3) * 1.55; dist = own + hand; const vel = speed + (dt ? moved * 1.55 / dt : 0);
    const back = ease(span(u, 3.15, 3.95)), zoom = u > 5.3 ? 1 : mix(1, phone ? 4.2 : 5, back) + span(u, 3.9, 5.2) * .5;
    const burn = u > 5.25 ? 1 : span(u, 4.5, 5.25), wash = span(u, 6.5, 7.15), room = ease(span(u, 8.05, 8.45));
    cx = phone ? .5 : mix(.615, .675, room); cy = phone ? mix(.60, .585, room) : .545; const s = hs * (phone ? 1 : mix(1, .86, room)); if (!phone) cy = mix(.545, .60, room);
    const p = held ? pull : 0, fade = held ? 1 : Math.pow(1 - clamp(rinse * 2.4), 2), g = k => clamp((( held ? pull : base) - (.05 + k * .2)) / .16) * (rinse || held ? fade : 0), scroll = u > 5.3 ? 0 : span(u, 4.45, 5.1);
    gl.uniform2f(U.res, cv.width, cv.height); gl.uniform1f(U.T, T); gl.uniform1f(U.ph, dist); gl.uniform1f(U.dist, dist); gl.uniform1f(U.zoom, zoom); gl.uniform1f(U.burn, burn); gl.uniform1f(U.wash, wash); gl.uniform1f(U.burn2, Math.pow(held ? p : base, 1.7)); gl.uniform1f(U.wash2, rinse); gl.uniform1f(U.rush, vel / 1.6); gl.uniform1f(U.tall, phone ? 1 : 0); gl.uniform1f(U.shade, u > 8 ? ease(span(held ? pull : base, .36, .5)) : u > 5.3 ? 0 : ease(span(u, 3.3, 3.75)));
    gl.uniform4f(U.at_, cx, cy, 0, s); gl.uniform4f(U.more, Math.max(g(0), scroll), Math.max(g(1), clamp(scroll * 2 - .5)), Math.max(g(2), clamp(scroll * 2 - 1)), g(3)); paint();
    const q = 1 - ease(span(u, .5, .85)); $('who').style.opacity = q; $('who').style.visibility = q > .01 ? 'visible' : 'hidden';
    const [t, a, b] = say(u), key = t; if (key !== said) { said = key; $('dline').textContent = t; } const deep = u > 3.2 && u < 5.6; $('dline').style.color = deep ? '#f7f2e2' : ''; $('dline').style.textShadow = deep ? '0 0 26px #0b2850,0 0 60px #0b2850' : ''; $('dline').style.opacity = ease(span(u, a, a + .1)) * (1 - ease(span(u, b - .1, b)));
    const v = ease(span(u, 5.35, 5.6)) * (1 - ease(span(u, 6.42, 6.62))); $('verse').style.opacity = v; $('verse').style.visibility = v > .01 ? 'visible' : 'hidden'; [...$('verse').querySelectorAll('span')].forEach((e, i) => e.style.opacity = .16 + .84 * ease(span(u, 5.42 + i * .14, 5.6 + i * .14)));
    const l = ease(span(u, 7.25, 7.4)) * (1 - ease(span(u, 7.95, 8.1))); $('parts').style.opacity = l; if (l > 0) { const S = phone ? [[.27, .375, -1, .12], [.735, .335, -1, .33], [.565, .115, 0, .08]] : [[.925, .435, 1, .17], [.735, .335, -1, .24], [.565, .115, 0, .10]]; [...$('parts').children].forEach((e, i) => { const [x, y, up, len] = S[i], X = (cx + (x - .5) * hs * h * 480 / 344 / w) * w, Y = (cy + (y - .5) * hs) * h, L = len * hs * h; e.className = up > 0 ? 'up' : up ? '' : 'side'; e.style.setProperty('--l', L + 'px'); e.style.transform = up ? `translate(${X}px,${up > 0 ? Y + L + 7 : Y - L - e.offsetHeight - 7}px) translateX(-50%)` : `translate(${X - L - 8}px,${Y}px) translate(-100%,-50%)`; }); }
    const o = ease(span(u, 8.35, 8.6)); $('dpanel').style.opacity = o; $('dpanel').style.visibility = o > .01 ? 'visible' : 'hidden'; $('dpanel').classList.toggle('deep', held ? pull > .43 : rinse > 0 && rinse < .33 && base > .43); if (held && o < .5) letGo();
  }
  window.__d = play({ section: sec, stage, cv, gl, end: 9, resize, draw, lost: flat });
}
function flat() { $('driver').classList.add('flat'); $('dline').textContent = 'Daisy was running long before you got here.'; let last = 0; const step = n => { tick(last ? Math.min(.1, (n - last) / 1000) : 0); last = n; if (held || rinse) requestAnimationFrame(step); else last = 0; }; B.addEventListener('pointerdown', () => requestAnimationFrame(step)); B.addEventListener('keydown', () => requestAnimationFrame(step)); B.addEventListener('click', () => requestAnimationFrame(step)); }
const under = new Set(), top = new IntersectionObserver(e => { for (const x of e) under[x.isIntersecting ? 'add' : 'delete'](x.target); document.documentElement.classList.toggle('blue', under.size > 0); }, { rootMargin: '-2px 0px -94% 0px' }); top.observe($('driver')); top.observe($('answer3'));
if (calm) flat(); else new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); film().catch(x => { console.error(x); flat(); }); } }, { rootMargin: '250% 0px' }).observe($('driver'));
