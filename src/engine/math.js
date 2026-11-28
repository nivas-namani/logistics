// Small deterministic math toolkit. Every animated value in the site is a pure
// function of the shipment progress `p` (0..1) — no free-running tweens.

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, v) => clamp((v - a) / ((b - a) || 1e-9));
export const smooth = t => t * t * (3 - 2 * t);
export const smoother = t => t * t * t * (t * (t * 6 - 15) + 10);
export const easeIn = t => t * t;
export const easeOut = t => 1 - (1 - t) * (1 - t);
export const easeInOut = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const easeOutBack = t => { const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

/** Progress of v through [a,b], eased. */
export const seg = (v, a, b, e = smooth) => e(inv(a, b, v));
/** 0→1→0 window: rises over [a,b], holds, falls over [c,d]. */
export const win = (v, a, b, c, d) => (v <= a || v >= d ? 0 : v < b ? smooth((v - a) / (b - a)) : v <= c ? 1 : smooth((d - v) / (d - c)));

/**
 * Keyframe interpolation. keys = [[t, value], ...] (value may be number or array).
 * ease applies per span.
 */
export function key(v, keys, e = smooth) {
  if (v <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i];
    if (v <= b[0]) {
      const a = keys[i - 1];
      const t = e((v - a[0]) / ((b[0] - a[0]) || 1e-9));
      if (typeof a[1] === 'number') return lerp(a[1], b[1], t);
      return a[1].map((x, j) => lerp(x, b[1][j], t));
    }
  }
  return keys[keys.length - 1][1];
}

/**
 * Natural travel profile between x0 and x1 over [a,b] with accelerate / cruise /
 * decelerate phases (fractions acc, dec). Returns {x, v} where v is normalised speed.
 */
export function travel(v, a, b, x0, x1, acc = 0.25, dec = 0.25) {
  const t = inv(a, b, v);
  // trapezoidal velocity profile, integrated analytically
  const vmax = 1 / (1 - acc / 2 - dec / 2);
  let s, sp;
  if (t < acc) { s = 0.5 * vmax * t * t / acc; sp = vmax * t / acc; }
  else if (t < 1 - dec) { s = 0.5 * vmax * acc + vmax * (t - acc); sp = vmax; }
  else { const u = 1 - t; s = 1 - 0.5 * vmax * u * u / dec; sp = vmax * u / dec; }
  return { x: lerp(x0, x1, s), v: sp / vmax, t };
}

export function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hexCache = new Map();
export function hex(c) {
  let v = hexCache.get(c);
  if (!v) {
    if (c[0] === '#') { const n = parseInt(c.slice(1), 16); v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    else { const m = c.match(/[\d.]+/g) || [0, 0, 0]; v = [+m[0], +m[1], +m[2]]; }
    if (hexCache.size > 4000) hexCache.clear();
    hexCache.set(c, v);
  }
  return v;
}
export function mix(a, b, t) {
  const A = hex(a), B = hex(b);
  return `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`;
}
export function shade(c, k) { // k<1 darker, k>1 lighter
  const A = hex(c);
  const f = x => Math.round(k < 1 ? x * k : x + (255 - x) * (k - 1));
  return `rgb(${f(A[0])},${f(A[1])},${f(A[2])})`;
}
export function rgba(c, a) { const A = hex(c); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; }
