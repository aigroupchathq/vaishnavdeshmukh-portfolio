/* Two textures: what's on the page, and how rough paper is. The shader does the rest. */
export const H = 1.42, X0 = .15;                                     // page height and left edge of the writing; the page is 1 wide
export const ROWS = [
  { hand: '1.6.91  Delivered, book stamped', font: 'One', size: .033, k: 0, year: 1991, mi: 412 },
  { hand: '2.4.94  Oil + filter, 18,300', font: 'One', size: .036, k: 0, year: 1994, mi: 18300 },
  { hand: '96  sold. some papers lost', font: 'Two', size: .043, k: 1, year: 1996, mi: 28940 },
  { hand: '3.3.99  Clutch, Le Mans trip', font: 'Two', size: .043, k: 1, year: 1999, mi: 41200 },
  { hand: '03  sold again', font: 'Three', size: .056, k: 2, year: 2003, mi: 52700 },
  { hand: '08  Timing belt + pump, 64,2', font: 'Three', size: .056, k: 2, year: 2008, mi: 64210 },
].map((r, i) => ({ ...r, y: .37 + i * .15 }));

const rand = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
export function pageCanvas(W) {                                       // red: handwriting, green: printed lines and words, blue: stamp and margin
  const c = document.createElement('canvas'); c.width = W; c.height = Math.round(W * H); const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter';
  g.fillStyle = 'rgb(0,120,0)'; for (let y = .22; y < H - .06; y += .075) g.fillRect(0, y * W, W, .0016 * W);
  g.fillStyle = 'rgb(0,0,150)'; g.fillRect(.112 * W, 0, .0022 * W, c.height);
  g.fillStyle = 'rgb(0,235,0)'; g.textBaseline = 'alphabetic'; g.font = `600 ${.046 * W}px Archivo`; g.fillText('Service record', X0 * W, .128 * W);
  g.font = `500 ${.0165 * W}px Archivo`; g.fillText('Date and work carried out', X0 * W, .2 * W); g.textAlign = 'right'; g.fillText('Page 1', .94 * W, .2 * W); g.textAlign = 'left';
  // the dealer's stamp, unevenly pressed
  g.save(); g.translate(.79 * W, .325 * W); g.rotate(-.16); g.strokeStyle = g.fillStyle = 'rgb(0,0,255)'; g.lineWidth = .004 * W; g.strokeRect(-.115 * W, -.052 * W, .23 * W, .104 * W); g.lineWidth = .0015 * W; g.strokeRect(-.108 * W, -.045 * W, .216 * W, .09 * W); g.textAlign = 'center'; g.font = `700 ${.027 * W}px Archivo`; g.fillText('Delivered', 0, -.006 * W); g.font = `500 ${.023 * W}px Plex`; g.fillText('1 JUN 1991', 0, .029 * W); g.restore();
  g.fillStyle = 'rgb(255,0,0)';
  for (const [i, r] of ROWS.entries()) {
    g.save(); g.font = `${r.size * W}px ${r.font}`; let s = r.size; const w = g.measureText(r.hand).width / W, room = i ? .74 : .5; if (w > room) { s *= room / w; g.font = `${s * W}px ${r.font}`; }
    let x = X0 * W; const word = r.hand.split(/( +)/); // each word sits a little differently, as real writing does
    for (const [j, t] of word.entries()) { g.save(); g.translate(x, (r.y + (rand(i * 9 + j) - .5) * .007) * W); g.rotate((rand(i * 5 + j * 3) - .6) * .03); g.fillText(t, 0, 0); if (r.k === 1) g.fillText(t, .0009 * W, 0); g.restore(); x += g.measureText(t).width; }
    r.x1 = x / W; g.restore();
  }
  return c;
}
export function grain(N = 512) {                                      // tiling: red is fine tooth, green is long fibres, blue is soft cloud
  const d = new Uint8Array(N * N * 4), v = (x, y, p, s) => rand((((x % p) + p) % p) + (((y % p) + p) % p) * 57 + s * 131), f = t => t * t * (3 - 2 * t);
  const n = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y), a = f(x - i), b = f(y - j); return (v(i, j, p, s) * (1 - a) + v(i + 1, j, p, s) * a) * (1 - b) + (v(i, j + 1, p, s) * (1 - a) + v(i + 1, j + 1, p, s) * a) * b; };
  const fib = new Float32Array(N * N);
  for (let i = 0; i < 2600; i++) { let x = rand(i) * N, y = rand(i + 5000) * N, a = rand(i + 9000) * 6.283; const l = 14 + rand(i + 3) * 46, h = .25 + rand(i + 7) * .6; for (let k = 0; k < l; k++) { a += (rand(i * 71 + k) - .5) * .35; x += Math.cos(a); y += Math.sin(a); const q = ((x | 0) % N + N) % N + (((y | 0) % N + N) % N) * N; fib[q] = Math.min(1, fib[q] + h * Math.sin(k / l * 3.14)); } }
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k += 4) { d[k] = 255 * (n(x / 4, y / 4, N / 4, 1) * .45 + n(x / 2, y / 2, N / 2, 2) * .3 + rand(x + y * N) * .25); d[k + 1] = 255 * fib[x + y * N]; d[k + 2] = 255 * (n(x / 64, y / 64, N / 64, 3) * .5 + n(x / 32, y / 32, N / 32, 4) * .3 + n(x / 16, y / 16, N / 16, 5) * .2); d[k + 3] = 255; }
  return { d, N };
}
