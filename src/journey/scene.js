// Journey — four story pages, one persistent parcel.
// s (0..3) = page position from scroll: integers are settled pages, fractions are
// the wipe transitions between them. Each page's scenery is clipped to the band its
// background currently occupies (new pages wipe up from the bottom); the parcel is
// drawn above everything, so it travels unbroken from page to page.
import { P } from '../engine/view.js';
import { clamp, lerp, smooth, seg, easeInOut, easeOut, easeIn, easeOutBack, rgba } from '../engine/math.js';
import { drawCharacter } from '../characters/rig.js';
import { COURIER, SUPPLIER, RECIPIENT } from '../characters/cast.js';
import { drawShip, drawContainer, BOX, SHIP } from '../world/vehicles.js';
import { drawBox, drawProp } from './parcel-hero.js';

const NAVY = '#0E1B26', BRAND_TEAL = '#0F766E';
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const SLOT = 2300, TIER = 2;                  // our container's bay / tier on the vessel
const PX = 1;                                 // scenery rides with its card (static backdrops live in CSS on the card)

/** hand grips on the carton's near face for a holder facing `dir` */
function grips(px, py, dir, w) {
  return { near: { x: px - dir * 12, y: py + 15, w }, far: { x: px - dir * 2, y: py + 19, w } };
}
// C2-smooth ease (zero velocity and acceleration at both ends) for the parcel's flights
const glideEase = x => x * x * x * (x * (x * 6 - 15) + 10);
const key = (u, ks) => { // [[u, x, y], ...] eased keyframes
  if (u <= ks[0][0]) return [ks[0][1], ks[0][2]];
  for (let i = 1; i < ks.length; i++) if (u <= ks[i][0]) {
    const a = ks[i - 1], b = ks[i], e = easeInOut((u - a[0]) / (b[0] - a[0]));
    return [lerp(a[1], b[1], e), lerp(a[2], b[2], e)];
  }
  const l = ks[ks.length - 1]; return [l[1], l[2]];
};

export class Journey {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.pr = P(this.ctx);
    this.t0 = performance.now();
    this.a3 = 0;          // delivery hand-over progress (eases toward 1 while page 4 is settled)
    this.rs = 0; this.rv = 0; // parcel tilt spring (state, velocity)
    this.resize();
  }
  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.W = Math.max(1, r.width); this.H = Math.max(1, r.height);
    this.mobile = this.W < 760;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.mobile ? 2 : 2);
    this.canvas.width = Math.round(this.W * this.dpr); this.canvas.height = Math.round(this.H * this.dpr);
    const { W, H } = this;
    // visual region: right side on desktop, upper part on phones
    if (this.mobile) this.R = { x: 0, y: 64, w: W, h: H * 0.45 - 34 };
    else this.R = { x: W * 0.43, y: 70, w: W * 0.57 - Math.max(24, W * 0.03), h: H - 90 };
    this.cache = {};      // pre-rendered static layers, rebuilt lazily after a resize
  }

  /** a static layer painted once at device resolution and reused every frame.
   *  draw(c) paints in CSS px with (0,0) at the sprite's top-left. */
  sprite(key, w, h, draw) {
    let c = this.cache[key];
    if (!c) {
      c = this.cache[key] = document.createElement('canvas');
      c.width = Math.max(1, Math.ceil(w * this.dpr)); c.height = Math.max(1, Math.ceil(h * this.dpr));
      const x = c.getContext('2d'); x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); draw(x, P(x));
      c.cw = w; c.ch = h;
    }
    return c;
  }
  // oy: vertical offset of the page currently being drawn (pages slide up into view)
  place(ox, oy, k) { const d = this.dpr; this.ctx.setTransform(d * k, 0, 0, -d * k, d * ox, d * (oy + (this.oy || 0))); }
  screen() { const d = this.dpr; this.ctx.setTransform(d, 0, 0, d, 0, d * (this.oy || 0)); }

  /** world frame for the two people scenes (cm, y up) */
  stageFrame() {
    const R = this.R;
    // close-up: hands and parcel fill the frame, legs run out of shot
    const k = Math.min(R.h * (this.mobile ? 0.86 : 0.9) / 150, R.w * 0.94 / 250);
    return { k, cx: R.x + R.w * 0.5, gy: R.y + R.h * (this.mobile ? 0.5 : 0.52) + 104 * k };
  }

  frame(s, now, dt) {
    const { ctx, pr, W, H, R } = this;
    const t = reduce.matches ? 0 : now / 1000;
    const since = reduce.matches ? 99 : (now - this.t0) / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const f01 = clamp(s), f12 = clamp(s - 1), f23 = clamp(s - 2);
    // band each page occupies on screen (page k+1 wipes up from the bottom)
    const top = k => (k === 0 ? 0 : (1 - clamp(s - (k - 1))) * H);
    const band = k => [top(k), k === 3 ? H : top(k + 1)];
    const off = k => top(k) * PX;              // where page k's scenery sits

    // delivery hand-over runs while page 4 is settled, rewinds when leaving
    const target = s > 2.97 ? 1 : 0;
    if (reduce.matches) this.a3 = target;
    else this.a3 = clamp(this.a3 + Math.sign(target - this.a3) * dt / 2.4);

    const F = this.stageFrame();
    // ================= parcel states
    // page 1 — supplier hands it to the courier (plays once after load)
    const u0 = Math.min(since - 0.5, 3);
    const box0 = key(u0, [[0, -44, 94], [0.8, 0, 104], [1.5, 30, 101], [2.1, 42, 93]]);
    // page 4 — courier hands it to the recipient
    const u3 = this.a3 * 2.4;
    const box3 = key(u3, [[0.2, 42, 93], [0.9, 0, 104], [1.5, -30, 101], [2.0, -42, 93]]);
    const toScreen = (b, fr) => ({ x: fr.cx + b[0] * fr.k, y: fr.gy - b[1] * fr.k, sc: fr.k });
    const S0 = toScreen(box0, F), S3 = toScreen(box3, F);
    const bob = Math.sin(t * 1.4) * 5;
    const big = Math.min(R.w * (this.mobile ? 0.5 : 0.38), R.h * 0.5) / 46;
    const S1 = { x: R.x + R.w * 0.47, y: R.y + R.h * (this.mobile ? 0.82 : 0.7) + bob, sc: big };
    // ship + lens geometry
    const ship = this.shipGeom(f12, f23, t);
    const S2 = { x: ship.lens.x - 3 * ship.lens.sc, y: ship.lens.y + ship.lens.r * 0.42 + (1 - f12) * H * PX, sc: ship.lens.sc };
    S3.y += (1 - f23) * H * PX;

    let Pp, rot = 0, brand = s < 1 ? seg(f01, 0.42, 1) : 1;
    const arc = (A, B, e, lift) => ({ x: lerp(A.x, B.x, e), y: lerp(A.y, B.y, e) - Math.sin(Math.PI * e) * lift, sc: Math.exp(lerp(Math.log(A.sc), Math.log(B.sc), e)) });
    if (s <= 1) { const e = glideEase(seg(f01, 0.02, 0.72)); Pp = arc(S0, S1, e, R.h * 0.14); rot = Math.sin(Math.PI * e) * 0.22; }
    else if (s <= 2) { const e = glideEase(seg(f12, 0.12, 0.88)); Pp = arc(S1, S2, e, R.h * 0.06); rot = -Math.sin(Math.PI * e) * 0.18; }
    else { const e = glideEase(seg(f23, 0.1, 0.86)); Pp = arc(S2, S3, e, R.h * 0.1); rot = Math.sin(Math.PI * e) * 0.2; }
    const heldBy = s < 0.02 ? 0 : s > 2.985 ? 3 : -1;

    // ================= page 1 — handover at the supplier (cream)
    let [b0, b1] = band(0);
    if (b1 > b0) this.clip(b0, b1, () => {
      const fr = F; this.place(fr.cx, fr.gy, fr.k);
      pr.rect(-420, -4, 840, 4, 'rgba(19,33,44,.10)');
      const pw = [(Pp.x - fr.cx) / fr.k, (fr.gy - Pp.y) / fr.k]; // parcel in this frame (for hands)
      const leave = smooth(seg(f01, 0.15, 0.9));
      const sup = { pal: SUPPLIER, x: -80 - leave * 60, dir: 1, turn: 0.38, seed: 1, time: t, smile: 0.8 };
      const cou = { pal: COURIER, x: 80 + leave * 60, dir: -1, turn: 0.45, seed: 2, time: t, smile: 0.75 };
      const sw = 1 - seg(u0, 1.25, 1.6), cw = seg(u0, 0.5, 1.0) * (1 - seg(f01, 0.02, 0.14));
      let g = grips(pw[0], pw[1], 1, s < 0.02 ? sw : 0); sup.near = g.near; sup.far = g.far;
      g = grips(pw[0], pw[1], -1, cw); cou.near = g.near; cou.far = g.far;
      sup.talk = seg(u0, -0.4, -0.1) * (1 - seg(u0, 0.4, 0.6)); cou.talk = seg(u0, 0.3, 0.5) * (1 - seg(u0, 0.9, 1.1));
      sup.nod = seg(u0, 1.6, 1.8) * (1 - seg(u0, 2.6, 2.9));
      if (since > 3.6) { const wv = clamp((since - 3.6) / 0.4) * (since < 7 ? 1 : 1 - clamp((since - 7) / 0.5)); if (wv > 0.01) sup.near = { x: sup.x + 44 + Math.sin(t * 9) * 7, y: 170, w: wv }; }
      cou.lean = 0.06 * seg(u0, 0.6, 1.0) * (1 - seg(u0, 1.6, 2));
      const held = heldBy === 0 ? () => this.parcelWorld(pw[0], pw[1], 0, 0) : null;
      const supHas = (sup.near?.w ?? 0) >= (cou.near?.w ?? 0);
      drawCharacter(ctx, pr, SUPPLIER, { ...sup, held: supHas ? held : null });
      drawCharacter(ctx, pr, COURIER, { ...cou, held: supHas ? null : held });
      if (u0 > 2.1 && s < 0.5) this.pill(fr.cx, R.y + R.h * (this.mobile ? 0.17 : 0.1), 'Collected from the supplier', 'ok', clamp((u0 - 2.1) / 0.4) * (1 - seg(f01, 0.05, 0.3)));
    });

    // ================= page 2 — the Amicis cover (navy)
    [b0, b1] = band(1);
    if (b1 > b0) this.clip(b0, b1, () => {
      this.screen();
      // glow + rings: one cached layer centred on the carton's resting place
      const { gx, gy } = this.anchors();
      ctx.strokeStyle = 'rgba(245,247,246,.07)'; ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) { ctx.beginPath(); ctx.arc(gx, gy, R.h * 0.12 * i, 0, Math.PI * 2); ctx.stroke(); }
      // floor shadow under the floating carton
      let g = ctx.createRadialGradient(S1.x, S1.y + 18, 0, S1.x, S1.y + 18, 30 * big);
      g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.translate(S1.x, S1.y + 18); ctx.scale(1, 0.18); ctx.translate(-S1.x, -(S1.y + 18)); ctx.fillStyle = g; ctx.fillRect(S1.x - 40 * big, S1.y - 40 * big, 80 * big, 80 * big); ctx.restore();
      // spec callouts appear as the cover goes on
      const c = brand;
      const call = (k0, txt, ax, ay, lx, ly) => {
        if (this.mobile) return;
        // only once the carton has landed, and gone as soon as it leaves
        const a = seg(c, k0, k0 + 0.18) * (s < 1 ? seg(f01, 0.72, 0.9) : 1) * (s < 1.5 ? 1 : 1 - seg(f12, 0, 0.2));
        if (a <= 0.01) return;
        const px = S1.x + ax * big, py = S1.y - ay * big, qx = S1.x + lx * big, qy = S1.y - ly * big;
        ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(245,247,246,.55)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(qx, qy); ctx.stroke();
        ctx.fillStyle = BRAND_TEAL; ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.font = `600 ${this.mobile ? 12 : 14}px Archivo, Arial, sans-serif`; ctx.fillStyle = '#F5F7F6';
        ctx.textAlign = lx < 0 ? 'right' : 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(txt, qx + (lx < 0 ? -8 : 8), qy); ctx.globalAlpha = 1;
      };
      call(0.25, 'Amicis cover', -16, 17, -50, 24);
      call(0.6, 'Sealed & taped', 4, 39, 20, 64);
      call(0.82, 'Scan label', 26, 6, 40, -4);
      this.props(S1, big, brand, f12, t);
    }, off(1));

    // ================= page 3 — at sea (ship under way)
    [b0, b1] = band(2);
    if (b1 > b0) this.clip(b0, b1, () => this.sea(ship, t), off(2));

    // ================= page 4 — delivered (warm sand)
    [b0, b1] = band(3);
    if (b1 > b0) this.clip(b0, b1, () => {
      const fr = F; this.place(fr.cx, fr.gy, fr.k);
      pr.rect(-420, -4, 840, 4, 'rgba(19,33,44,.10)');
      const pw = [(Pp.x - fr.cx) / fr.k, (fr.gy + off(3) - Pp.y) / fr.k];
      const enter = 1 - easeOut(seg(f23, 0.0, 0.75));
      const rc = { pal: RECIPIENT, x: -80 - enter * 260, dir: 1, turn: 0.38, seed: 7, time: t, smile: 0.65 + 0.35 * seg(u3, 1.3, 1.8) };
      const cou = { pal: COURIER, x: 80 + enter * 260, dir: -1, turn: 0.45, seed: 6, time: t, smile: 0.8 };
      if (enter > 0.02) { cou.walk = Math.min(1, enter * 3); cou.phase = enter * 9; rc.walk = Math.min(1, enter * 3); rc.phase = enter * 9 + 1; }
      const cw = s >= 2.985 ? 1 - seg(u3, 1.25, 1.55) : seg(f23, 0.72, 0.92);
      const rw = seg(u3, 0.55, 0.95);
      let g = grips(pw[0], pw[1], -1, cw); cou.near = g.near; cou.far = g.far;
      g = grips(pw[0], pw[1], 1, rw); rc.near = g.near; rc.far = g.far;
      rc.talk = seg(u3, 0.25, 0.4) * (1 - seg(u3, 0.8, 0.95)); cou.talk = seg(u3, 0.05, 0.2) * (1 - seg(u3, 0.5, 0.6));
      rc.nod = seg(u3, 1.7, 1.9); cou.lean = 0.06 * seg(u3, 0.3, 0.8) * (1 - seg(u3, 1.4, 1.7));
      const wave = seg(u3, 1.75, 2.1);
      if (wave > 0.01) { cou.near = { x: cou.x - 44 - Math.sin(t * 9) * 7, y: 170, w: wave }; cou.far = null; }
      // whoever has the stronger grip carries the carton between body and near arm
      const held = heldBy === 3 ? () => this.parcelWorld(pw[0], pw[1], 0, 1) : null;
      drawCharacter(ctx, pr, RECIPIENT, { ...rc, held: rw >= cw ? held : null });
      drawCharacter(ctx, pr, COURIER, { ...cou, held: rw < cw ? held : null });
      this.stamp(fr.cx, Math.min(R.y + R.h * 0.86, fr.gy - 40 * fr.k), Math.min(R.w, R.h) * (this.mobile ? 0.1 : 0.095), t, seg(f23, 0.6, 1));
      this.pill(fr.cx, R.y + R.h * (this.mobile ? 0.17 : 0.07), 'Delivered', 'done', seg(u3, 1.6, 2.0));
    }, off(3));

    // ================= the parcel, always on top while it travels
    // tilt follows its target through a lightly under-damped spring: the carton leans
    // into the move and settles with one soft sway when it lands
    if (heldBy >= 0 || reduce.matches) { this.rs = rot; this.rv = 0; }
    else {
      const w = 13, z = 0.62, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
      for (let i = 0; i < n; i++) { this.rv += (w * w * (rot - this.rs) - 2 * z * w * this.rv) * h; this.rs += this.rv * h; }
    }
    if (heldBy < 0) {
      this.screen();
      this.place(Pp.x, Pp.y, Pp.sc);
      ctx.rotate(-this.rs);
      drawBox(ctx, pr, brand);
    }
    // ship lens chip
    if (ship.lens.a > 0.02 && s > 1.4 && s < 2.6) this.pill(ship.lens.x, ship.lens.y + ship.lens.r + 26 + (1 - f12) * H * PX, 'Your shipment, aboard the vessel', 'info', ship.lens.a * (1 - seg(f23, 0, 0.2)));
  }

  /** parcel drawn in the current world frame at (x, y) bottom-centre (used while held) */
  parcelWorld(x, y, rot, brand) {
    const { ctx, pr } = this;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-rot); drawBox(ctx, pr, brand, { shadow: false }); ctx.restore();
  }

  clip(y0, y1, fn, oy = 0) {
    const { ctx } = this;
    this.oy = 0; this.screen(); ctx.save(); ctx.beginPath(); ctx.rect(0, y0, this.W, y1 - y0); ctx.clip();
    this.oy = oy; fn(); ctx.restore(); this.oy = 0;
  }

  /** fixed points shared by the canvas and the CSS backdrops */
  anchors() {
    const R = this.R, big = Math.min(R.w * (this.mobile ? 0.5 : 0.38), R.h * 0.5) / 46;
    return { big, gx: R.x + R.w * 0.47, gy: R.y + R.h * (this.mobile ? 0.82 : 0.7) - 17 * big,
      horizon: R.y + R.h * (this.mobile ? 0.72 : 0.6) };
  }
  /** Static backdrops for the four cards as CSS background layers (px, stage space).
   *  They are composited with the card, so they cost nothing per frame and can never
   *  slip against the canvas, which moves with the card too. */
  backdrops() {
    const { W, H, R } = this, { gx, gy, horizon } = this.anchors();
    const px = v => `${v.toFixed(1)}px`;
    const disc = c => { const r = Math.min(R.w, R.h) * 0.46;
      return `radial-gradient(circle ${px(r)} at ${px(R.x + R.w / 2)} ${px(R.y + R.h / 2)}, ${c} 20%, ${rgba(c, 0)} 100%)`; };
    const gr = R.h * 0.55, sx = W * 0.86, sy = horizon - 6, sr = H * 0.03;
    return [
      disc('#EADCC6'),
      `radial-gradient(circle ${px(gr)} at ${px(gx)} ${px(gy)}, rgba(15,118,110,.30), rgba(18,60,82,.20) 50%, rgba(19,33,44,0) 100%)`,
      [`linear-gradient(transparent ${px(horizon)}, #C7926A ${px(horizon)}, #2B6A86 ${px(horizon + (H - horizon) * 0.08)}, #0D2C3D ${px(H)})`,
       `radial-gradient(circle ${px(sr)} at ${px(sx)} ${px(sy)}, #FFD9A6 ${px(sr - 0.6)}, rgba(255,217,166,0) ${px(sr + 0.6)})`,
       `radial-gradient(circle ${px(H * 0.45)} at ${px(sx)} ${px(sy)}, rgba(255,196,130,.75), rgba(255,170,110,.2) 30%, rgba(255,170,110,0) 100%)`,
       `linear-gradient(#0E2B3D, #1C5470 ${px(horizon * 0.7)}, #D9A274 ${px(horizon)})`].join(', '),
      disc('#E6CFAE'),
    ];
  }

  // ---------------------------------------------------------------- sea page
  shipGeom(f12, f23, t) {
    const R = this.R, W = this.W;
    const ks = (this.mobile ? R.w * 1.15 : R.w * 0.98) / SHIP.L;
    const water = R.y + R.h * (this.mobile ? 0.96 : 0.8);
    let dx = 0;
    if (f23 > 0) dx = -easeIn(seg(f23, 0.05, 0.95)) * (W * 0.9);
    else dx = (1 - easeOut(seg(f12, 0, 0.9))) * W * 0.45;
    const left = (this.mobile ? -R.w * 0.12 : R.x + R.w * 0.01) + dx;
    const bobPx = Math.sin(t * 0.9) * 3;
    const cx = left + (SLOT + 303) * ks;
    const ctop = water - (SHIP.deck + (TIER + 1) * BOX.H) * ks - bobPx;
    const r = Math.min(R.h * (this.mobile ? 0.2 : 0.17), R.w * 0.2);
    let ly = ctop - r - R.h * 0.07;
    ly = Math.max(ly, R.y + r + 10);
    const a = seg(f12, 0.5, 0.85) * (1 - seg(f23, 0.05, 0.3));
    return { ks, water, left, bobPx, cx, ctop, lens: { x: cx, y: ly, r, a, sc: (r * 1.15) / 46 } };
  }

  sea(G, t) {
    const { ctx, pr, W, H, R } = this;
    this.screen();
    const horizon = R.y + R.h * (this.mobile ? 0.72 : 0.6);
    const sx = W * 0.86, sy = horizon - 6;
    // sky, low sun and open sea are static: they are the card's CSS background (backdrops())
    let g;
    // drifting clouds (the vessel is under way: the world moves past it)
    const speed = reduce.matches ? 0 : 1;
    const cloud = (x, y, s, a) => { ctx.fillStyle = `rgba(214,229,236,${a})`; ctx.beginPath(); ctx.ellipse(x, y, 90 * s, 14 * s, 0, 0, Math.PI * 2); ctx.ellipse(x + 40 * s, y - 8 * s, 50 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill(); };
    for (let i = 0; i < 6; i++) { const span = W + 400; const x = ((i * 330 - t * 22 * speed * (0.6 + (i % 3) * 0.2)) % span + span) % span - 200; cloud(x, H * (0.12 + (i % 3) * 0.08), W / 1400 * (0.8 + (i % 2) * 0.4), 0.18 + (i % 2) * 0.08); }
    // far coastline sliding by
    ctx.fillStyle = '#28546A';
    ctx.beginPath(); ctx.moveTo(0, horizon);
    const cs = (t * 14 * speed) % 1200;
    for (let x = -cs; x < W + 120; x += 60) { const k = Math.floor((x + cs) / 60); const h = (Math.sin(k * 1.3) * 0.5 + 0.5) * 18 + (k % 7 === 3 ? 22 : 0); ctx.lineTo(x, horizon - h); ctx.lineTo(x + 60, horizon - h); }
    ctx.lineTo(W, horizon); ctx.closePath(); ctx.fill();
    // moving wave lines (perspective: nearer = faster, longer)
    for (let r = 0; r < 12; r++) {
      const y = horizon + 6 + r * r * (H - horizon) / 150;
      const sp = (20 + r * 18) * speed, len = 14 + r * 9, gap = 70 + r * 26;
      ctx.fillStyle = `rgba(214,236,244,${0.1 + r * 0.025})`;
      const o = (t * sp) % gap;
      for (let x = -o; x < W; x += gap) ctx.fillRect(x + (r % 2) * gap * 0.5, y, len, 1 + r * 0.18);
    }
    // sun path
    for (let i = 0; i < 16; i++) { const y = horizon + 4 + i * 7, w = (12 + i * 4) * (0.6 + 0.4 * Math.sin(t * 2 + i)); ctx.fillStyle = `rgba(255,214,160,${0.5 - i * 0.028})`; ctx.fillRect(sx - w / 2, y, w, 2); }

    // vessel
    const { ks, left, water } = G;
    this.place(left, water - G.bobPx, ks);
    // wake + bow wave (drawn in vessel space, behind the hull)
    const wk = reduce.matches ? 0 : (t * 0.6) % 1;
    ctx.fillStyle = 'rgba(235,246,250,.35)';
    for (let i = 0; i < 6; i++) { const k = (i / 6 + wk) % 1; ctx.globalAlpha = 0.6 * (1 - k); ctx.beginPath(); ctx.ellipse(-300 - k * 3200, -30, 260 + k * 700, 26 + k * 30, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    // the laden vessel is a single cached sprite (hundreds of rects painted once)
    // cropped just under the waterline: the foam band hides the cut, the sea shows below
    const X0 = -120, X1 = SHIP.L + 80, Y0 = -12 / ks, Y1 = 1560;
    const sp = this.sprite('ship', (X1 - X0) * ks, (Y1 - Y0) * ks, (c, p) => {
      c.beginPath(); c.rect(0, 0, (X1 - X0) * ks, (Y1 - Y0) * ks); c.clip();
      c.transform(ks, 0, 0, -ks, -X0 * ks, Y1 * ks);
      drawShip(c, p, { x: 0, bob: 0, roll: 0, stacks: cc => {
        const cols = ['#2E6B85', '#8C3B30', '#4F7A5A', '#B98A3A', '#5B6E7A', '#7A4F72', '#C9C2B5', '#3E5A68'];
        let q = 0;
        for (let bay = 1000; bay < SHIP.L - 700; bay += 640) {
          const tiers = bay === SLOT ? TIER : 2 + ((bay / 640) % 3 > 1 ? 1 : 0);
          for (let tr = 0; tr < tiers; tr++) {
            const col = cols[q++ % cols.length], y = SHIP.deck + tr * BOX.H;
            p.rect(bay, y, 606, BOX.H, col); cc.fillStyle = 'rgba(0,0,0,.13)';
            for (let x = bay + 14; x < bay + 596; x += 16) cc.fillRect(x, y + 10, 7, BOX.H - 20);
            p.rect(bay, y, 606, 8, 'rgba(0,0,0,.22)');
          }
        }
        drawContainer(cc, p, { x: SLOT, y: SHIP.deck + TIER * BOX.H, color: BRAND_TEAL, ours: true });
      } });
    });
    // axis-aligned blit (a rotated one is several times dearer); the swell gives the motion
    this.screen();
    ctx.drawImage(sp, left + X0 * ks, water - G.bobPx - Y1 * ks, sp.cw, sp.ch);
    this.place(left, water - G.bobPx, ks);
    ctx.fillStyle = 'rgba(240,250,252,.8)';
    ctx.beginPath(); ctx.ellipse(SHIP.L - 30, -8, 300, 40 + Math.sin(t * 3) * 6, 0, 0, Math.PI * 2); ctx.fill();
    // waterline foam over the hull bottom
    // waterline band: covers the cropped hull and fades back into the (CSS) sea
    this.screen();
    if (!this.cache.foamG) {
      const g = this.cache.foamG = ctx.createLinearGradient(0, water - 4, 0, water + 34);
      g.addColorStop(0, 'rgba(43,106,134,0)'); g.addColorStop(0.3, 'rgba(25,75,98,.96)'); g.addColorStop(0.55, 'rgba(22,66,88,1)'); g.addColorStop(1, 'rgba(25,70,92,0)');
    }
    ctx.fillStyle = this.cache.foamG; ctx.fillRect(0, water - 4, W, 38);
    for (let r = 0; r < 5; r++) {
      const y = water + 8 + r * r * 7, sp = (90 + r * 40) * speed, gap = 160 + r * 50, o = (t * sp) % gap;
      ctx.fillStyle = `rgba(214,236,244,${0.18 + r * 0.04})`;
      for (let x = -o; x < W; x += gap) ctx.fillRect(x, y, 30 + r * 14, 1.5 + r * 0.3);
    }
    // lens callout around our container
    const L = G.lens;
    if (L.a > 0.01) {
      ctx.globalAlpha = L.a;
      ctx.strokeStyle = 'rgba(94,234,212,.9)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(L.x, L.y + L.r); ctx.lineTo(G.cx, G.ctop - 4); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeRect(G.cx - 303 * ks, G.ctop - 2, 606 * ks, BOX.H * ks + 2);
      const lg = ctx.createRadialGradient(L.x, L.y - L.r * 0.3, 0, L.x, L.y, L.r);
      lg.addColorStop(0, '#24465C'); lg.addColorStop(1, '#0E1B26');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(L.x, L.y, L.r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = BRAND_TEAL; ctx.stroke();
      // container interior hint
      ctx.save(); ctx.beginPath(); ctx.arc(L.x, L.y, L.r - 2, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,.05)'; for (let x = L.x - L.r; x < L.x + L.r; x += 14) ctx.fillRect(x, L.y - L.r, 5, L.r * 2);
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(L.x - L.r, L.y + L.r * 0.42, L.r * 2, L.r);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------- packing-page props
  props(S1, big, brand, f12, t) {
    const { ctx, pr } = this;
    const out = seg(f12, 0, 0.35);
    const items = [
      { k: 'tape', dx: -38, dy: 52, rot: -0.35, at: 0.45, ph: 0 },
      { k: 'label', dx: 44, dy: 38, rot: 0.25, at: 0.8, ph: 1.7 },
      { k: 'fragile', dx: -42, dy: 4, rot: 0.15, at: 0.62, ph: 3.1 },
    ];
    for (const it of items) {
      const a = seg(brand, it.at - 0.12, it.at + 0.08) * (1 - out);
      if (a <= 0.01) continue;
      const fl = Math.sin(t * 1.3 + it.ph) * 2.2;
      const x = S1.x + it.dx * big * (this.mobile ? 0.82 : 1), y = S1.y - (it.dy + fl + (1 - a) * -10) * big;
      this.place(x, y, big * 0.95);
      ctx.rotate(-(it.rot + Math.sin(t * 0.8 + it.ph) * 0.06));
      ctx.globalAlpha = a;
      // soft drop shadow beneath each prop
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(2, -8, 9, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      drawProp(ctx, pr, it.k);
      ctx.globalAlpha = 1;
    }
  }

  // ---------------------------------------------------------------- rotating stamp (delivery page)
  stamp(cx, cy, r, t, a) {
    if (a <= 0.01) return;
    const { ctx } = this; this.screen();
    ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(245,247,246,.0)';
    ctx.strokeStyle = 'rgba(19,33,44,.75)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.stroke();
    // centre mark
    const m = r * 0.34;
    ctx.fillStyle = NAVY; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-m, -m, m * 2, m * 2, m * 0.45) : ctx.rect(-m, -m, m * 2, m * 2); ctx.fill();
    ctx.strokeStyle = '#F5F7F6'; ctx.lineWidth = m * 0.28; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-m * 0.48, m * 0.45); ctx.lineTo(0, -m * 0.5); ctx.lineTo(m * 0.48, m * 0.45); ctx.stroke();
    ctx.fillStyle = BRAND_TEAL; ctx.beginPath(); ctx.arc(m * 0.5, m * 0.45, m * 0.16, 0, Math.PI * 2); ctx.fill();
    // circular lettering
    const txt = 'DOOR TO DOOR • ROAD • SEA • AIR • ';
    const fs = Math.max(9, r * 0.2);
    ctx.font = `500 ${fs}px "IBM Plex Mono", monospace`; ctx.fillStyle = NAVY; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const rot = reduce.matches ? 0 : t * 0.25;
    const rr = r * 0.81, step = (Math.PI * 2) / txt.length;
    for (let i = 0; i < txt.length; i++) {
      const ang = rot + i * step;
      ctx.save(); ctx.rotate(ang); ctx.translate(0, -rr); ctx.fillText(txt[i], 0, 0); ctx.restore();
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- status pill
  pill(x, y, text, kind, a) {
    if (a <= 0.01) return;
    const { ctx } = this; this.screen();
    ctx.font = `600 ${kind === 'done' ? 16 : 14}px Archivo, Arial, sans-serif`;
    const w = ctx.measureText(text).width + (kind === 'done' ? 50 : 44), h = kind === 'done' ? 38 : 34;
    const s = 0.9 + 0.1 * easeOutBack(a);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
    ctx.shadowColor = 'rgba(10,20,30,.25)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
    ctx.fillStyle = kind === 'info' ? NAVY : '#F5F7F6';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-w / 2, -h / 2, w, h, h / 2) : ctx.rect(-w / 2, -h / 2, w, h); ctx.fill();
    ctx.shadowColor = 'transparent';
    const ix = -w / 2 + h / 2 + 2;
    ctx.fillStyle = kind === 'info' ? BRAND_TEAL : '#1F8A5B'; ctx.beginPath(); ctx.arc(ix, 0, h * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    if (kind === 'info') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ix, 0, 3, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(ix - 4.5, 0.5); ctx.lineTo(ix - 1, 4); ctx.lineTo(ix + 5, -3.5); ctx.stroke(); }
    ctx.fillStyle = kind === 'info' ? '#F5F7F6' : NAVY; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, ix + h * 0.42, 1);
    ctx.restore();
  }
}
