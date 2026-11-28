// Vehicles and heavy equipment. All drawn in local space then placed in the world.
// Freight carriers (ship, aircraft) wear neutral carrier livery: Amicis is the
// forwarder that books them, so only the van, container label and ULD tag carry
// the brand.
import { clamp, lerp, shade } from '../engine/math.js';
import { rr } from '../engine/view.js';
import { drawParcel } from './parcel.js';

const NAVY = '#0E1B26', BRAND_TEAL = '#0F766E', WHITE = '#F5F7F6';

// ------------------------------------------------------------------ wheels
export function wheel(ctx, pr, x, y, r, ang, rim = '#C9D1D5') {
  pr.circle(x, y, r, '#1A2026');
  pr.circle(x, y, r * 0.86, '#252D34');
  pr.circle(x, y, r * 0.56, rim);
  ctx.save(); ctx.translate(x, y); ctx.rotate(-ang);
  ctx.fillStyle = shade(rim, 0.72);
  for (let i = 0; i < 5; i++) { ctx.rotate(Math.PI * 2 / 5); ctx.beginPath(); ctx.ellipse(r * 0.3, 0, r * 0.13, r * 0.07, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  pr.circle(x, y, r * 0.16, shade(rim, 0.6));
}

// ------------------------------------------------------------------ VAN
export const VAN = { L: 540, rearDoorW: 82, floor: 66, bayX0: 18, bayX1: 372, cabX: 430 };

/**
 * o: { x, y, dist (for wheel spin), pitch, doors (0..1 rear open), cut (0..1 cutaway),
 *      cargo: fn(ctx) to draw cargo inside the bay, driver: 0..1, label, lights }
 */
export function drawVan(ctx, pr, o) {
  const L = VAN.L, ang = (o.dist || 0) / 34;
  ctx.save();
  ctx.translate(o.x, o.y || 0);
  pr.shadow(L / 2, 2, L * 0.62, 16, 0.3);
  ctx.translate(L * 0.5, 40); ctx.rotate(o.pitch || 0); ctx.translate(-L * 0.5, -40);

  const body = () => {
    ctx.beginPath();
    ctx.moveTo(2, 30); ctx.lineTo(2, 246); ctx.quadraticCurveTo(2, 258, 14, 258);
    ctx.lineTo(436, 258); ctx.quadraticCurveTo(466, 256, 478, 238);
    ctx.lineTo(518, 162); ctx.quadraticCurveTo(524, 150, 536, 144);
    ctx.quadraticCurveTo(546, 140, 546, 118); ctx.lineTo(546, 46); ctx.quadraticCurveTo(546, 30, 532, 30);
    ctx.closePath();
  };
  // open rear door (swings toward the viewer)
  const dO = clamp(o.doors || 0);
  if (dO > 0.01) {
    const a = dO * Math.PI * 0.55, w = VAN.rearDoorW * Math.sin(a), grow = 8 * Math.sin(a);
    ctx.fillStyle = '#C9D2D6';
    ctx.beginPath(); ctx.moveTo(2, 36); ctx.lineTo(2 - w, 36 - grow); ctx.lineTo(2 - w, 250 + grow); ctx.lineTo(2, 250); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#AEB9BE';
    ctx.beginPath(); ctx.moveTo(2 - w * 0.12, 150); ctx.lineTo(2 - w * 0.88, 150 - grow * 0.4); ctx.lineTo(2 - w * 0.88, 236 + grow * 0.8); ctx.lineTo(2 - w * 0.12, 236); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7F9AA6';
    ctx.beginPath(); ctx.moveTo(2 - w * 0.2, 162); ctx.lineTo(2 - w * 0.8, 162 - grow * 0.3); ctx.lineTo(2 - w * 0.8, 226 + grow * 0.6); ctx.lineTo(2 - w * 0.2, 226); ctx.closePath(); ctx.fill();
  }
  // body
  ctx.fillStyle = WHITE; body(); ctx.fill();
  ctx.save(); body(); ctx.clip();
  pr.rect(0, 30, 560, 22, '#DCE2E4');            // lower skirt shade
  pr.rect(0, 238, 440, 20, 'rgba(255,255,255,.6)');
  pr.rect(0, 112, 470, 14, BRAND_TEAL);              // brand band
  pr.rect(0, 108, 470, 4, NAVY);
  ctx.fillStyle = 'rgba(19,33,44,.06)'; ctx.fillRect(0, 30, 560, 228 * 0.42);
  // panel seams
  pr.rect(VAN.cabX - 6, 34, 2, 220, 'rgba(19,33,44,.18)');
  pr.rect(VAN.cabX + 70, 34, 2, 120, 'rgba(19,33,44,.14)');
  pr.rect(250, 40, 2, 214, 'rgba(19,33,44,.10)');
  ctx.restore();
  // wheel arches
  for (const wx of [100, 446]) { ctx.fillStyle = '#20282E'; ctx.beginPath(); ctx.arc(wx, 34, 46, 0, Math.PI); ctx.fill(); }
  // windows
  ctx.fillStyle = '#21323D';
  ctx.beginPath(); ctx.moveTo(VAN.cabX - 2, 168); ctx.lineTo(VAN.cabX - 2, 238); ctx.lineTo(474, 236); ctx.lineTo(510, 168); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  ctx.beginPath(); ctx.moveTo(VAN.cabX + 8, 172); ctx.lineTo(VAN.cabX + 30, 232); ctx.lineTo(VAN.cabX + 44, 232); ctx.lineTo(VAN.cabX + 22, 172); ctx.closePath(); ctx.fill();
  // driver silhouette
  if ((o.driver || 0) > 0.01) {
    ctx.save(); ctx.globalAlpha *= o.driver;
    ctx.beginPath(); ctx.moveTo(VAN.cabX - 2, 168); ctx.lineTo(VAN.cabX - 2, 238); ctx.lineTo(474, 236); ctx.lineTo(510, 168); ctx.closePath(); ctx.clip();
    pr.rrect(VAN.cabX + 20, 150, 46, 46, 16, BRAND_TEAL);
    pr.rect(VAN.cabX + 20, 186, 46, 10, NAVY);
    pr.ellipse(VAN.cabX + 46, 212, 10, 12, '#B57A55');
    pr.rrect(VAN.cabX + 33, 218, 26, 10, 5, NAVY); pr.rect(VAN.cabX + 50, 218, 14, 3, NAVY);
    ctx.restore();
  }
  // windscreen edge
  ctx.strokeStyle = '#3A4B56'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(480, 236); ctx.lineTo(518, 164); ctx.stroke();
  // door handle, mirror
  pr.rrect(VAN.cabX + 8, 146, 18, 5, 2, '#9AA6AC');
  pr.rrect(476, 196, 12, 26, 3, NAVY);
  // lights
  pr.rrect(532, 104, 15, 22, 4, '#FFF1C9');
  pr.rrect(0, 132, 8, 70, 3, '#C9372A'); pr.rrect(0, 150, 8, 14, 2, '#F2A33A');
  // bumpers
  pr.rrect(526, 30, 26, 34, 6, '#2A343B');
  pr.rrect(-6, 30, 30, 26, 5, '#2A343B');
  // branding
  pr.text('AMICIS', 34, 152, 62, NAVY, 900, 'display', 'left', 1);
  pr.text('LOGISTICS', 36, 136, 13, '#53636E', 500, 'mono', 'left', 3);
  pr.text('FROM YOUR SUPPLIER TO YOUR DOOR', 36, 82, 12, '#53636E', 500, 'mono', 'left', 1);
  if (o.label) pr.text(o.label, 36, 214, 11, '#8A979E', 500, 'mono', 'left', 2);
  // chevron mark
  ctx.fillStyle = BRAND_TEAL; ctx.beginPath(); ctx.moveTo(300, 178); ctx.lineTo(352, 178); ctx.lineTo(376, 208); ctx.lineTo(352, 238); ctx.lineTo(300, 238); ctx.lineTo(324, 208); ctx.closePath(); ctx.fill();
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.moveTo(266, 178); ctx.lineTo(292, 178); ctx.lineTo(316, 208); ctx.lineTo(292, 238); ctx.lineTo(266, 238); ctx.lineTo(290, 208); ctx.closePath(); ctx.fill();
  // cutaway into cargo bay
  const cut = clamp(o.cut || 0);
  if (cut > 0.01) {
    ctx.save(); ctx.globalAlpha *= cut;
    ctx.beginPath(); rr(ctx, VAN.bayX0, 46, VAN.bayX1 - VAN.bayX0, 196, 10); ctx.save(); ctx.clip();
    pr.rect(VAN.bayX0, 46, 400, 200, '#2F3A42');
    pr.rect(VAN.bayX0, 46, 400, 20, '#3B474F');                 // floor
    pr.rect(VAN.bayX0, 62, 400, 4, '#56636B');
    for (let x = VAN.bayX0 + 60; x < VAN.bayX1; x += 110) pr.rect(x, 66, 5, 176, '#3E4A52'); // ribs
    pr.rect(VAN.bayX0, 150, 400, 5, '#4C5961');                 // shelf
    // racked parcels on the shelf (other shipments)
    const box = (x, y, w, h, c) => { pr.rect(x, y, w, h, c); pr.rect(x + w / 2 - 2, y + h - 6, 4, 6, shade(c, 0.85)); };
    box(VAN.bayX0 + 150, 155, 52, 38, '#B7864F'); box(VAN.bayX0 + 206, 155, 40, 30, '#A97B47'); box(VAN.bayX0 + 252, 155, 62, 44, '#C08F57');
    ctx.globalAlpha /= cut;
    if (o.cargo) o.cargo(ctx);
    ctx.restore();
    ctx.lineWidth = 3; ctx.strokeStyle = BRAND_TEAL; ctx.beginPath(); rr(ctx, VAN.bayX0, 46, VAN.bayX1 - VAN.bayX0, 196, 10); ctx.stroke();
    ctx.restore();
  }
  // wheels
  wheel(ctx, pr, 100, 34, 34, ang);
  wheel(ctx, pr, 446, 34, 34, ang);
  ctx.restore();
}

// ------------------------------------------------------------------ CONTAINER (20 ft)
export const BOX = { L: 606, H: 259 };
/** o: { x, y, color, ours, cut, doorsL, doorsR, cargo:fn, label } */
export function drawContainer(ctx, pr, o) {
  const { L, H } = BOX, c = o.color || '#2E6B85';
  ctx.save(); ctx.translate(o.x, o.y || 0);
  if (o.shadow) pr.shadow(L / 2, 0, L * 0.6, 12, 0.25);
  // open doors
  const door = (side, f) => {
    if (f <= 0.01) return;
    const a = f * Math.PI * 0.5, w = 118 * Math.sin(a), g = 10 * Math.sin(a);
    const x0 = side < 0 ? 0 : L;
    ctx.fillStyle = shade(c, 0.78);
    ctx.beginPath(); ctx.moveTo(x0, 4); ctx.lineTo(x0 + side * w, 4 - g); ctx.lineTo(x0 + side * w, H - 4 + g); ctx.lineTo(x0, H - 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shade(c, 0.6); ctx.lineWidth = 3;
    for (const k of [0.3, 0.7]) { ctx.beginPath(); ctx.moveTo(x0 + side * w * k, 10); ctx.lineTo(x0 + side * w * k, H - 10); ctx.stroke(); }
  };
  door(-1, o.doorsL || 0); door(1, o.doorsR || 0);
  pr.rect(0, 0, L, H, c);
  // corrugation
  ctx.fillStyle = shade(c, 0.86);
  for (let x = 14; x < L - 10; x += 16) ctx.fillRect(x, 10, 7, H - 20);
  pr.rect(0, 0, L, 10, shade(c, 0.7)); pr.rect(0, H - 10, L, 10, shade(c, 0.78));
  pr.rect(0, 0, 12, H, shade(c, 0.66)); pr.rect(L - 12, 0, 12, H, shade(c, 0.66));
  for (const [cx, cy] of [[0, 0], [L - 14, 0], [0, H - 12], [L - 14, H - 12]]) pr.rect(cx, cy, 14, 12, shade(c, 0.5));
  // cutaway
  const cut = clamp(o.cut || 0);
  if (cut > 0.01) {
    ctx.save(); ctx.globalAlpha *= cut;
    ctx.beginPath(); ctx.rect(16, 14, L - 32, H - 28); ctx.clip();
    pr.rect(16, 14, L, H, '#2A343B'); pr.rect(16, 14, L, 10, '#46535B');
    for (let x = 40; x < L; x += 70) pr.rect(x, 24, 3, H, '#323E46');
    // consolidated cargo from other shippers
    const B = [[26, 24, 70, 60, '#B7864F'], [26, 84, 70, 52, '#C49260'], [100, 24, 64, 76, '#A97B47'], [168, 24, 80, 56, '#BE8C56'], [168, 80, 80, 50, '#B07E4B'], [100, 100, 64, 44, '#C99A63']];
    if (o.full) B.push([300, 24, 90, 70, '#B98953'], [300, 94, 90, 60, '#AD7D48'], [394, 24, 80, 90, '#C2915B'], [478, 24, 92, 64, '#B4834E']);
    for (const b of B) { pr.rect(b[0], b[1], b[2], b[3], b[4]); pr.rect(b[0] + b[2] / 2 - 3, b[1] + b[3] - 8, 6, 8, shade(b[4], 0.85)); }
    ctx.globalAlpha /= cut;
    if (o.cargo) o.cargo(ctx);
    ctx.restore();
    ctx.strokeStyle = BRAND_TEAL; ctx.lineWidth = 4 * cut; ctx.strokeRect(16, 14, L - 32, H - 28);
  }
  if (o.label !== false && cut < 0.6) {
    ctx.save(); ctx.globalAlpha *= 1 - cut;
    if (o.ours) {
      pr.rect(L - 210, 40, 170, 62, WHITE);
      pr.text('AMICIS', L - 198, 76, 30, NAVY, 900, 'display');
      pr.text('LOGISTICS', L - 196, 52, 11, '#53636E', 500, 'mono', 'left', 3);
      pr.rect(L - 74, 58, 26, 26, BRAND_TEAL);
    }
    ctx.restore();
  }
  if (o.seal) { pr.rect(-4, H * 0.45, 8, 22, '#E2C341'); }
  ctx.restore();
}

// ------------------------------------------------------------------ TRUCK (tractor + skeletal chassis)
export const TRUCK = { L: 980 };
/** Tractor faces right; chassis deck from x=0 to 660 at y=118. Container sits at x=24.
 *  o: { x, y, dist, driver, cab, cabDx (tractor offset when unhitched), cabDist, legs (0..1 landing legs), container:fn } */
export function drawTruck(ctx, pr, o) {
  const ang = (o.dist || 0) / 50, cabDx = o.cabDx || 0, legs = clamp(o.legs || 0);
  ctx.save(); ctx.translate(o.x, o.y || 0);
  pr.shadow(340, 2, 380, 14, 0.28);
  // skeletal trailer chassis
  pr.rect(0, 92, 690, 26, '#2B353C'); pr.rect(0, 84, 690, 8, '#1E262B');
  pr.rect(640, 70, 40, 30, '#2B353C');
  // landing legs (lowered when the tractor unhitches)
  if (legs > 0.01) { const h = 84 * legs; pr.rect(560, 84 - h, 16, h, '#5B666D'); pr.rect(548, 84 - h - 4 + (1 - legs) * 4, 40, 8, '#3B474F'); }
  wheel(ctx, pr, 120, 48, 46, ang); wheel(ctx, pr, 230, 48, 46, ang);
  ctx.restore();
  if (o.container) o.container(ctx); // world space, sits on the chassis
  // tractor unit
  ctx.save(); ctx.translate(o.x + cabDx, o.y || 0);
  const cang = (o.dist || 0) / 50 + (o.cabDist || 0) / 48;
  pr.shadow(840, 2, 180, 12, 0.28);
  ctx.fillStyle = o.cab || '#E9EDEE';
  ctx.beginPath(); ctx.moveTo(700, 60); ctx.lineTo(700, 330); ctx.quadraticCurveTo(700, 346, 716, 346); ctx.lineTo(930, 346); ctx.quadraticCurveTo(962, 346, 966, 316); ctx.lineTo(978, 170); ctx.lineTo(978, 60); ctx.closePath(); ctx.fill();
  pr.rect(690, 60, 290, 40, '#2B353C');
  pr.rect(700, 150, 278, 8, BRAND_TEAL);
  ctx.fillStyle = '#21323D'; ctx.beginPath(); ctx.moveTo(850, 196); ctx.lineTo(850, 318); ctx.lineTo(950, 318); ctx.lineTo(964, 196); ctx.closePath(); ctx.fill();
  pr.rect(730, 196, 100, 120, 'rgba(33,50,61,.92)');
  if (o.driver) { pr.ellipse(900, 262, 12, 14, '#8E5F42'); pr.rrect(880, 210, 46, 40, 14, '#33414C'); }
  pr.rrect(960, 100, 22, 30, 4, '#FFF1C9');
  pr.rect(712, 330, 14, 60, '#9AA6AC'); // exhaust
  pr.rect(680, 96, 40, 10, '#1E262B');  // fifth wheel
  wheel(ctx, pr, 760, 48, 48, cang); wheel(ctx, pr, 900, 48, 48, cang);
  ctx.restore();
}

// ------------------------------------------------------------------ ULD (AKE) + dolly + tug
export const ULD = { W: 156, H: 163 };
export function drawULD(ctx, pr, o) {
  const { W, H } = ULD;
  ctx.save(); ctx.translate(o.x, o.y || 0);
  const shape = () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 110); ctx.lineTo(W - 40, H); ctx.lineTo(0, H); ctx.closePath(); };
  ctx.fillStyle = '#C6CDD1'; shape(); ctx.fill();
  ctx.save(); shape(); ctx.clip();
  pr.rect(0, 0, W, 8, '#8E999F');
  ctx.fillStyle = '#B4BDC2'; for (let x = 10; x < W; x += 24) ctx.fillRect(x, 8, 3, H);
  // interior visible through the open curtain
  const open = clamp(o.open ?? 1);
  pr.rect(8, 10, W - 16, (H - 22) * 1, '#39444B');
  if (o.cargo) o.cargo(ctx);
  // curtain (comes down from top)
  const ch = (H - 18) * (1 - open);
  pr.rect(6, H - 8 - ch, W - 12, ch, '#3E6D84');
  ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let y = H - 8 - ch + 10; y < H - 8; y += 22) ctx.fillRect(6, y, W - 12, 3);
  ctx.restore();
  pr.rect(0, 0, W, 6, '#6D787E');
  if (o.tag) { pr.rect(W - 46, 60, 34, 22, WHITE); pr.rect(W - 46, 76, 34, 6, BRAND_TEAL); }
  ctx.restore();
}
export function drawDolly(ctx, pr, o) {
  ctx.save(); ctx.translate(o.x, o.y || 0);
  pr.shadow(95, 0, 120, 8, 0.25);
  pr.rect(0, 30, 190, 16, '#3B474F'); pr.rect(0, 46, 190, 6, '#2A343B');
  for (let x = 10; x < 186; x += 18) pr.circle(x, 49, 3, '#7D8A92');
  pr.rect(-60, 34, 62, 6, '#2A343B');
  wheel(ctx, pr, 30, 16, 16, (o.dist || 0) / 16); wheel(ctx, pr, 160, 16, 16, (o.dist || 0) / 16);
  ctx.restore();
}
export function drawTug(ctx, pr, o) {
  ctx.save(); ctx.translate(o.x, o.y || 0);
  pr.shadow(110, 0, 140, 10, 0.25);
  pr.rrect(0, 26, 220, 70, 10, '#E9B43A');
  pr.rect(0, 26, 220, 14, '#C9952A');
  pr.rrect(120, 96, 80, 90, 6, 'rgba(33,50,61,.25)');
  pr.rect(118, 96, 6, 96, '#2A343B'); pr.rect(196, 96, 6, 96, '#2A343B'); pr.rect(112, 188, 96, 8, '#2A343B');
  if (o.driver) { pr.ellipse(160, 140, 11, 13, '#C48A62'); pr.rrect(140, 96, 40, 36, 12, BRAND_TEAL); pr.rrect(150, 150, 22, 8, 4, '#E9B43A'); }
  pr.rect(-14, 40, 16, 8, '#2A343B');
  wheel(ctx, pr, 50, 26, 26, (o.dist || 0) / 26); wheel(ctx, pr, 175, 26, 26, (o.dist || 0) / 26);
  pr.rrect(212, 60, 10, 16, 3, '#FFF1C9');
  ctx.restore();
}
/** Scissor high-loader. Platform deck top at height h. */
export function drawLoader(ctx, pr, o) {
  const h = o.h;
  ctx.save(); ctx.translate(o.x, o.y || 0);
  pr.shadow(160, 0, 200, 10, 0.25);
  pr.rect(0, 20, 330, 34, '#E9B43A'); pr.rect(0, 20, 330, 8, '#C9952A');
  wheel(ctx, pr, 40, 20, 20, 0); wheel(ctx, pr, 290, 20, 20, 0);
  // scissor
  ctx.strokeStyle = '#3B474F'; ctx.lineWidth = 10;
  const top = h - 16;
  ctx.beginPath(); ctx.moveTo(40, 54); ctx.lineTo(290, top); ctx.moveTo(290, 54); ctx.lineTo(40, top); ctx.stroke();
  pr.rect(10, top, 310, 16, '#3B474F'); pr.rect(10, top + 12, 310, 4, '#7D8A92');
  for (let x = 18; x < 318; x += 20) pr.circle(x, top + 14, 3, '#9AA6AC');
  ctx.restore();
}

// ------------------------------------------------------------------ GANTRY CRANE (ship-to-shore)
/**
 * Crane in local space with seaside leg at x=0 (boom reaches +x * side).
 * o: { x, side (+1 boom right / -1 boom left), trolley (local x), hoist (spreader bottom y), load:fn }
 */
export function drawCrane(ctx, pr, o) {
  const s = o.side || 1;
  const col = '#2F6F8F', dk = '#22526A';
  ctx.save(); ctx.translate(o.x, 0); ctx.scale(s, 1);
  const portalH = 1500, boomY = 3100, legGap = 1600;
  // legs (A-frame portal)
  const leg = (x) => { pr.rect(x - 40, 0, 80, boomY + 60, col); pr.rect(x - 40, 0, 20, boomY + 60, dk); };
  leg(-legGap); leg(0);
  pr.rect(-legGap - 40, portalH, legGap + 80, 90, col);
  pr.rect(-legGap - 40, portalH + 70, legGap + 80, 20, dk);
  ctx.strokeStyle = dk; ctx.lineWidth = 24;
  ctx.beginPath(); ctx.moveTo(-legGap, portalH + 90); ctx.lineTo(0, boomY - 40); ctx.moveTo(0, portalH + 90); ctx.lineTo(-legGap, boomY - 40); ctx.stroke();
  // apex + stays
  pr.rect(-legGap * 0.55 - 40, boomY + 60, 80, 900, col);
  ctx.strokeStyle = '#1D4458'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(-legGap * 0.55, boomY + 940); ctx.lineTo(4400, boomY + 60); ctx.moveTo(-legGap * 0.55, boomY + 940); ctx.lineTo(1800, boomY + 60); ctx.moveTo(-legGap * 0.55, boomY + 940); ctx.lineTo(-legGap - 1000, boomY + 60); ctx.stroke();
  // boom + backreach girder
  pr.rect(-legGap - 1200, boomY, legGap + 1200 + 5200, 120, col);
  pr.rect(-legGap - 1200, boomY, legGap + 1200 + 5200, 26, dk);
  ctx.strokeStyle = 'rgba(19,33,44,.35)'; ctx.lineWidth = 8;
  ctx.beginPath(); for (let x = -legGap - 1180; x < 5200; x += 160) { ctx.moveTo(x, boomY + 10); ctx.lineTo(x + 80, boomY + 110); ctx.lineTo(x + 160, boomY + 10); } ctx.stroke();
  // machinery house + cabin
  pr.rect(-legGap - 1100, boomY + 120, 900, 380, '#E9EDEE'); pr.rect(-legGap - 1100, boomY + 120, 900, 40, '#C9D1D5');
  pr.text('PORT', -legGap - 1060 + (s < 0 ? 0 : 0), boomY + 330, 1, 'transparent');
  // trolley + spreader
  const tx = o.trolley;
  pr.rect(tx - 180, boomY - 120, 360, 120, '#E9EDEE'); pr.rect(tx - 180, boomY - 120, 360, 30, '#C9D1D5');
  pr.rrect(tx - 120, boomY - 300, 240, 180, 14, '#E9EDEE');
  pr.rect(tx - 100, boomY - 270, 200, 90, '#21323D');
  const hy = o.hoist;
  ctx.strokeStyle = '#2A343B'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(tx - 130, boomY - 120); ctx.lineTo(tx - 250, hy + 40); ctx.moveTo(tx + 130, boomY - 120); ctx.lineTo(tx + 250, hy + 40); ctx.stroke();
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(tx - 60, boomY - 120); ctx.lineTo(tx - 120, hy + 40); ctx.moveTo(tx + 60, boomY - 120); ctx.lineTo(tx + 120, hy + 40); ctx.stroke();
  // spreader frame
  pr.rect(tx - 320, hy, 640, 40, '#E9B43A'); pr.rect(tx - 320, hy, 640, 10, '#C9952A');
  pr.rect(tx - 320, hy - 16, 26, 16, '#2A343B'); pr.rect(tx + 294, hy - 16, 26, 16, '#2A343B');
  ctx.restore();
  // load drawn in world space by caller
  if (o.load) o.load(ctx);
}

// ------------------------------------------------------------------ SHIP (container feeder)
export const SHIP = { L: 4600, deck: 360 };
/** Bow faces +x. y=0 is the waterline. o: { x, roll, bob, stacks:fn, wake } */
export function drawShip(ctx, pr, o) {
  const L = SHIP.L, D = SHIP.deck;
  ctx.save(); ctx.translate(o.x, o.bob || 0);
  ctx.translate(L / 2, 0); ctx.rotate(o.roll || 0); ctx.translate(-L / 2, 0);
  // superstructure (stern)
  const sx = 260;
  pr.rect(sx, D, 600, 860, '#F1F3F2');
  pr.rect(sx, D, 600, 40, '#D6DCDE');
  for (let y = D + 120; y < D + 820; y += 150) { pr.rect(sx + 30, y, 540, 54, '#21323D'); for (let x = sx + 40; x < sx + 560; x += 60) pr.rect(x, y + 6, 46, 42, '#2C4250'); }
  pr.rect(sx - 80, D + 820, 760, 60, '#E3E7E8'); // bridge wings
  pr.rect(sx + 380, D + 880, 120, 260, '#C9372A'); pr.rect(sx + 380, D + 1080, 120, 60, '#1D2B36'); // funnel
  pr.rect(sx + 120, D + 880, 18, 300, '#9AA6AC'); pr.rect(sx + 70, D + 1120, 120, 12, '#9AA6AC');
  // cargo
  if (o.stacks) o.stacks(ctx);
  // hull
  const hull = () => {
    ctx.beginPath();
    ctx.moveTo(0, D); ctx.lineTo(L - 320, D); ctx.quadraticCurveTo(L - 60, D + 20, L, D + 70);
    ctx.lineTo(L - 140, -120); ctx.quadraticCurveTo(L - 260, -260, L - 600, -260);
    ctx.lineTo(220, -260); ctx.quadraticCurveTo(40, -240, 30, 40); ctx.lineTo(0, 120); ctx.closePath();
  };
  ctx.fillStyle = '#1D2B36'; hull(); ctx.fill();
  ctx.save(); hull(); ctx.clip();
  pr.rect(-10, -300, L + 20, 300, '#9E3A2E');          // antifouling below waterline
  pr.rect(-10, -10, L + 20, 30, '#F1F3F2');           // boot-top line
  pr.rect(-10, D - 40, L + 20, 40, '#26384A');
  ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(-10, 160, L + 20, 140);
  // draft marks
  for (let y = 40; y < 240; y += 60) pr.rect(L - 360, y, 26, 10, '#F1F3F2');
  ctx.restore();
  // railing
  ctx.strokeStyle = '#9AA6AC'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, D + 60); ctx.lineTo(L - 300, D + 60); ctx.stroke();
  // mast at bow
  pr.rect(L - 520, D, 22, 520, '#E3E7E8'); pr.rect(L - 560, D + 440, 100, 14, '#E3E7E8');
  ctx.restore();
}
// ------------------------------------------------------------------ FREIGHTER AIRCRAFT
// Twin-engine wide-body freighter in true side profile (proportions modelled on
// common 767F / 777F-class freighters): radome nose, stepped cockpit glazing, no
// passenger windows, forward main-deck cargo door, high-bypass engines hung
// ahead of a swept wing, six-wheel main bogie, twin-wheel nose gear.
export const PLANE = { L: 3900, fuseY: 520, R: 270, door: [2880, 3240] };
const GEAR = 1950;      // main-gear contact point (local x) — pitch pivot
const NOSE_GEAR = 3360;

/**
 * Nose faces +x; local origin at the main-gear contact point.
 * o: { x, y, pitch, roll, gear (0..1), view (camera elevation), door (0..1),
 *      cut (main-deck cutaway), cargo:fn(ctx), spin, lights, livery }
 */
export function drawPlane(ctx, pr, o) {
  const { L, fuseY, R } = PLANE;
  const top = fuseY + R, belly = fuseY - R;           // 790 / 250
  const liv = o.livery || '#1E5A73';
  const k = Math.sin((o.view ?? 0.1) + (o.roll || 0)); // planform visibility (+ = seen from above)
  ctx.save();
  ctx.translate(o.x, o.y || 0); ctx.rotate(o.pitch || 0); ctx.translate(-GEAR, 0);

  // ---------------- geometry helpers
  const span = 1850, rootLE = 2480, rootTE = 1520, wingY = belly + 70;
  const tipY = side => wingY + span * (0.1 * 0.8 - side * k);        // dihedral + view/roll
  const tipLE = rootLE - span * 0.62, tipTE = tipLE - 300;
  const wing = (side, c, c2) => {
    const ty = tipY(side);
    const th = 34;                                     // visible wing thickness when edge-on
    ctx.fillStyle = c; ctx.beginPath();
    ctx.moveTo(rootLE, wingY + th); ctx.quadraticCurveTo(rootLE - 200, wingY + th, tipLE, ty + 10);
    ctx.lineTo(tipTE, ty); ctx.lineTo(rootTE, wingY - 6); ctx.lineTo(rootTE + 120, wingY - 14);
    ctx.quadraticCurveTo(rootLE - 40, wingY - 18, rootLE, wingY + th); ctx.closePath(); ctx.fill();
    // flap track fairings + winglet
    ctx.fillStyle = c2;
    for (const f of [0.3, 0.55]) { const fx = rootTE + (tipTE - rootTE) * f, fy = wingY + (ty - wingY) * f; ctx.beginPath(); ctx.ellipse(fx + 60, fy - 14, 70, 14, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(tipTE + 10, ty); ctx.lineTo(tipLE, ty + 10); ctx.lineTo(tipLE - 90, ty + 110); ctx.lineTo(tipTE - 40, ty + 100); ctx.closePath(); ctx.fill();
  };
  const engine = (side, near) => {
    const f = 0.34, cx = rootLE - span * 0.62 * f + 260, wy = wingY + (tipY(side) - wingY) * f;
    const cy = wy - 112, ln = 600, r = 138;
    const body = near ? '#D8DEE1' : '#AEB8BD', dk = near ? '#9AA6AC' : '#7D8A92';
    ctx.save(); ctx.translate(cx, cy);
    // pylon
    ctx.fillStyle = dk; ctx.beginPath(); ctx.moveTo(-220, r - 30); ctx.lineTo(160, r - 20); ctx.lineTo(60, 140); ctx.lineTo(-330, 132); ctx.closePath(); ctx.fill();
    // exhaust nozzle + plug
    ctx.fillStyle = near ? '#8E999F' : '#6F7A80'; ctx.beginPath(); ctx.moveTo(-ln / 2 + 10, -r * 0.82); ctx.lineTo(-ln / 2 - 120, -r * 0.5); ctx.lineTo(-ln / 2 - 120, r * 0.5); ctx.lineTo(-ln / 2 + 10, r * 0.82); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4B575F'; ctx.beginPath(); ctx.moveTo(-ln / 2 - 120, -r * 0.35); ctx.lineTo(-ln / 2 - 220, 0); ctx.lineTo(-ln / 2 - 120, r * 0.35); ctx.closePath(); ctx.fill();
    // nacelle (slight barrel shape)
    ctx.fillStyle = body; ctx.beginPath();
    ctx.moveTo(ln / 2, -r); ctx.quadraticCurveTo(0, -r - 18, -ln / 2, -r * 0.84);
    ctx.lineTo(-ln / 2, r * 0.84); ctx.quadraticCurveTo(0, r + 18, ln / 2, r); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(19,33,44,.10)'; ctx.fillRect(-ln / 2, -r * 0.84, ln, r * 0.7);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-ln / 2 + 40, r * 0.35, ln - 80, 22);
    ctx.fillStyle = liv; ctx.fillRect(-ln / 2 + 60, -14, ln - 160, 18);
    // intake lip
    pr.ellipse(ln / 2, 0, 36, r, near ? '#EEF1F2' : '#C9D1D5');
    pr.ellipse(ln / 2 + 6, 0, 22, r * 0.84, '#2A343B');
    pr.ellipse(ln / 2 + 10, 0, 10, r * 0.28, '#9AA6AC');
    ctx.restore();
  };
  const hstab = (side, c) => {
    const sp = 640, ty = 640 + sp * (0.1 - side * k);
    ctx.fillStyle = c; ctx.beginPath();
    ctx.moveTo(640, 650); ctx.lineTo(640 - sp * 0.7, ty + 8); ctx.lineTo(640 - sp * 0.7 - 190, ty); ctx.lineTo(70, 630); ctx.lineTo(140, 615); ctx.closePath(); ctx.fill();
  };

  // ---------------- landing gear
  const g = clamp(o.gear ?? 1);
  const spin = o.spin || 0;
  const mainGear = (dx, near) => {
    if (g < 0.06) return;
    const wr = 58, axle = lerp(belly + 20, wr, g);
    const sx = GEAR + dx;
    const strut = near ? '#5B666D' : '#46525A', chrome = near ? '#C9D1D5' : '#9AA6AC';
    pr.rect(sx - 18, axle + 40, 36, Math.max(0, belly + 10 - (axle + 40)), strut);               // main strut
    pr.rect(sx - 12, axle + 30, 24, Math.min(90, Math.max(0, belly - axle - 30)) * g, chrome);    // oleo
    ctx.strokeStyle = strut; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(sx, axle + 150 * g); ctx.lineTo(sx + 160, belly + 10); ctx.stroke(); // side brace
    pr.rrect(sx - 150, axle - 10, 300, 22, 8, strut);                                              // bogie beam
    for (const wx of [-118, 0, 118]) wheel(ctx, pr, sx + wx, axle, wr, spin, near ? '#AEB8BD' : '#7D8A92');
  };
  const noseGear = (dx, near) => {
    if (g < 0.06) return;
    const wr = 44, axle = lerp(belly + 10, wr, g), sx = NOSE_GEAR + dx;
    const strut = near ? '#5B666D' : '#46525A';
    pr.rect(sx - 13, axle, 26, Math.max(0, belly + 14 - axle), strut);
    pr.rect(sx - 9, axle, 18, 70 * g, near ? '#C9D1D5' : '#9AA6AC');
    ctx.strokeStyle = strut; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(sx, axle + 120 * g); ctx.lineTo(sx - 110, belly + 6); ctx.stroke();
    wheel(ctx, pr, sx, axle, wr, spin, near ? '#AEB8BD' : '#7D8A92');
  };

  // ================= FAR SIDE (behind the fuselage)
  wing(-1, '#A9B3B8', '#98A3A9');
  hstab(-1, '#B4BDC2');
  mainGear(26, false); noseGear(16, false);

  // ================= VERTICAL FIN
  ctx.fillStyle = '#EEF1F2'; ctx.beginPath();
  ctx.moveTo(840, top - 6); ctx.lineTo(330, top + 700); ctx.quadraticCurveTo(300, top + 730, 250, top + 730);
  ctx.lineTo(110, top + 730); ctx.lineTo(70, top - 70); ctx.closePath(); ctx.fill();
  ctx.fillStyle = liv; ctx.beginPath();
  ctx.moveTo(560, top + 380); ctx.lineTo(330, top + 700); ctx.quadraticCurveTo(300, top + 730, 250, top + 730); ctx.lineTo(110, top + 730); ctx.lineTo(90, top + 380); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(19,33,44,.18)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(200, top + 720); ctx.lineTo(150, top - 20); ctx.stroke(); // rudder hinge
  pr.circle(240, top + 560, 42, BRAND_TEAL); // carrier mark (neutral)

  // ================= FUSELAGE
  const fus = () => {
    ctx.beginPath();
    ctx.moveTo(10, fuseY + 150);
    ctx.bezierCurveTo(250, top - 20, 520, top, 900, top);
    ctx.lineTo(3200, top);
    ctx.bezierCurveTo(3520, top, 3700, top - 60, 3800, fuseY + 120);   // crown → windshield
    ctx.bezierCurveTo(3880, fuseY + 50, 3905, fuseY - 10, 3900, fuseY - 40); // radome
    ctx.bezierCurveTo(3880, belly + 90, 3700, belly + 4, 3400, belly);
    ctx.lineTo(1250, belly);
    ctx.bezierCurveTo(820, belly, 420, fuseY - 40, 10, fuseY + 110);     // tail upsweep
    ctx.closePath();
  };
  ctx.fillStyle = '#F3F5F5'; fus(); ctx.fill();
  ctx.save(); fus(); ctx.clip();
  pr.rect(-20, belly - 10, L + 40, 190, '#D9DFE2');                     // lower body shade
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-20, fuseY + 120, L + 40, 60); // crown highlight
  pr.rect(-20, fuseY - 30, L + 40, 30, liv);                            // cheatline
  pr.rect(-20, fuseY - 42, L + 40, 8, BRAND_TEAL);
  // radome seam + tail cone
  ctx.strokeStyle = 'rgba(19,33,44,.18)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(3760, belly + 40); ctx.quadraticCurveTo(3800, fuseY, 3770, top - 70); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(260, fuseY - 80); ctx.lineTo(280, fuseY + 240); ctx.stroke();
  // panel lines
  ctx.strokeStyle = 'rgba(19,33,44,.07)'; ctx.lineWidth = 4;
  for (let x = 1100; x < 3500; x += 300) { ctx.beginPath(); ctx.moveTo(x, belly); ctx.lineTo(x, top); ctx.stroke(); }
  // main-deck cutaway
  const cut = clamp(o.cut || 0);
  if (cut > 0.01) {
    ctx.save(); ctx.globalAlpha *= cut;
    ctx.beginPath(); rr(ctx, 1000, fuseY - 150, 2600, 360, 60); ctx.clip();
    pr.rect(1000, fuseY - 150, 2700, 400, '#2E3940');
    pr.rect(1000, fuseY - 150, 2700, 20, '#4A5860');
    for (let x = 1040; x < 3600; x += 120) pr.rect(x, fuseY - 130, 6, 340, '#36434B');
    for (let x = 1060; x < 2700; x += 176) { ctx.fillStyle = (x / 176) % 2 < 1 ? '#C6CDD1' : '#B4BDC2'; ctx.beginPath(); ctx.moveTo(x, fuseY - 130); ctx.lineTo(x + 156, fuseY - 130); ctx.lineTo(x + 156, fuseY - 20); ctx.lineTo(x + 116, fuseY + 33); ctx.lineTo(x, fuseY + 33); ctx.closePath(); ctx.fill(); }
    ctx.globalAlpha /= cut;
    if (o.cargo) o.cargo(ctx);
    ctx.restore();
    ctx.strokeStyle = BRAND_TEAL; ctx.lineWidth = 10 * cut; ctx.beginPath(); rr(ctx, 1000, fuseY - 150, 2600, 360, 60); ctx.stroke();
  }
  ctx.restore();
  // wing-to-body fairing
  ctx.fillStyle = '#E3E8EA'; ctx.beginPath(); ctx.ellipse(2020, belly + 18, 760, 70, 0, Math.PI, 0, true); ctx.fill();
  ctx.fillStyle = 'rgba(19,33,44,.06)'; ctx.beginPath(); ctx.ellipse(2020, belly + 18, 760, 70, 0, Math.PI, Math.PI * 1.5); ctx.fill();
  // cockpit glazing (stepped panes)
  ctx.fillStyle = '#1E2B35';
  ctx.beginPath(); ctx.moveTo(3602, top - 70); ctx.lineTo(3770, fuseY + 150); ctx.lineTo(3800, fuseY + 112); ctx.lineTo(3612, fuseY + 165); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#F3F5F5'; ctx.lineWidth = 8;
  for (const xx of [3655, 3712]) { ctx.beginPath(); ctx.moveTo(xx, top - 40); ctx.lineTo(xx + 8, fuseY + 140); ctx.stroke(); }
  pr.rrect(3440, fuseY + 110, 44, 50, 10, '#2A3B46'); // crew window
  // crew door + belly cargo doors + main-deck cargo door
  ctx.strokeStyle = 'rgba(19,33,44,.32)'; ctx.lineWidth = 6;
  rrStroke(ctx, 3380, fuseY - 60, 110, 220, 20);
  rrStroke(ctx, 2650, belly + 30, 230, 150, 12); rrStroke(ctx, 1200, belly + 30, 230, 150, 12);
  const [d0, d1] = PLANE.door;
  rrStroke(ctx, d0, fuseY - 120, d1 - d0, 300, 16);
  const dO = clamp(o.door || 0);
  if (dO > 0.01) {
    pr.rect(d0 + 6, fuseY - 114, d1 - d0 - 12, 288, '#1E282E');
    const h = 300 * Math.cos(dO * Math.PI * 0.5), lift = 40 * Math.sin(dO * Math.PI * 0.5);
    ctx.fillStyle = '#E3E7E8'; ctx.beginPath();
    ctx.moveTo(d0 - 8, fuseY + 182); ctx.lineTo(d1 + 8, fuseY + 182); ctx.lineTo(d1 + 26, fuseY + 182 - h + lift); ctx.lineTo(d0 - 26, fuseY + 182 - h + lift); ctx.closePath(); ctx.fill();
    pr.rect(d0 - 26, fuseY + 182 - h + lift - 6, d1 - d0 + 52, 10, '#C9D1D5');
  }
  // neutral carrier title
  pr.text('CARGO', 1250, fuseY + 50, 130, liv, 900, 'display', 'left', 14);
  // APU exhaust
  pr.rrect(0, fuseY + 120, 40, 34, 10, '#7D8A92');

  // ================= NEAR SIDE (in front of the fuselage)
  hstab(1, '#DCE2E4');
  if (k >= 0) { engine(1, true); wing(1, '#D3DADD', '#BCC6CA'); }   // seen from above: wing over engine
  else { wing(1, '#D3DADD', '#BCC6CA'); engine(1, true); }
  // gear doors when retracted
  if (g < 0.35) { pr.rrect(GEAR - 170, belly - 2, 340, 16, 6, '#C9D1D5'); pr.rrect(NOSE_GEAR - 60, belly - 2, 120, 12, 5, '#C9D1D5'); }
  mainGear(0, true); noseGear(0, true);
  // lights
  if (o.lights) {
    pr.circle(GEAR + 300, belly - 6, 12, '#FF5A4E'); pr.glow(GEAR + 300, belly - 6, 120, '255,90,78', 0.35);
    pr.circle(tipTE + 20, tipY(1) + 40, 12, '#FFFFFF'); pr.glow(tipTE + 20, tipY(1) + 40, 160, '255,255,255', 0.4);
  }
  ctx.restore();
}
function rrStroke(ctx, x, y, w, h, r) { ctx.beginPath(); rr(ctx, x, y, w, h, r); ctx.stroke(); }
