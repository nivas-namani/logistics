// The hero: one carton of cotton binding. Drawn at its bottom-centre (x, y).
import { shade } from '../engine/math.js';
export const PARCEL = { w: 46, h: 34, depth: 7 };

export function drawParcel(ctx, pr, x, y, o = {}) {
  const { w, h, depth } = PARCEL;
  const rot = o.rot || 0;
  ctx.save();
  ctx.translate(x, y); if (rot) ctx.rotate(rot);
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  if (o.shadow) pr.shadow(0, 0, 30, 5, 0.25);
  const x0 = -w / 2;
  // top face (seen slightly from above for depth)
  ctx.fillStyle = '#D6A773';
  ctx.beginPath(); ctx.moveTo(x0, h); ctx.lineTo(x0 + w, h); ctx.lineTo(x0 + w + depth * 0.6, h + depth); ctx.lineTo(x0 + depth * 0.6, h + depth); ctx.closePath(); ctx.fill();
  // tape across the top
  ctx.fillStyle = '#B98448';
  ctx.beginPath(); ctx.moveTo(-3, h); ctx.lineTo(3, h); ctx.lineTo(3 + depth * 0.6, h + depth); ctx.lineTo(-3 + depth * 0.6, h + depth); ctx.closePath(); ctx.fill();
  // right face
  ctx.fillStyle = '#A9773F';
  ctx.beginPath(); ctx.moveTo(x0 + w, 0); ctx.lineTo(x0 + w + depth * 0.6, depth); ctx.lineTo(x0 + w + depth * 0.6, h + depth); ctx.lineTo(x0 + w, h); ctx.closePath(); ctx.fill();
  // front face
  pr.rect(x0, 0, w, h, '#C8925A');
  pr.rect(x0, h - 1.5, w, 1.5, shade('#C8925A', 1.12));
  pr.rect(-3, h - 9, 6, 9, '#B98448'); // tape flap
  // shipping label with barcode
  pr.rect(x0 + 4, 5, 22, 16, '#F7F8F6');
  pr.rect(x0 + 4, 18, 22, 3, '#0F766E');
  for (let i = 0, bx = x0 + 6; i < 13; i++) { const bw = (i * 7) % 3 === 0 ? 1.4 : 0.7; pr.rect(bx, 8, bw, 8, '#0E1B26'); bx += bw + 0.8; }
  // handling arrows
  ctx.strokeStyle = 'rgba(19,33,44,.55)'; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(x0 + 33, 12); ctx.lineTo(x0 + 33, 20); ctx.moveTo(x0 + 31, 18); ctx.lineTo(x0 + 33, 20.5); ctx.lineTo(x0 + 35, 18);
  ctx.moveTo(x0 + 38, 12); ctx.lineTo(x0 + 38, 20); ctx.moveTo(x0 + 36, 18); ctx.lineTo(x0 + 38, 20.5); ctx.lineTo(x0 + 40, 18); ctx.stroke();
  if (o.highlight) {
    ctx.strokeStyle = `rgba(15,118,110,${o.highlight})`; ctx.lineWidth = 2.2;
    ctx.strokeRect(x0 - 3, -3, w + 6 + depth * 0.6, h + 6 + depth);
  }
  ctx.restore();
}

/** Dashed x-ray silhouette used when the parcel is hidden inside a vehicle. */
export function drawParcelGhost(ctx, pr, x, y, a, t, scale = 1) {
  if (a <= 0.01) return;
  const { w, h } = PARCEL;
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.globalAlpha *= a;
  ctx.fillStyle = 'rgba(15,118,110,0.22)'; ctx.fillRect(-w / 2, 0, w, h);
  ctx.setLineDash([5, 3.5]); ctx.lineDashOffset = -t * 12;
  ctx.strokeStyle = '#0F766E'; ctx.lineWidth = 2.2; ctx.strokeRect(-w / 2, 0, w, h);
  ctx.setLineDash([]);
  const pulse = (t * 0.9) % 1;
  ctx.globalAlpha *= (1 - pulse) * 0.8;
  ctx.strokeStyle = '#0F766E'; ctx.lineWidth = 2 / scale * scale;
  ctx.beginPath(); ctx.arc(0, h / 2, 30 + pulse * 46, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
