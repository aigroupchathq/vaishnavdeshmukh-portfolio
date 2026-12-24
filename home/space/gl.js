import * as THREE from 'three';

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
export const rnd = i => { const q = Math.sin(i * 91.17 + 7.3) * 47453.21; return q - Math.floor(q); };

export const NOISE = /* glsl */`
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);
return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*noise(p);p=p*2.03+17.1;a*=.5;}return s;}
float fbm3(vec3 p){return noise(p)*.52+noise(p*2.03+17.1)*.3+noise(p*4.2+31.)*.18;}
float ridge(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*(1.-abs(noise(p)*2.-1.));p=p*2.07+9.7;a*=.5;}return s;}
`;
/* thin ring bands, shared by the rings themselves and the shadow they throw */
export const RING = /* glsl */`
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h13(vec3(i,3.1,7.7)),h13(vec3(i+1.,3.1,7.7)),f);}
float ringD(float x){if(x<0.||x>1.)return 0.;float d=.42+.58*n1(x*13.+2.);d*=.55+.45*n1(x*71.);d*=.72+.28*n1(x*390.);
d*=smoothstep(.0,.008,abs(x-.63)-.017)*.94+.06;d*=smoothstep(.0,.003,abs(x-.9)-.004);return d*smoothstep(0.,.16,x)*smoothstep(1.,.985,x);}
`;

/* Paint a surface once on the graphics card, then reuse it as an ordinary texture. Colour is stored as its square root. */
export function bake(renderer, w, h, main, uniforms = {}) {
  const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, anisotropy: 8 });
  const mat = new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 vUv;${NOISE}
vec3 dirOf(vec2 u){float t=(1.-u.y)*3.14159265,p=u.x*6.2831853;return vec3(-cos(p)*sin(t),cos(t),sin(p)*sin(t));}
${main}` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), sc = new THREE.Scene(); quad.frustumCulled = false; sc.add(quad);
  renderer.setRenderTarget(rt); renderer.render(sc, new THREE.Camera()); renderer.setRenderTarget(null); mat.dispose(); quad.geometry.dispose(); return rt.texture;
}

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', { willReadFrequently: true }), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* A smooth skin through a row of superellipse sections: {z, w, h, y, e, x}. Used for every curved part of the ship. */
export function loft(secs, steps = 40, seg = 40) {
  const at = (k, i) => secs[clamp(i, 0, secs.length - 1)][k] ?? (k === 'e' ? 2.4 : 0);
  const cr = (k, t) => { const i = Math.min(secs.length - 2, Math.floor(t)), f = t - i, a = at(k, i - 1), b = at(k, i), c = at(k, i + 1), d = at(k, i + 2); return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
  const p = [], uv = [], ix = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps * (secs.length - 1), w = Math.max(.002, cr('w', t)), h = Math.max(.002, cr('h', t)), e = 2 / cr('e', t), y = cr('y', t), z = cr('z', t), x = cr('x', t);
    for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a); p.push(x + w * Math.sign(c) * Math.abs(c) ** e, y + h * Math.sign(s) * Math.abs(s) ** e, z); uv.push(j / seg, i / steps); if (i < steps && j < seg) { const q = i * (seg + 1) + j; ix.push(q, q + 1, q + seg + 1, q + 1, q + seg + 2, q + seg + 1); } }
  }
  return finish(p, uv, ix);
}
/* An aerofoil between two ends: [x, y, z, chord], thickness, and downforce camber */
export function wing(a, b, thick = .1, camber = .12, n = 14, N = 12) {
  const p = [], uv = [], ix = [], prof = [];
  for (let i = 0; i <= n; i++) { const x = (1 - Math.cos(i / n * Math.PI)) / 2; prof.push([x, 1]); } for (let i = n - 1; i > 0; i--) { const x = (1 - Math.cos(i / n * Math.PI)) / 2; prof.push([x, -1]); } prof.push(prof[0]);
  const M = prof.length;
  for (let k = 0; k <= N; k++) { const t = k / N; prof.forEach(([x, s], j) => { const c = mix(a[3], b[3], t), th = 5 * thick * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4); p.push(mix(a[0], b[0], t), mix(a[1], b[1], t) + (s * th + camber * x * x) * c, mix(a[2], b[2], t) + x * c); uv.push(t, j / M); if (k < N && j < M - 1) { const q = k * M + j; ix.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); } }); }
  return finish(p, uv, ix);
}
function finish(p, uv, ix) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }
