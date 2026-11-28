// The hero carton, lit like a product shot. Local units: 46 × 34 front face,
// origin at the bottom-centre, y up. brand (0..1) animates the Amicis cover on.
import { clamp, easeOutBack, seg, rng } from '../engine/math.js';

const W = 46, H = 34, DX = 7.5, DY = 8.5;
const NAVY = '#0E1B26', BRAND_TEAL = '#0F766E', WHITE = '#F7F8F6';
// deterministic cardboard fibres (same on every frame)
const FIBRES = (() => { const r = rng(17); return Array.from({ length: 70 }, () => ({ x: r() * W - W / 2, y: r() * H, l: 1 + r() * 3.5, a: (r() - 0.5) * 0.5, d: r() > 0.5 })); })();

function face(ctx, pts, fill) { ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); }
function lin(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }

export function drawBox(ctx, pr, brand = 0, opts = {}) {
  const x0 = -W / 2, x1 = W / 2;
  // ---- soft contact shadow (product-shot floor shadow)
  if (opts.shadow) {
    const g = ctx.createRadialGradient(DX * 0.4, 0, 0, DX * 0.4, 0, W * 0.75);
    g.addColorStop(0, `rgba(8,16,24,${0.38 * (opts.shadowA ?? 1)})`); g.addColorStop(1, 'rgba(8,16,24,0)');
    ctx.save(); ctx.translate(DX * 0.4, 0); ctx.scale(1, 0.16); ctx.translate(-DX * 0.4, 0);
    ctx.fillStyle = g; ctx.fillRect(-W, -W, W * 2 + DX, W * 2); ctx.restore();
  }
  // ---- right face (in shadow)
  face(ctx, [[x1, 0], [x1 + DX, DY], [x1 + DX, H + DY], [x1, H]], lin(ctx, x1, 0, x1 + DX, 0, [[0, '#9C6A36'], [1, '#86592D']]));
  // ---- top face (catches the key light)
  face(ctx, [[x0, H], [x1, H], [x1 + DX, H + DY], [x0 + DX, H + DY]], lin(ctx, 0, H, 0, H + DY, [[0, '#E2B580'], [1, '#D3A06A']]));
  // flap seam across the top
  ctx.strokeStyle = 'rgba(110,70,32,.45)'; ctx.lineWidth = 0.35;
  ctx.beginPath(); ctx.moveTo(x0 + DX * 0.5, H + DY * 0.5); ctx.lineTo(x1 + DX * 0.5, H + DY * 0.5); ctx.stroke();
  // ---- front face: light falls from the upper left
  face(ctx, [[x0, 0], [x1, 0], [x1, H], [x0, H]], lin(ctx, x0, H, x1, 0, [[0, '#D6A26A'], [0.55, '#C48D55'], [1, '#B07A43']]));
  // cardboard fibres
  ctx.lineWidth = 0.18;
  for (const f of FIBRES) { ctx.strokeStyle = f.d ? 'rgba(90,56,24,.18)' : 'rgba(255,236,206,.16)'; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + Math.cos(f.a) * f.l, f.y + Math.sin(f.a) * f.l); ctx.stroke(); }
  // corrugation ridge hints + edge highlights + ambient occlusion at the base
  ctx.fillStyle = 'rgba(255,240,215,.22)'; ctx.fillRect(x0, H - 0.6, W, 0.6);
  ctx.fillStyle = 'rgba(255,240,215,.14)'; ctx.fillRect(x0, 0, 0.5, H);
  ctx.fillStyle = lin(ctx, 0, 0, 0, 4, [[0, 'rgba(40,22,8,.28)'], [1, 'rgba(40,22,8,0)']]); ctx.fillRect(x0, 0, W, 4);
  ctx.strokeStyle = 'rgba(70,40,14,.35)'; ctx.lineWidth = 0.3;
  ctx.beginPath(); ctx.moveTo(x1, 0); ctx.lineTo(x1, H); ctx.stroke();
  // ---- kraft tape (front flap + top), slightly translucent with a gloss streak
  const tape = (c, gloss) => {
    ctx.fillStyle = c; ctx.fillRect(-3.2, H - 8.5, 6.4, 8.5);
    face(ctx, [[-3.2, H], [3.2, H], [3.2 + DX, H + DY], [-3.2 + DX, H + DY]], c);
    ctx.fillStyle = gloss; ctx.fillRect(-1.6, H - 8.5, 0.9, 8.5);
    face(ctx, [[-1.6, H], [-0.7, H], [-0.7 + DX, H + DY], [-1.6 + DX, H + DY]], gloss);
  };
  tape('rgba(170,118,58,.9)', 'rgba(255,230,190,.25)');
  // ---- plain shipping label + handling marks (covered once branded)
  ctx.fillStyle = 'rgba(30,18,8,.18)'; ctx.fillRect(x0 + 4.3, 9.6, 17, 13);
  pr.rect(x0 + 4, 10, 17, 13, WHITE);
  for (let i = 0, bx = x0 + 5.5; i < 11; i++) { const bw = i % 3 === 0 ? 1.1 : 0.55; pr.rect(bx, 12, bw, 6.5, NAVY); bx += bw + 0.62; }
  pr.rect(x0 + 5.5, 19.5, 10, 1, '#53636E');
  ctx.strokeStyle = 'rgba(19,33,44,.55)'; ctx.lineWidth = 0.7;
  for (const ax of [x1 - 11, x1 - 6]) { ctx.beginPath(); ctx.moveTo(ax, 11); ctx.lineTo(ax, 18); ctx.moveTo(ax - 1.8, 16.2); ctx.lineTo(ax, 18.4); ctx.lineTo(ax + 1.8, 16.2); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(x1 - 12, 9.5); ctx.lineTo(x1 - 4.5, 9.5); ctx.stroke();

  if (brand <= 0.001) return;
  // ---- Amicis cover: band drops in with a bounce, tape seals, label pops on
  const drop = easeOutBack(clamp(brand / 0.55));
  const off = (1 - drop) * 26;
  ctx.save(); ctx.globalAlpha *= clamp(brand / 0.2);
  ctx.save(); ctx.beginPath(); ctx.rect(x0 - 1, -1, W + DX + 2, H + DY + 30); ctx.clip();
  // printed band: satin finish with a soft sheen
  face(ctx, [[x0, 8 + off], [x1, 8 + off], [x1, 26 + off], [x0, 26 + off]], lin(ctx, x0, 26 + off, x1, 8 + off, [[0, '#1C3142'], [0.5, NAVY], [1, '#0F1B24']]));
  ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(x0, 22 + off, W, 3);
  pr.rect(x0, 8 + off, W, 1.3, BRAND_TEAL); pr.rect(x0, 24.7 + off, W, 1.3, BRAND_TEAL);
  face(ctx, [[x1, 8 + off], [x1 + DX, 8 + DY + off], [x1 + DX, 26 + DY + off], [x1, 26 + off]], '#0B151C');
  face(ctx, [[x1, 8 + off], [x1 + DX, 8 + DY + off], [x1 + DX, 9.3 + DY + off], [x1, 9.3 + off]], '#B9501C');
  face(ctx, [[x1, 24.7 + off], [x1 + DX, 24.7 + DY + off], [x1 + DX, 26 + DY + off], [x1, 26 + off]], '#B9501C');
  // logo mark + wordmark
  const lx = x0 + 5, ly = 11.5 + off;
  pr.rrect(lx, ly, 11, 11, 2.4, WHITE);
  ctx.strokeStyle = NAVY; ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(lx + 2.8, ly + 2.6); ctx.lineTo(lx + 5.5, ly + 8.2); ctx.lineTo(lx + 8.2, ly + 2.6); ctx.stroke();
  pr.circle(lx + 8.4, ly + 2.6, 1.05, BRAND_TEAL);
  pr.text('AMICIS', lx + 13.6, ly + 4.2, 8.4, WHITE, 900, 'display', 'left', 0.4);
  pr.text('LOGISTICS', lx + 13.8, ly + 1.2, 2.3, 'rgba(245,247,246,.75)', 500, 'mono', 'left', 0.45);
  ctx.restore();
  // teal branded tape across the top
  const tp = seg(brand, 0.5, 0.78);
  if (tp > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(x0 - 4, H - 9, (W + DX + 8) * tp, DY + 12); ctx.clip();
    tape(BRAND_TEAL, 'rgba(255,255,255,.28)');
    pr.text('AMICIS', -2.6 + DX * 0.5, H + DY * 0.42, 1.6, 'rgba(255,255,255,.85)', 900, 'display');
    ctx.restore();
  }
  // scan label on the right face
  const lab = easeOutBack(seg(brand, 0.76, 1));
  if (lab > 0.01) {
    ctx.save(); ctx.translate(x1 + DX * 0.5, 3 + DY * 0.5); ctx.scale(lab, lab);
    ctx.transform(1, DY / DX, 0, 1, 0, 0);
    pr.rect(-2.8, 0, 5.6, 4.8, WHITE);
    for (let i = 0; i < 5; i++) pr.rect(-2.2 + i * 1, 1, 0.5, 3, NAVY);
    ctx.restore();
  }
  ctx.restore();
}

// ---- small props that float around the carton on the packing page
export function drawProp(ctx, pr, kind) {
  if (kind === 'tape') {          // roll of Amicis packing tape
    pr.ellipse(0, 0, 9, 9, BRAND_TEAL); pr.ellipse(0, 0, 9, 9, 'rgba(0,0,0,.0)');
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.arc(0, 0, 9, -0.3, Math.PI * 0.7); ctx.arc(0, 0, 5.2, Math.PI * 0.7, -0.3, true); ctx.fill();
    pr.circle(0, 0, 5, '#E9DCC6'); pr.circle(0, 0, 3.6, NAVY);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(0, 0, 8, 1.9, 2.6); ctx.arc(0, 0, 6.2, 2.6, 1.9, true); ctx.fill();
    ctx.fillStyle = BRAND_TEAL; ctx.beginPath(); ctx.moveTo(7, -4); ctx.lineTo(16, -10); ctx.lineTo(17.5, -7); ctx.lineTo(8.6, -1.2); ctx.closePath(); ctx.fill();
  } else if (kind === 'label') {  // scan label sticker
    pr.rrect(-8, -5.5, 16, 11, 1.2, WHITE);
    pr.rect(-8, 3.2, 16, 2.3, BRAND_TEAL);
    for (let i = 0, x = -6.5; i < 10; i++) { const w = i % 3 === 0 ? 0.9 : 0.45; pr.rect(x, -3.8, w, 5.6, NAVY); x += w + 0.55; }
  } else if (kind === 'fragile') { // handle-with-care sticker
    pr.circle(0, 0, 7.5, '#F5F1E8'); ctx.strokeStyle = '#C9372A'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 6.3, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#C9372A'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-2.2, 3.5); ctx.lineTo(-2.2, -2.2); ctx.moveTo(-3.8, 1.8); ctx.lineTo(-2.2, 3.6); ctx.lineTo(-0.6, 1.8); ctx.moveTo(2.2, 3.5); ctx.lineTo(2.2, -2.2); ctx.moveTo(0.6, 1.8); ctx.lineTo(2.2, 3.6); ctx.lineTo(3.8, 1.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, -3.8); ctx.lineTo(4, -3.8); ctx.stroke();
  }
}
