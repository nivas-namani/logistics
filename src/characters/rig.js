// 2D character rig: skeleton + two-bone IK for arms and legs, procedural walk
// cycle with planted feet, crouch/lean, three-quarter turn, and a layered
// vector body (far limbs → torso → head → held object → near limbs).
// Units: cm. Origin: ground point between the feet, facing +x.
import { clamp, lerp } from '../engine/math.js';
import { shade } from '../engine/math.js';

const L = { thigh: 46, shin: 46, upper: 30, fore: 31, hip: 96, ankle: 8 };
export const RIG = L;

/** Two-bone IK. Returns joint (elbow/knee) and end point. bend=+1 bends CCW. */
export function ik(ax, ay, tx, ty, l1, l2, bend) {
  let dx = tx - ax, dy = ty - ay;
  let d = Math.hypot(dx, dy);
  const max = l1 + l2 - 0.05;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  const min = Math.abs(l1 - l2) + 1;
  if (d < min) { const k = min / (d || 1); dx *= k; dy *= k; d = min; }
  const a = Math.atan2(dy, dx);
  const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const j = a + bend * Math.acos(c);
  return { jx: ax + Math.cos(j) * l1, jy: ay + Math.sin(j) * l1, ex: ax + dx, ey: ay + dy };
}

/** Foot target for a walk cycle with exact ground contact (no foot sliding). */
function walkFoot(phi, A, lift) {
  const t = ((phi % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  if (t < Math.PI) return [A - (t / Math.PI) * 2 * A, 0, 0]; // stance: planted
  const u = (t - Math.PI) / Math.PI;
  const e = u * u * (3 - 2 * u);
  return [-A + 2 * A * e, Math.sin(Math.PI * u) * lift, -0.24 * Math.sin(2 * Math.PI * u)];
}

/**
 * Draw a character.
 * o = { x, y, dir, s, turn, phase, walk, stride, crouch, lean, look, smile,
 *       near:{x,y,w}, far:{x,y,w}  (world-space hand targets + blend weight),
 *       held: fn(ctx) drawn between body and near arm, alpha }
 */
export function drawCharacter(ctx, pr, pal, o) {
  const dir = o.dir || 1, s = o.s || 1;
  const turn = o.turn ?? 0.45;
  const walk = clamp(o.walk || 0), phi = o.phase || 0;
  const A = (o.stride || 130) / 4;
  const crouch = clamp(o.crouch || 0);
  const t = o.time || 0, seed = o.seed || 0;
  const idle = (1 - walk) * (1 - crouch);
  const breathe = Math.sin(t * 1.7 + seed) * 0.8 * (1 - walk);
  // idle weight shift + walking forward lean give the body life even when still
  const sway = Math.sin(t * 0.8 + seed) * idle;
  const lean = (o.lean || 0) + walk * 0.085 + crouch * 0.42 + Math.sin(t * 0.8 + seed + 0.6) * 0.02 * idle;

  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  ctx.translate(o.x, o.y || 0);
  ctx.scale(dir * s, s);

  // world → local helper for hand targets
  const loc = q => q ? [(q.x - o.x) / (dir * s), (q.y - (o.y || 0)) / s] : null;

  // ---- skeleton ----
  const hipY = L.hip - crouch * 30 - walk * 5 * Math.abs(Math.cos(phi)) + breathe * 0.3;
  const hipX = crouch * -6 + sway * 1.8;
  const sinL = Math.sin(-lean), cosL = Math.cos(-lean);
  const rot = (px, py) => [hipX + (px - hipX) * cosL - (py - hipY) * sinL, hipY + (px - hipX) * sinL + (py - hipY) * cosL];

  const off = 7.5 * (1 - turn) + 1;
  const swing = Math.cos(phi) * walk;
  const shN = rot(hipX - off - swing * 2.5, hipY + 49 + breathe + Math.max(0, sway) * 0.8);
  const shF = rot(hipX + off + swing * 2.5, hipY + 49 + breathe + Math.max(0, -sway) * 0.8);
  const neck = rot(hipX + 1.5 + turn * 1.5, hipY + 56 + breathe);
  const nod = (o.nod || 0) * Math.sin(t * 7 + seed) * 0.11;
  const headA = -lean * 0.45 + (o.look || 0) + Math.sin(t * 0.55 + seed * 2) * 0.05 * idle + Math.sin(phi * 2) * 0.03 * walk + nod;
  const hc = [neck[0] + Math.sin(-headA) * -14 + 2.5, neck[1] + Math.cos(headA) * 14];

  // legs
  const hipN = [hipX - 3 * (1 - turn), hipY], hipF = [hipX + 3 * (1 - turn), hipY];
  const standN = [-5 + crouch * -4, 0, 0], standF = [7 + crouch * 6, 0, 0];
  const wN = walkFoot(phi, A, 12), wF = walkFoot(phi + Math.PI, A, 12);
  const footN = [lerp(standN[0], wN[0], walk), lerp(0, wN[1], walk), wN[2] * walk];
  const footF = [lerp(standF[0], wF[0], walk), lerp(0, wF[1], walk), wF[2] * walk];
  // settle lift: when blending out of a walk, the trailing foot steps rather than slides
  const settle = Math.sin(Math.PI * walk) * 5;
  if (walk > 0 && walk < 1) { if (wN[0] < wF[0]) footN[1] += settle * (1 - walk); else footF[1] += settle * (1 - walk); }
  const legN = ik(hipN[0], hipN[1], footN[0], footN[1] + L.ankle, L.thigh, L.shin, 1);
  const legF = ik(hipF[0], hipF[1], footF[0], footF[1] + L.ankle, L.thigh, L.shin, 1);

  // arms (natural swing: forward hand rises and the elbow bends)
  const restHand = (sh, sw) => [sh[0] + 3 + sw * 25 - crouch * -14, sh[1] - 57 + Math.max(0, sw) * 11 + Math.max(0, -sw) * 3 + crouch * 6];
  const armTarget = (sh, spec, sw) => {
    const rest = restHand(sh, sw);
    const tg = spec ? loc(spec) : null;
    const w = spec ? clamp(spec.w ?? 1) : 0;
    return tg ? [lerp(rest[0], tg[0], w), lerp(rest[1], tg[1], w)] : rest;
  };
  const hN = armTarget(shN, o.near, -swing), hF = armTarget(shF, o.far, swing);
  const armN = ik(shN[0], shN[1], hN[0], hN[1], L.upper, L.fore, -1);
  const armF = ik(shF[0], shF[1], hF[0], hF[1], L.upper, L.fore, -1);

  // ---- shadow ----
  ctx.save(); ctx.scale(1 / s, 1 / s);
  pr.shadow(1, 1, 34 * s, 7 * s, 0.26);
  ctx.restore();

  const dk = 0.8; // far-side darkening
  // ---- far arm ----
  drawArm(ctx, pr, pal, shF, armF, dk, o.farGrip);
  // ---- far leg ----
  drawLeg(ctx, pr, pal, hipF, legF, footF, dk);
  // ---- near leg ----
  drawLeg(ctx, pr, pal, hipN, legN, footN, 1);
  // ---- pelvis / torso ----
  drawTorso(ctx, pr, pal, hipX, hipY, lean, turn, breathe);
  // ---- head ----
  drawHead(ctx, pr, pal, neck, hc, headA, turn, o, t);
  ctx.restore();
  // ---- held object (world space, between body and near arm) ----
  if (o.held) o.held(ctx);
  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  ctx.translate(o.x, o.y || 0); ctx.scale(dir * s, s);
  // ---- near arm (over held object) ----
  drawArm(ctx, pr, pal, shN, armN, 1, o.nearGrip);
  ctx.restore();
}

function drawLeg(ctx, pr, pal, hip, leg, foot, k) {
  const tr = k < 1 ? shade(pal.trousers, k) : pal.trousers;
  pr.capsule(hip[0], hip[1], leg.jx, leg.jy, 9.6, 7.6, tr);
  pr.capsule(leg.jx, leg.jy, leg.ex, leg.ey, 7.6, 6.2, tr);
  // trouser crease highlight
  ctx.globalAlpha *= 0.18;
  pr.line(leg.jx + 2, leg.jy - 4, leg.ex + 2, leg.ey + 6, '#ffffff', 1.4);
  ctx.globalAlpha /= 0.18;
  if (pal.stripe) {
    // reflective band around the shin
    const mx = lerp(leg.jx, leg.ex, 0.55), my = lerp(leg.jy, leg.ey, 0.55);
    const a = Math.atan2(leg.ey - leg.jy, leg.ex - leg.jx);
    ctx.save(); ctx.translate(mx, my); ctx.rotate(a);
    pr.rect(-3, -7.2, 6, 14.4, k < 1 ? shade(pal.stripe, k) : pal.stripe);
    ctx.restore();
  }
  // shoe
  const ax = leg.ex, ay = leg.ey - L.ankle;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(foot[2] || 0);
  const shoe = k < 1 ? shade(pal.shoes, k) : pal.shoes;
  ctx.fillStyle = shoe; ctx.beginPath();
  ctx.moveTo(-8, 0); ctx.lineTo(19, 0); ctx.quadraticCurveTo(22, 0.5, 21, 4.5);
  ctx.quadraticCurveTo(18, 9, 8, 10.5); ctx.lineTo(-3, 13); ctx.quadraticCurveTo(-9, 12, -9, 6); ctx.closePath(); ctx.fill();
  pr.rect(-8.6, 0, 29.6, 2.6, pal.sole || '#E9ECEB');
  ctx.restore();
}

function drawArm(ctx, pr, pal, sh, arm, k, grip) {
  const sleeve = k < 1 ? shade(pal.top, k) : pal.top;
  const skin = k < 1 ? shade(pal.skin, k) : pal.skin;
  const fore = pal.sleeve === 'long' ? sleeve : skin;
  // upper arm
  if (pal.sleeve === 'short') {
    pr.capsule(sh[0], sh[1], arm.jx, arm.jy, 6.6, 5.4, skin);
    const sx = lerp(sh[0], arm.jx, 0.62), sy = lerp(sh[1], arm.jy, 0.62);
    pr.capsule(sh[0], sh[1], sx, sy, 8.4, 7.2, sleeve);
    if (pal.cuff) {
      const a = Math.atan2(arm.jy - sh[1], arm.jx - sh[0]);
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(a);
      pr.rect(-1.6, -7.4, 3.2, 14.8, k < 1 ? shade(pal.cuff, k) : pal.cuff); ctx.restore();
    }
  } else {
    pr.capsule(sh[0], sh[1], arm.jx, arm.jy, 7.6, 6.2, sleeve);
  }
  // forearm
  if (pal.sleeve === 'rolled') {
    pr.capsule(arm.jx, arm.jy, arm.ex, arm.ey, 5.8, 4.4, skin);
    pr.capsule(lerp(sh[0], arm.jx, 0.7), lerp(sh[1], arm.jy, 0.7), lerp(arm.jx, arm.ex, 0.12), lerp(arm.jy, arm.ey, 0.12), 6.8, 6.6, sleeve);
  } else {
    pr.capsule(arm.jx, arm.jy, arm.ex, arm.ey, pal.sleeve === 'long' ? 6.2 : 5.6, pal.sleeve === 'long' ? 5.2 : 4.4, fore);
    if (pal.sleeve === 'long') pr.capsule(lerp(arm.jx, arm.ex, 0.86), lerp(arm.jy, arm.ey, 0.86), arm.ex, arm.ey, 5.4, 5.3, k < 1 ? shade(pal.cuffLong || pal.top, k * 0.92) : shade(pal.cuffLong || pal.top, 0.92));
  }
  // hand
  const a = Math.atan2(arm.ey - arm.jy, arm.ex - arm.jx);
  ctx.save(); ctx.translate(arm.ex, arm.ey); ctx.rotate(a);
  if (pal.gloves) {
    pr.ellipse(4.2, 0, 6.2, 5, k < 1 ? shade(pal.gloves, k) : pal.gloves);
    pr.ellipse(3, 3.6, 3.2, 2.2, k < 1 ? shade(pal.gloves, k * 0.9) : shade(pal.gloves, 0.9), -0.5);
  } else {
    pr.ellipse(4.2, 0, 5.6, 4.5, skin);
    pr.ellipse(3, 3.4, 3, 2, shade(pal.skin, k * 0.9), -0.5);
    if (grip) pr.ellipse(7.4, -1.2, 2.6, 2.8, shade(pal.skin, k * 0.94));
  }
  ctx.restore();
}

function drawTorso(ctx, pr, pal, hx, hy, lean, turn, br) {
  ctx.save();
  ctx.translate(hx, hy); ctx.rotate(-lean); ctx.translate(-hx, -hy);
  const wW = lerp(15.5, 11.5, turn), wC = lerp(19.5, 14, turn), fb = turn * 4;
  const y0 = hy - 6, yS = hy + 51 + br;
  // pelvis (trousers)
  pr.rrect(hx - wW - 1, hy - 14, (wW + 1) * 2 + fb * 0.4, 22, 7, pal.trousers);
  // torso shape
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(hx - wW, y0);
    ctx.lineTo(hx + wW + fb * 0.4, y0);
    ctx.quadraticCurveTo(hx + wC + fb + 1, hy + 26, hx + wC + fb * 0.6, yS - 6);
    ctx.quadraticCurveTo(hx + wC - 1, yS + 1, hx + 6, yS + 4);
    ctx.lineTo(hx - 5, yS + 4);
    ctx.quadraticCurveTo(hx - wC - 1, yS + 1, hx - wC, yS - 7);
    ctx.quadraticCurveTo(hx - wC - 1, hy + 18, hx - wW - 0.5, y0);
    ctx.closePath();
  };
  ctx.fillStyle = pal.jacket || pal.vestBase || pal.top; body(); ctx.fill();
  ctx.save(); body(); ctx.clip();
  if (pal.jacket) {
    // open blazer over shirt
    ctx.fillStyle = pal.shirt;
    ctx.beginPath(); ctx.moveTo(hx + 1 + fb * 0.5, yS + 4); ctx.lineTo(hx + 9 + fb, yS + 4); ctx.lineTo(hx + 6 + fb * 0.8, hy + 8); ctx.lineTo(hx + 1.5 + fb * 0.6, hy + 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(pal.jacket, 0.82);
    ctx.beginPath(); ctx.moveTo(hx + 1 + fb * 0.5, yS + 3); ctx.lineTo(hx + 4 + fb * 0.6, hy + 28); ctx.lineTo(hx - 2, yS - 2); ctx.closePath(); ctx.fill();
    pr.circle(hx + 4 + fb * 0.6, hy + 12, 1.3, shade(pal.jacket, 0.6));
  }
  if (pal.yoke) pr.rect(hx - 40, yS - 9, 80, 20, pal.yoke);
  if (pal.vest) {
    // hi-vis vest panels with reflective tape
    pr.rect(hx - wC - 2, y0, wC * 2 + fb + 4, yS - y0 - 4, pal.vest);
    pr.rect(hx - 4 + fb * 0.5, y0, 6, yS - y0, pal.top); // front opening shows shirt
    pr.rect(hx - 40, hy + 16, 80, 4.2, '#E8ECEE');
    pr.rect(hx - 40, hy + 28, 80, 4.2, '#E8ECEE');
  }
  // back-side shading and front light
  ctx.fillStyle = 'rgba(8,18,28,0.14)'; ctx.fillRect(hx - 40, y0 - 2, 40 - wW * 0.55, yS - y0 + 10);
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(hx + wW * 0.35, y0, 30, yS - y0);
  ctx.restore();
  // collar
  if (pal.collar) {
    ctx.fillStyle = pal.collar;
    ctx.beginPath(); ctx.moveTo(hx - 6, yS + 3); ctx.lineTo(hx + 8 + fb * 0.5, yS + 3); ctx.lineTo(hx + 5 + fb * 0.5, yS - 5); ctx.lineTo(hx + 1, yS - 1); ctx.lineTo(hx - 4, yS - 4); ctx.closePath(); ctx.fill();
  }
  // belt
  if (pal.belt) {
    pr.rect(hx - wW - 1, y0 - 2, (wW + 1) * 2 + fb * 0.4, 4.5, pal.belt);
    pr.rect(hx + wW - 5 + fb * 0.3, y0 - 2.4, 4.5, 5.3, '#B9C2C6');
  }
  if (pal.badge) { pr.rrect(hx + 2 + fb, hy + 30, 6.5, 8.5, 1.2, '#F5F7F6'); pr.rect(hx + 2.8 + fb, hy + 35.5, 4.9, 1.6, pal.badge); }
  if (pal.logo) { pr.circle(hx + 6 + fb, hy + 41, 2.4, pal.logo); }
  ctx.restore();
}

function drawHead(ctx, pr, pal, neck, hc, ha, turn, o, t) {
  const skin = pal.skin, dkSkin = shade(skin, 0.86);
  // neck
  pr.capsule(neck[0] - 1, neck[1] - 4, hc[0] - 2, hc[1] - 6, 5.4, 5, dkSkin);
  ctx.save();
  ctx.translate(hc[0], hc[1]); ctx.rotate(ha);
  const f = turn; // 0 = three-quarter, 1 = profile
  // back hair (behind head)
  if (pal.hairStyle === 'ponytail') {
    pr.ellipse(-12, -3, 5, 9, pal.hair, 0.4);
    pr.circle(-10, 4, 4, shade(pal.hair, 0.9));
  }
  // ear (near side) + skull + jaw
  pr.ellipse(0, 1.5, 10.8, 12.6, skin);
  pr.ellipse(lerp(3.5, 5.5, f), -5.5, lerp(7.5, 6.5, f), 6.8, skin);
  // jaw shading toward the back
  ctx.fillStyle = 'rgba(80,40,20,0.10)'; ctx.beginPath(); ctx.ellipse(-4, -2, 7, 10, 0, 0, Math.PI * 2); ctx.fill();
  const earX = lerp(-4.5, -1.5, f);
  pr.ellipse(earX, -0.5, 2.6, 3.9, dkSkin);
  pr.ellipse(earX + 0.4, -0.5, 1.2, 2.3, shade(skin, 0.74));
  // beard
  if (pal.beard) {
    ctx.fillStyle = pal.beard; ctx.beginPath();
    ctx.moveTo(earX + 1, -2); ctx.quadraticCurveTo(-1, -15, lerp(6, 8, f), -12.5); ctx.quadraticCurveTo(lerp(11, 12, f), -9, lerp(10, 11.5, f), -5);
    ctx.lineTo(lerp(7.5, 9.5, f), -5.6); ctx.quadraticCurveTo(lerp(5, 7, f), -8.5, 1, -6); ctx.lineTo(earX + 2, -1); ctx.closePath(); ctx.fill();
    ctx.globalAlpha *= 0.85; pr.ellipse(lerp(6.5, 8.6, f), -4.6, 3.4, 1.3, pal.beard); ctx.globalAlpha /= 0.85;
  }
  // eyes
  const bt = (t + (o.seed || 0) * 1.37) % 3.4;
  const blink = o.blink ?? (bt < 0.13 ? 0.12 : 1);
  const eyeY = 1.2;
  const eN = lerp(2.4, 6.6, f), eF = lerp(8.6, 6.6, f);
  const eye = (x, sx) => {
    pr.ellipse(x, eyeY, 1.35 * sx, 1.75 * blink, '#1B1F24');
    if (blink > 0.5) pr.circle(x + 0.4, eyeY + 0.6, 0.45, 'rgba(255,255,255,.9)');
  };
  eye(eN, 1);
  if (f < 0.8) eye(eF, lerp(0.78, 1, f));
  // brows
  const brow = pal.brow || pal.hair;
  const bl = 0.9 * Math.min(1, (o.talk || 0) * 1.5 + Math.max(0, (o.smile ?? 0.6) - 0.85) * 4);
  pr.line(eN - 2, eyeY + 4.1 + bl, eN + 1.9, eyeY + 4.6 + bl * 1.2, brow, 1.25);
  if (f < 0.8) pr.line(eF - 1.4, eyeY + 4.6 + bl * 1.2, eF + 1.2, eyeY + 4.2 + bl, brow, 1.1);
  // glasses
  if (pal.glasses) {
    ctx.strokeStyle = pal.glasses; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.ellipse(eN, eyeY, 3.1, 2.6, 0, 0, Math.PI * 2); ctx.stroke();
    if (f < 0.8) { ctx.beginPath(); ctx.ellipse(eF, eyeY, 2.4, 2.5, 0, 0, Math.PI * 2); ctx.stroke(); pr.line(eN + 3, eyeY + 0.6, eF - 2.3, eyeY + 0.6, pal.glasses, 0.8); }
    pr.line(eN - 3, eyeY + 0.5, earX + 1, eyeY + 1.5, pal.glasses, 0.8);
  }
  // nose
  const nx = lerp(10.3, 11.6, f);
  ctx.fillStyle = shade(skin, 0.88);
  ctx.beginPath(); ctx.moveTo(nx - 2.6, 1.5); ctx.quadraticCurveTo(nx + 1.4, -2.6, nx - 0.8, -3.8); ctx.lineTo(nx - 3.2, -3.4); ctx.closePath(); ctx.fill();
  // mouth
  const mx = lerp(5.6, 8.6, f), smile = o.smile ?? 0.6;
  const talk = (o.talk || 0) * (0.35 + 0.65 * Math.abs(Math.sin(t * 11 + (o.seed || 0))));
  if (talk > 0.05) {
    ctx.fillStyle = '#6A2A22'; ctx.beginPath(); ctx.ellipse(mx, -7, 2.4, 0.6 + talk * 1.9, 0, 0, Math.PI * 2); ctx.fill();
    pr.rect(mx - 1.6, -6.2, 3.2, 0.7, 'rgba(255,255,255,.8)');
  } else {
    ctx.strokeStyle = '#7A3B2E'; ctx.lineWidth = 1.15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(mx - 2.4, -6.6 + smile * 0.6); ctx.quadraticCurveTo(mx, -7.4 - smile * 1.4, mx + 2.3, -6.4 + smile * 0.9); ctx.stroke();
  }
  // cheek warmth
  pr.circle(eN + 0.5, -3.2, 2.4, 'rgba(230,110,90,0.13)');
  // hair / headwear
  hairAndHat(ctx, pr, pal, f);
  ctx.restore();
}

function hairAndHat(ctx, pr, pal, f) {
  const h = pal.hair;
  const st = pal.hairStyle || 'short';
  if (st !== 'bald') {
    ctx.fillStyle = h; ctx.beginPath();
    ctx.moveTo(lerp(7, 9, f), 7.5);
    ctx.quadraticCurveTo(lerp(8, 9.6, f), 13.6, 1, 14.4);
    ctx.quadraticCurveTo(-11.5, 14, -11.6, 2);
    ctx.quadraticCurveTo(-11.4, -6.5, -7.5, -8.5);
    ctx.lineTo(-5.4, -2.5); ctx.quadraticCurveTo(-6.5, 3.5, -3.5, 6.5);
    ctx.quadraticCurveTo(2, 8.4, lerp(7, 9, f), 7.5);
    ctx.closePath(); ctx.fill();
    // sideburn
    pr.rect(lerp(-3.8, -1.2, f), 0, 2.2, 6, h);
    if (st === 'long') { pr.ellipse(-8, -8, 5, 9, h, 0.3); }
  }
  if (pal.cap) {
    const c = pal.cap;
    ctx.fillStyle = c; ctx.beginPath();
    ctx.moveTo(-11.8, 6); ctx.quadraticCurveTo(-11.4, 16.8, 0, 16.8); ctx.quadraticCurveTo(10.6, 16.6, lerp(10.4, 11.2, f), 7.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.beginPath(); ctx.ellipse(2, 13, 7, 2.5, -0.1, 0, Math.PI * 2); ctx.fill();
    // brim
    ctx.fillStyle = pal.brim || shade(c, 0.85); ctx.beginPath();
    ctx.moveTo(lerp(2, 5, f), 7.4); ctx.lineTo(lerp(16, 21, f), 6.2); ctx.quadraticCurveTo(lerp(17, 22, f), 4.6, lerp(14, 19, f), 4.4); ctx.lineTo(lerp(2, 5, f), 5.6); ctx.closePath(); ctx.fill();
    pr.rect(-11.8, 5.4, lerp(14.5, 17.5, f), 2.2, shade(c, 0.8));
    if (pal.capLogo) { pr.circle(lerp(5, 7.4, f), 11.4, 2.3, pal.capLogo); pr.circle(lerp(5, 7.4, f), 11.4, 0.9, c); }
  }
  if (pal.hardhat) {
    const c = pal.hardhat;
    ctx.fillStyle = c; ctx.beginPath();
    ctx.moveTo(-12.6, 7); ctx.quadraticCurveTo(-12.4, 20.5, 0.5, 20.5); ctx.quadraticCurveTo(12.6, 20.2, 12.4, 7); ctx.closePath(); ctx.fill();
    pr.rrect(-14.6, 5.6, 30.5, 3.2, 1.6, shade(c, 0.9));
    pr.rect(-1.2, 9, 3, 11, shade(c, 0.93));
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(4, 16, 5, 2.2, -0.3, 0, Math.PI * 2); ctx.fill();
  }
}
