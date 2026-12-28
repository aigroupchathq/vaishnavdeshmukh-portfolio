/* What every scene shares: easing, one-rectangle drawing, and a scroll that glides */
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const ease = t => (t = clamp(t), t * t * t * (t * (t * 6 - 15) + 10)), span = (u, a, b) => clamp((u - a) / (b - a)), rnd = n => { const x = Math.sin(n * 78.233) * 43758.5; return x - Math.floor(x); };
export const calm = document.documentElement.classList.contains('still');
const VERT = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

export function pane(cv, frag) { // a canvas filled by one shader; null when this device can't
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(h)); return null; } gl.attachShader(P, h); }
  gl.linkProgram(P); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = new Proxy({}, { get: (o, k) => o[k] ??= gl.getUniformLocation(P, k) }); let count = 0;
  function tex(name, src, { repeat = false, mip = true, grey = false } = {}) { // returns a function that swaps the picture
    const n = count++, id = gl.createTexture(), wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    const put = s => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, id); if (s.d) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, s.N, s.N, 0, gl.RGBA, gl.UNSIGNED_BYTE, s.d); else if (grey) { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, s); } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); if (mip) gl.generateMipmap(gl.TEXTURE_2D); };
    put(src); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); gl.uniform1i(U[name], n); return put;
  }
  return { gl, U, tex, paint: () => gl.drawArrays(gl.TRIANGLES, 0, 3) };
}

/* Runs draw(u, dt, T) while the section is on screen. u is how far the scene has run, smoothed. Sharpness gives way before smoothness does. */
export const PACE = 1.25; // scenes are written in screens; this many of them pass for each screen scrolled. The heights in scene.css follow it.
export function play({ section, stage, cv, gl, end, resize, draw, lost }) {
  const small = innerWidth < 760; let budget = small ? 9e5 : 1.5e6, w, h, dpr, u = 0, last = 0, T = 0, slow = 0, seen = 0, live = false, dead = false;
  const goal = () => clamp(-section.getBoundingClientRect().top / h * PACE, 0, end);
  const size = () => { w = stage.clientWidth; h = stage.clientHeight; if (!w || !h) return; dpr = Math.min(devicePixelRatio, 1.5, Math.sqrt(budget / (w * h))); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); gl.viewport(0, 0, cv.width, cv.height); resize(w, h); };
  function frame(n) {
    if (!live || dead) return; requestAnimationFrame(frame); const dt = last ? Math.min(.1, (n - last) / 1000) : 1 / 60; last = n; T += dt;
    if (dt > .021) slow++; if (++seen === 40) { if (slow > 9 && budget > 4e5) { budget = Math.max(4e5, Math.min(budget, w * h * dpr * dpr) * .68); size(); } seen = slow = 0; }
    const to = goal(); u += (to - u) * (1 - Math.exp(-dt * 7.5)); if (Math.abs(to - u) < .0004) u = to; draw(u, dt, T);
  }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; for (const x of section.querySelectorAll('[style]')) x.removeAttribute('style'); lost(); });
  new ResizeObserver(() => { if (!dead) { size(); draw(u, 0, T); } }).observe(stage); size(); u = goal(); draw(u, 0, T); cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease-out' });
  new IntersectionObserver(e => { const now = e[0].isIntersecting; if (now && !live) { live = true; last = 0; requestAnimationFrame(frame); } live = now; }).observe(section);
  return { at(x, t = T) { dead = true; u = x; T = t; draw(u, 0, T); }, run(sec) { for (let i = 0; i < sec * 5; i++) { T += .2; draw(u, .2, T); } }, draw: () => draw(u, 0, T), get info() { return { u, w: cv.width, h: cv.height, budget }; } };
}
