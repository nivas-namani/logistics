// View: owns the canvas, device-pixel-ratio clamping and the world→screen
// transform. World units are centimetres (100 = 1 m), y points UP, ground = 0.
import { lerp } from './math.js';

export class View {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.W = 1; this.H = 1; this.dpr = 1;
    this.cam = { x: 0, y: 0, z: 1 };
    this.ax = 0.6; this.ay = 0.68; // screen anchor of the camera focus
    this.unit = 1;                   // responsive zoom unit
    this.mobile = false;
    this.resize();
  }
  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.W = Math.max(1, r.width); this.H = Math.max(1, r.height);
    this.mobile = this.W < 760;
    const maxDpr = this.mobile ? 1.75 : 2;
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.canvas.width = Math.round(this.W * this.dpr);
    this.canvas.height = Math.round(this.H * this.dpr);
    // zoom unit: fit a ~9 m tall slice on desktop, narrower framing on portrait
    const portrait = this.H > this.W * 1.1;
    this.unit = portrait ? Math.min(this.H / 980, this.W / 560) : Math.min(this.H / 900, this.W / 1200);
  }
  setCamera(x, y, z, ax, ay) {
    this.cam.x = x; this.cam.y = y; this.cam.z = z * this.unit;
    this.ax = ax; this.ay = ay;
  }
  /** Apply the transform for a parallax depth d (1 = main plane, 0 = infinitely far). */
  layer(d = 1) {
    const { ctx, cam, dpr } = this;
    const zl = d === 1 ? cam.z : cam.z * lerp(0.42, 1, d);
    const ox = this.W * this.ax - cam.x * d * zl;
    const oy = this.H * this.ay + cam.y * d * zl;
    ctx.setTransform(dpr * zl, 0, 0, -dpr * zl, dpr * ox, dpr * oy);
    this.zl = zl; this.lx = ox; this.ly = oy; this.ld = d;
    return zl;
  }
  screen() { this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); }
  /** world → CSS px for the current main plane */
  toScreen(x, y) {
    const z = this.cam.z;
    return [this.W * this.ax + (x - this.cam.x) * z, this.H * this.ay - (y - this.cam.y) * z];
  }
  /** visible world x-range in a given layer */
  xRange(d = 1) {
    const zl = d === 1 ? this.cam.z : this.cam.z * lerp(0.42, 1, d);
    const left = this.cam.x * d - (this.W * this.ax) / zl;
    return [left, left + this.W / zl];
  }
  yRange() {
    const z = this.cam.z;
    const bottom = this.cam.y - (this.H * (1 - this.ay)) / z;
    return [bottom, bottom + this.H / z];
  }
  visible(x0, x1, d = 1) { const [a, b] = this.xRange(d); return x1 > a && x0 < b; }
}

// ---- drawing primitives (world space, y up) ----
export function P(ctx) {
  const api = {
    rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); },
    rrect(x, y, w, h, r, c) { ctx.fillStyle = c; ctx.beginPath(); rr(ctx, x, y, w, h, r); ctx.fill(); },
    circle(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); },
    ellipse(x, y, rx, ry, c, rot = 0) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2); ctx.fill(); },
    poly(pts, c) { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? ctx.lineTo(pts[i], pts[i + 1]) : ctx.moveTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); },
    line(x1, y1, x2, y2, c, w) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); },
    /** tapered limb segment between two joints */
    capsule(x1, y1, x2, y2, r1, r2, c) {
      const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1e-6;
      const nx = -dy / d, ny = dx / d;
      ctx.fillStyle = c; ctx.beginPath();
      ctx.moveTo(x1 + nx * r1, y1 + ny * r1);
      ctx.lineTo(x2 + nx * r2, y2 + ny * r2);
      ctx.arc(x2, y2, r2, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI, true);
      ctx.lineTo(x1 - nx * r1, y1 - ny * r1);
      ctx.arc(x1, y1, r1, Math.atan2(-ny, -nx), Math.atan2(-ny, -nx) + Math.PI, true);
      ctx.closePath(); ctx.fill();
    },
    /** text drawn upright in a y-up world */
    text(str, x, y, size, c, weight = 800, family = 'display', align = 'left', track = 0) {
      ctx.save(); ctx.translate(x, y); ctx.scale(1, -1);
      ctx.fillStyle = c; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
      const fam = family === 'display' ? '"Big Shoulders Display", "Arial Narrow", Impact, sans-serif'
        : family === 'mono' ? '"IBM Plex Mono", ui-monospace, monospace' : 'Archivo, Arial, sans-serif';
      ctx.font = `${weight} ${size}px ${fam}`;
      if (track && 'letterSpacing' in ctx) ctx.letterSpacing = `${track}px`;
      ctx.fillText(str, 0, 0);
      if (track && 'letterSpacing' in ctx) ctx.letterSpacing = '0px';
      ctx.restore();
    },
    vgrad(y0, y1, stops) {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      stops.forEach(([o, c]) => g.addColorStop(o, c)); return g;
    },
    hgrad(x0, x1, stops) {
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      stops.forEach(([o, c]) => g.addColorStop(o, c)); return g;
    },
    /** soft contact shadow */
    shadow(x, y, rx, ry, a = 0.22) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
      g.addColorStop(0, `rgba(10,20,30,${a})`); g.addColorStop(1, 'rgba(10,20,30,0)');
      ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y);
      ctx.fillStyle = g; ctx.fillRect(x - rx, y - rx, rx * 2, rx * 2); ctx.restore();
    },
    glow(x, y, r, rgb, a) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    },
  };
  return api;
}

export function rr(ctx, x, y, w, h, r) {
  if (w < 0) { x += w; w = -w; }
  if (h < 0) { y += h; h = -h; }
  const k = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}
