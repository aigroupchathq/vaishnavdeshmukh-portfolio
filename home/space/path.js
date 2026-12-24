import { ramp } from './gl.js';
/* The route. s is distance flown; everything is placed by it. */
export const FILM = { hull: 430, orbit: 920, fog: 1420, words: 1880, moon: 2330, mind: 2740, hole: 3150, intro: 3620 };
export const GRID = 3710, FIN = 4440, END = 4620;
export const cx = s => 24 * Math.sin(s / 230) + 34 * Math.sin((s - 3760) / 118) * ramp(s, 3760, 3900) * (1 - ramp(s, 4360, 4500));
export const cy = s => 9 * Math.sin(s / 270) * (1 - ramp(s, 3380, 3620));
export const yaw = s => Math.atan(cx(s + .5) - cx(s - .5));
export const tilt = s => Math.atan(cy(s + .5) - cy(s - .5));
export const put = (v, s, lat = 0, y = 0) => { const a = yaw(s); return v.set(cx(s) + lat * Math.cos(a), cy(s) + y, -s + lat * Math.sin(a)); };
export const place = (o, s, lat = 0, y = 0) => { put(o.position, s, lat, y); o.rotation.y = -yaw(s); return o; };
