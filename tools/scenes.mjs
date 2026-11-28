// Generates the nine story scenes as inline SVG partials.
//   node tools/scenes.mjs   →  partials/scene-0.html … scene-8.html
//                              src/assets/illustrations/spots.json (where the parcel stands in each)
//
// The scenes are inlined into the page (not <img>) so their parts can move: wheels turn,
// roads and waves run, the ship rocks, the scanner sweeps. Moving parts carry class hooks
// (styled in src/styles/scenes.css); nothing moves unless the scene's page is on screen.
// The Amicis parcel is NOT drawn here: the page lays one parcel over every scene.
//
// Colours: the brand is navy + teal (DESIGN.md §4). Vehicles get their own honest
// colours, like real ones: a big red truck, a yellow port crane, a red-hulled ship.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_PARTIALS = join(ROOT, 'partials');
const OUT_SPOTS = join(ROOT, 'src', 'assets', 'illustrations');
mkdirSync(OUT_PARTIALS, { recursive: true }); mkdirSync(OUT_SPOTS, { recursive: true });

const C = {
  ink: '#0E1B26', ink2: '#16293A', deep: '#123C52', teal: '#0F766E', tealInk: '#115E59', tealB: '#5EEAD4',
  white: '#FFFFFF', paper: '#F4F7F6', sand: '#EFE7DA', sand2: '#E2D5C0', sand3: '#D3C3A8',
  mist: '#E4ECEB', sky: '#DDE8E7', slate: '#53636E', grey: '#9AA7AE', grey2: '#C9D2D6', glass: '#BBD3D8',
  kraft: '#C69660', kraftL: '#D9B07C', kraftD: '#A47643', wood: '#B98B57', woodD: '#8E6638',
  steel: '#2B353C', leaf: '#2F6B5E', leafD: '#24564B',
  // vehicle colours (not brand colours)
  red: '#C8222B', redD: '#8F1820', redL: '#E04A4F', chrome: '#DCE3E6', chromeD: '#9EAAB0',
  yellow: '#F2BE22', yellowD: '#C6930F', lamp: '#FFE9A8',
  cBlue: '#2E5C8A', cGreen: '#3E7A5C', cRust: '#9C4A3A', cSand: '#C9A55A', cGrey: '#7C8A93',
};
const W = 600, H = 400;

// ---------------------------------------------------------------- primitives
const n = v => +v.toFixed(1);
const rect = (x, y, w, h, f, rx = 0, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${rx ? ` rx="${rx}"` : ''} fill="${f}"${extra}/>`;
const path = (d, f, extra = '') => `<path d="${d}" fill="${f}"${extra}/>`;
const poly = (pts, f, extra = '') => `<polygon points="${pts.map(([x, y]) => `${n(x)},${n(y)}`).join(' ')}" fill="${f}"${extra}/>`;
const circ = (cx, cy, r, f, extra = '') => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${f}"${extra}/>`;
const line = (x1, y1, x2, y2, s, w = 2, extra = '') => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${s}" stroke-width="${w}"${extra}/>`;
const g = (inner, t = '', cls = '') => `<g${cls ? ` class="${cls}"` : ''}${t ? ` transform="${t}"` : ''}>${inner}</g>`;
const text = (x, y, s, cls, extra = '') => `<text x="${n(x)}" y="${n(y)}" class="${cls}"${extra}>${s}</text>`;
const check = (cx, cy, s, col = C.white, w = 3) => `<path d="M${n(cx - 6 * s)} ${n(cy)} l${n(4 * s)} ${n(4.5 * s)} l${n(8 * s)} ${n(-9 * s)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const mark = (cx, cy, s, stroke = C.white, dot = C.tealB) =>
  g(`<path d="M-7 6 L0 -7 L7 6" fill="none" stroke="${stroke}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>` + circ(7, 6, 2.6, dot), `translate(${n(cx)} ${n(cy)}) scale(${s})`);

/** draws one 600-unit period of a repeating strip twice, so a 600-unit loop is seamless */
const strip = draw => draw(0) + draw(600);
const shadow = (cx, cy, rx, ry = 6, a = 0.13) => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${C.ink}" opacity="${a}"/>`;
const cloud = (x, y, s = 1, cls = '') => g(rect(-30, -10, 60, 20, C.white, 10) + rect(-14, -22, 34, 24, C.white, 12), `translate(${x} ${y}) scale(${s})`, cls);

// ---------------------------------------------------------------- kit
function carton(x, y, w, h, o = {}) {
  const d = o.d ?? w * 0.32, dy = d * 0.5, t = Math.max(3, w * 0.07);
  let s = rect(x, y - h, w, h, C.kraft);
  s += poly([[x, y - h], [x + d, y - h - dy], [x + w + d, y - h - dy], [x + w, y - h]], C.kraftL);
  s += poly([[x + w, y - h], [x + w + d, y - h - dy], [x + w + d, y - dy], [x + w, y]], C.kraftD);
  const tape = o.tape ?? C.teal;
  if (tape) {
    s += poly([[x + w / 2 - t, y - h], [x + w / 2 - t + d, y - h - dy], [x + w / 2 + t + d, y - h - dy], [x + w / 2 + t, y - h]], tape);
    s += rect(x + w / 2 - t, y - h, 2 * t, h * 0.24, tape);
  }
  if (o.label) s += rect(x + w * 0.52, y - h * 0.3, w * 0.36, h * 0.16, C.white) + rect(x + w * 0.56, y - h * 0.25, w * 0.22, 1.6, C.grey);
  return s;
}
function pallet(x, y, w) {
  return rect(x, y - 12, w, 5, C.wood) + rect(x, y - 7, 10, 7, C.woodD) + rect(x + w / 2 - 5, y - 7, 10, 7, C.woodD) + rect(x + w - 10, y - 7, 10, 7, C.woodD) + rect(x, y - 2, w, 2, C.woodD);
}
function palletLoad(x, y, cols = 2, rows = 2, cw = 48, ch = 40, o = {}) {
  let s = shadow(x + cols * cw / 2 + 10, y + 1, cols * cw * 0.62, 5) + pallet(x, y, cols * cw + 6);
  for (let r = 0; r < rows; r++) for (let c = cols - 1; c >= 0; c--) s += carton(x + 3 + c * cw, y - 12 - r * ch, cw - 3, ch - 2, { d: 12, tape: r === rows - 1 ? C.teal : false, label: o.labels && r === 0 && c === 0 });
  if (o.wrap) s += rect(x + 1, y - 12 - rows * ch - 2, cols * cw + 4, rows * ch + 2, 'rgba(255,255,255,.28)', 3) + line(x + 4, y - 30, x + cols * cw, y - 12 - rows * ch + 10, 'rgba(255,255,255,.5)', 1.5);
  return s;
}
/** a wheel whose spokes show the rotation; class "spin" turns it */
function wheel(cx, cy, r = 18, hub = C.grey2) {
  const sp = [0, 60, 120].map(a => { const t = a * Math.PI / 180; return line(cx - Math.cos(t) * r * 0.42, cy - Math.sin(t) * r * 0.42, cx + Math.cos(t) * r * 0.42, cy + Math.sin(t) * r * 0.42, C.steel, Math.max(1.4, r * 0.09)); }).join('');
  return g(circ(cx, cy, r, C.ink) + circ(cx, cy, r * 0.56, hub) + sp + circ(cx, cy, r * 0.16, C.steel), '', 'spin');
}

/** delivery van (brand colours), facing right; (x, y) = ground under the rear bumper */
function van(x, y, o = {}) {
  let s = shadow(x + 130, y + 2, 140, 6);
  s += rect(x, y - 136, 188, 118, C.white, 8);
  s += path(`M${x + 186} ${y - 18} V${y - 104} Q${x + 186} ${y - 112} ${x + 194} ${y - 112} H${x + 226} Q${x + 236} ${y - 112} ${x + 242} ${y - 102} L${x + 262} ${y - 64} V${y - 18} Z`, C.white);
  s += path(`M${x + 196} ${y - 102} H${x + 226} L${x + 246} ${y - 68} H${x + 196} Z`, C.glass);
  s += rect(x, y - 74, 188, 14, C.ink) + rect(x, y - 60, 188, 3, C.teal) + rect(x + 186, y - 74, 76, 14, C.ink);
  s += mark(x + 64, y - 104, 1.5, C.ink, C.teal) + text(x + 82, y - 98, 'AMICIS', 'svg-brand', ` fill="${C.ink}"`);
  s += rect(x - 4, y - 26, 270, 10, C.steel, 4) + rect(x + 252, y - 52, 10, 10, C.lamp, 2);
  if (o.open) s += rect(x - 34, y - 132, 30, 108, C.mist) + rect(x - 30, y - 126, 22, 96, C.grey2) + rect(x + 2, y - 132, 6, 112, C.steel);
  s += wheel(x + 52, y - 16) + wheel(x + 214, y - 16);
  return s;
}

/**
 * The big red truck: a long-nose tractor with sleeper, pulling a box trailer, facing right.
 * (x, y) = ground under the trailer's rear. Trailer box spans x..x+300, y-176..y-36
 * (kept fixed: the road scene's parcel spot sits in its side window).
 * o.window: a side window into the box (the parcel is seen inside); o.open: rear doors open.
 */
function redTruck(x, y, o = {}) {
  const tyre = (cx, r = 20) => g(
    circ(cx, y - r, r, C.ink) + circ(cx, y - r, r * 0.66, C.steel) + circ(cx, y - r, r * 0.6, C.chrome) +
    [0, 72, 144, 216, 288].map(a => { const t = a * Math.PI / 180; return circ(cx + Math.cos(t) * r * 0.36, y - r + Math.sin(t) * r * 0.36, r * 0.07, C.chromeD); }).join('') +
    line(cx - r * 0.5, y - r, cx + r * 0.5, y - r, C.chromeD, 1.2) + circ(cx, y - r, r * 0.18, C.steel), '', 'spin');
  let s = shadow(x + 226, y + 2, 240, 7);
  // ---- trailer: van box with logistics posts, rails, marker lights, rear frame
  s += rect(x, y - 176, 300, 140, C.red, 3);
  s += rect(x, y - 176, 300, 6, C.redL, 3) + rect(x, y - 42, 300, 6, C.redD);
  for (let i = 1; i < 10; i++) s += rect(x + i * 30, y - 170, 1.2, 128, 'rgba(0,0,0,.09)');
  for (let i = 0; i < 4; i++) s += circ(x + 18 + i * 88, y - 39, 2.2, C.lamp);                       // side marker lights
  s += circ(x + 296, y - 172, 2, C.lamp) + rect(x, y - 176, 6, 140, C.redD) + rect(x + 1, y - 62, 4, 14, '#FF5A5F', 1);   // rear frame + tail light
  if (o.window) {
    s += rect(x + 52, y - 164, 204, 128, C.chrome, 6) + rect(x + 58, y - 158, 192, 116, '#0A141C', 3);
    s += rect(x + 58, y - 158, 192, 3, 'rgba(255,240,200,.25)');
    s += carton(x + 68, y - 42, 40, 36, { d: 10 }) + carton(x + 68, y - 78, 40, 32, { d: 10, tape: false }) + carton(x + 208, y - 42, 34, 46, { d: 10 });
  } else {
    s += g(mark(0, 0, 4.4, C.white, C.white) + text(0, 54, 'AMICIS', 'svg-brand-lg', ` fill="${C.white}" text-anchor="middle"`) + text(0, 66, 'LOGISTICS', 'svg-rail', ` fill="${C.white}" text-anchor="middle" opacity=".8"`), `translate(${x + 150} ${y - 132})`);
  }
  if (o.open) s += rect(x, y - 176, 44, 140, '#08121A') + [0, 1, 2].map(i => rect(x + 6, y - 84 - i * 40, 32, 34, C.kraftD)).join('') + rect(x - 32, y - 172, 30, 134, C.redD) + rect(x - 28, y - 166, 22, 122, C.red) + [x - 22, x - 12].map(lx => line(lx, y - 164, lx, y - 46, C.chromeD, 1.4)).join('') + rect(x - 4, y - 172, 4, 134, C.chromeD);
  // under the trailer: frame, landing legs, rear underride guard, tandem axles, mudflap
  s += rect(x + 8, y - 36, 292, 6, C.steel);
  s += rect(x + 240, y - 32, 5, 22, C.chromeD) + rect(x + 236, y - 12, 13, 3, C.steel);
  s += rect(x + 2, y - 28, 30, 4, C.steel) + rect(x + 6, y - 32, 3, 6, C.steel) + rect(x + 24, y - 32, 3, 6, C.steel);
  s += rect(x + 118, y - 32, 4, 24, C.ink, 1);
  // ---- tractor
  s += rect(x + 290, y - 40, 168, 9, C.steel, 2);                                      // frame rails
  s += rect(x + 296, y - 46, 30, 6, C.ink);                                            // fifth wheel
  s += path(`M${x + 322} ${y - 40} V${y - 150} Q${x + 322} ${y - 156} ${x + 328} ${y - 156} H${x + 360} V${y - 40} Z`, C.red);   // sleeper
  s += path(`M${x + 322} ${y - 156} L${x + 326} ${y - 176} H${x + 352} Q${x + 372} ${y - 172} ${x + 380} ${y - 152} H${x + 360} Z`, C.redL);   // roof fairing
  s += rect(x + 326, y - 130, 6, 20, C.glass, 1);
  s += rect(x + 352, y - 178, 5, 136, C.chrome, 2) + rect(x + 351, y - 182, 7, 6, C.chromeD, 2) + [0, 1, 2, 3].map(i => rect(x + 351, y - 160 + i * 10, 7, 1.4, C.chromeD)).join('');   // exhaust stack + heat shield
  s += path(`M${x + 360} ${y - 40} V${y - 150} H${x + 392} Q${x + 399} ${y - 150} ${x + 401} ${y - 143} L${x + 408} ${y - 114} H${x + 442} Q${x + 452} ${y - 113} ${x + 452} ${y - 102} V${y - 46} Q${x + 452} ${y - 40} ${x + 446} ${y - 40} Z`, C.red);   // cab + long hood
  s += path(`M${x + 374} ${y - 145} H${x + 393} Q${x + 396} ${y - 145} ${x + 397} ${y - 141} L${x + 403} ${y - 118} H${x + 374} Z`, C.glass) + rect(x + 380, y - 142, 5, 20, 'rgba(255,255,255,.4)', 2);   // windscreen
  s += rect(x + 363, y - 142, 9, 22, C.glass, 1);                                     // door window
  s += rect(x + 361, y - 112, 44, 1.2, C.redD) + rect(x + 361, y - 112, 1.2, 66, C.redD) + rect(x + 396, y - 96, 7, 2.4, C.chromeD, 1);   // door seam + handle
  s += rect(x + 405, y - 112, 44, 4, C.redL) + [0, 1, 2].map(i => rect(x + 414 + i * 8, y - 98, 5, 1.6, C.redD)).join('');   // hood line + vents
  s += rect(x + 408, y - 104, 9, 30, C.chrome, 4) + rect(x + 406, y - 104, 13, 3, C.chromeD, 1.5);   // air cleaner
  s += rect(x + 444, y - 108, 9, 60, C.chrome, 2) + [0, 1, 2].map(i => rect(x + 446 + i * 2.4, y - 104, 1, 52, C.chromeD)).join('');   // grille
  s += rect(x + 440, y - 72, 12, 9, C.lamp, 2, ' class="headlamp"') + rect(x + 440, y - 82, 12, 5, '#F2BE22', 1.5);
  s += rect(x + 428, y - 50, 30, 10, C.chrome, 4);                                     // bumper
  s += line(x + 397, y - 132, x + 412, y - 140, C.steel, 1.6) + rect(x + 410, y - 152, 5, 17, C.ink, 1.5);   // mirror
  s += rect(x + 364, y - 64, 38, 18, C.chrome, 9) + rect(x + 372, y - 64, 2, 18, C.chromeD) + rect(x + 392, y - 64, 2, 18, C.chromeD);   // fuel tank with straps
  s += rect(x + 366, y - 46, 14, 3, C.steel) + rect(x + 404, y - 40, 4, 22, C.ink, 1);   // step + mudflap
  // wheels: trailer tandem, tractor drive tandem, steer
  s += tyre(x + 56) + tyre(x + 100) + tyre(x + 270) + tyre(x + 314) + tyre(x + 428);
  return s;
}

/**
 * A shipping container seen from the side: top and bottom rails, corner castings,
 * corrugated walls, and the owner code. Real side proportions: a 20ft box is about
 * 2.35 : 1, a 40ft box about 4.7 : 1 (callers choose w and h to match).
 */
function container(x, y, w, h, col, o = {}) {
  const rib = Math.max(2.6, h / 6);
  let s = rect(x, y, w, h, col);
  for (let i = 1; i < Math.floor(w / rib); i++) s += rect(x + i * rib, y + h * 0.1, rib * 0.42, h * 0.8, i % 2 ? 'rgba(0,0,0,.15)' : 'rgba(255,255,255,.06)');
  s += rect(x, y, w, Math.max(1.4, h * 0.08), 'rgba(255,255,255,.22)') + rect(x, y + h - Math.max(1.6, h * 0.1), w, Math.max(1.6, h * 0.1), 'rgba(0,0,0,.3)');
  const cc = Math.max(2.2, h * 0.14);
  [[x, y], [x + w - cc, y], [x, y + h - cc], [x + w - cc, y + h - cc]].forEach(([cx, cy]) => { s += rect(cx, cy, cc, cc, 'rgba(0,0,0,.42)'); });
  if (o.code && h >= 30) s += text(x + w - cc - 4, y + h * 0.32, o.code, 'svg-code', ` fill="rgba(255,255,255,.85)" text-anchor="end"`);
  if (o.ours) {
    s += rect(x, y + h - Math.max(3, h * 0.16), w, Math.max(2, h * 0.08), C.teal);
    if (h >= 30) s += mark(x + w * 0.16, y + h * 0.48, h / 46, C.white, C.tealB) + text(x + w * 0.16 + h * 0.36, y + h * 0.58, 'AMICIS', 'svg-brand', ` fill="${C.white}"`);
    else s += mark(x + w / 2, y + h / 2 - 1, h / 30, C.white, C.tealB);
  }
  return s;
}

const svg = (k, title, inner) =>
  `<svg class="scene-svg" data-scene="${k}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}" focusable="false">${inner}</svg>\n`;
const scenes = {}, SPOTS = {};

// ---------------------------------------------------------------- 0 intro
scenes[0] = svg(0, 'The route from the supplier to the door', [
  `<path class="route-flow" d="M30 372 C 160 240, 420 330, 572 54" fill="none" stroke="${C.teal}" stroke-width="2.5" stroke-dasharray="1 9" stroke-linecap="round"/>`,
  circ(30, 372, 7, C.ink), g(circ(572, 54, 10, C.paper) + circ(572, 54, 6, C.teal), '', 'pin-pulse'),
  shadow(300, 352, 150, 10, 0.12),
].join(''));
SPOTS[0] = { x: 300, y: 350, w: 330 };

// ---------------------------------------------------------------- 1 request: the Amicis app on a phone
scenes[1] = svg(1, 'A phone with the Amicis app open on a new shipment request, beside the supplier’s cartons', (() => {
  let s = rect(0, 0, W, H, C.sand) + rect(0, 300, W, 100, C.sand2);
  s += `<path class="route-flow" d="M292 150 C 330 140, 340 210, 372 214" fill="none" stroke="${C.teal}" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>`;
  s += palletLoad(370, 322, 3, 3, 52, 44, { labels: true });
  // phone
  s += shadow(212, 320, 74, 6);
  s += rect(136, 50, 152, 270, C.ink, 26) + rect(140, 54, 144, 262, '#1C2A36', 23) + rect(146, 60, 132, 250, C.paper, 18);
  s += rect(194, 63, 36, 8, C.ink, 4);                                                  // camera notch
  s += text(156, 70, '9:41', 'svg-status') + rect(254, 64, 14, 6, 'none', 1.5, ` stroke="${C.ink}" stroke-width="1"`) + rect(255.5, 65.5, 9, 3, C.ink, 1);
  // app bar: the Amicis logo and wordmark
  s += rect(146, 78, 132, 34, C.ink) + rect(150, 84, 22, 22, C.paper, 5) + mark(161, 95.5, 0.78, C.ink, C.teal);
  s += text(178, 95, 'AMICIS', 'svg-app-brand', ` fill="${C.paper}"`) + text(178, 104, 'LOGISTICS', 'svg-app-sub', ` fill="${C.grey2}"`);
  s += circ(266, 95, 6, '#1F3242') + circ(266, 93.5, 2, C.grey2) + path('M261.5 99.5 a4.5 3.5 0 0 1 9 0', C.grey2);
  s += text(156, 128, 'New shipment', 'svg-app-title') + text(156, 138, 'Step 3 of 3 · ready to send', 'svg-app-meta');
  const rows = [['From', 'Tiruppur, India'], ['To', 'Dubai, UAE'], ['Cargo', '40 cartons, 850 kg'], ['Mode', 'Advise me']];
  rows.forEach(([k, v], i) => {
    const y = 146 + i * 30;
    s += rect(154, y, 116, 25, C.white, 6, ` stroke="${C.grey2}" stroke-width=".8"`);
    s += text(162, y + 10, k, 'svg-app-key') + text(162, y + 20, v, 'svg-app-val');
    s += g(circ(259, y + 12.5, 6.5, C.teal) + check(259, y + 12.5, 0.45, C.white, 1.8), '', `tick tick-${i + 1}`);
  });
  s += g(rect(154, 272, 116, 22, C.teal, 11) + text(212, 286.5, 'Request quote', 'svg-app-btn', ` fill="${C.white}" text-anchor="middle"`), '', 'app-btn');
  s += rect(192, 302, 40, 3, C.grey2, 1.5);                                             // home bar
  // the reply arrives as a notification
  s += g(rect(150, 64, 124, 30, C.white, 9, ` stroke="${C.grey2}" stroke-width=".8"`) + rect(156, 70, 18, 18, C.ink, 5) + mark(165, 79.5, 0.6, C.white, C.tealB) + text(180, 77, 'Amicis', 'svg-note-title') + text(180, 87, 'Your quote is ready', 'svg-note-text') + text(266, 77, 'now', 'svg-app-meta', ' text-anchor="end"'), '', 'app-toast');
  return s;
})());
SPOTS[1] = { x: 452, y: 183, w: 92 };

// ---------------------------------------------------------------- 2 collection: the van arrives
scenes[2] = svg(2, 'An Amicis van arriving at the supplier’s premises to collect the pallet', (() => {
  let s = rect(0, 0, W, H, C.sky) + cloud(470, 60, 1, 'drift') + cloud(120, 46, 0.8, 'drift drift--slow');
  s += rect(30, 120, 300, 196, C.sand2);
  for (let i = 0; i < 5; i++) s += poly([[30 + i * 60, 120], [30 + i * 60, 86], [90 + i * 60, 120]], C.deep);
  s += rect(30, 116, 300, 6, C.deep);
  s += rect(70, 200, 104, 116, C.ink2) + Array.from({ length: 8 }, (_, i) => rect(70, 204 + i * 13, 104, 2, C.steel)).join('');
  s += rect(204, 160, 92, 34, C.glass) + rect(248, 160, 3, 34, C.sand2);
  s += rect(204, 220, 40, 96, C.deep) + rect(234, 262, 4, 10, C.tealB);
  s += rect(46, 134, 120, 22, C.white, 3) + text(106, 149, 'SUPPLIER · UNIT 4', 'svg-sign', ` fill="${C.ink}" text-anchor="middle"`);
  s += rect(0, 316, W, 84, C.sand3) + rect(0, 316, W, 4, C.sand2);
  s += palletLoad(160, 352, 2, 2, 46, 40, { labels: true });
  s += g(van(330, 362, { open: true }), '', 'van-arrive');
  return s;
})());
SPOTS[2] = { x: 208, y: 264, w: 84 };

// ---------------------------------------------------------------- 3 loading: the red truck, doors open
scenes[3] = svg(3, 'A pallet ready to be loaded into the open back of the big red Amicis truck', (() => {
  let s = rect(0, 0, W, H, C.sky) + cloud(90, 60, 0.9, 'drift') + cloud(520, 44, 0.7, 'drift drift--slow');
  s += rect(0, 352, W, 48, C.sand3) + rect(0, 352, W, 3, C.sand2);
  for (let i = 0; i < 6; i++) s += rect(i * 110 + 8, 372, 60, 3, C.yellow, 1.5);       // dock markings
  s += g(redTruck(0, 0, { open: true }), 'translate(176 352) scale(.88)');   // scaled to fit the frame beside the pallet
  s += rect(150, 192, 14, 10, C.lamp, 2, ' class="blink"');
  s += palletLoad(52, 352, 2, 2, 46, 40, { labels: true });
  s += line(40, 346, 18, 300, C.steel, 6, ' stroke-linecap="round"') + rect(8, 294, 22, 8, C.ink, 4);
  return s;
})());
SPOTS[3] = { x: 100, y: 264, w: 84 };

// ---------------------------------------------------------------- 4 on the road: the truck drives, the world runs past
scenes[4] = svg(4, 'The big red Amicis truck on the road to the warehouse, the parcel visible inside', (() => {
  let s = rect(0, 0, W, H, C.sky);
  s += g(cloud(110, 70, 1.1) + cloud(420, 50, 0.8) + cloud(710, 84, 0.9) + cloud(1020, 58, 1.1), '', 'scroll-far');
  s += g(path('M0 250 C 90 200, 170 210, 250 236 S 420 200, 600 228 V300 H0 Z', C.sand2) + path('M600 250 C 690 200, 770 210, 850 236 S 1020 200, 1200 228 V300 H600 Z', C.sand2), '', 'scroll-mid');
  s += g([0, 600].map(o => path(`M${o} 268 C ${o + 120} 240, ${o + 260} 262, ${o + 360} 254 S ${o + 520} 246, ${o + 600} 256 V300 H${o} Z`, C.sand3)).join('') +
    strip(o => Array.from({ length: 7 }, (_, i) => rect(o + 40 + i * 600 / 7, 236 - (i % 3) * 6, 6, 30, C.leafD) + circ(o + 43 + i * 600 / 7, 228 - (i % 3) * 6, 14, C.leaf)).join('')), '', 'scroll-near');
  s += rect(0, 296, W, 104, C.ink2) + rect(0, 296, W, 4, C.steel) + rect(0, 392, W, 8, C.steel);
  s += g(Array.from({ length: 10 }, (_, i) => rect(i * 75 - 20, 364, 42, 5, C.paper, 2)).join(''), '', 'road-run');
  s += g(redTruck(64, 352, { window: true }), '', 'truck-ride');
  return s;
})());
SPOTS[4] = { x: 224, y: 311, w: 92 };

// ---------------------------------------------------------------- 5 warehouse processing
scenes[5] = svg(5, 'Inside the Amicis warehouse: racking, a forklift, and the parcel passing under the scanner on the conveyor', (() => {
  let s = rect(0, 0, W, H, '#DCE5E4');
  // roof trusses and high windows
  s += rect(0, 0, W, 22, C.steel) + Array.from({ length: 13 }, (_, i) => line(i * 50, 22, i * 50 + 25, 0, '#3A464D', 2)).join('');
  s += Array.from({ length: 5 }, (_, i) => rect(24 + i * 118, 34, 90, 22, C.glass) + rect(68 + i * 118, 34, 2, 22, '#DCE5E4')).join('');
  // hanging lamps with light cones
  [120, 300, 480].forEach(x => { s += line(x, 22, x, 70, C.steel, 1.5) + path(`M${x - 14} 78 L${x - 8} 70 H${x + 8} L${x + 14} 78 Z`, C.ink) + poly([[x - 13, 78], [x + 13, 78], [x + 64, 320], [x - 64, 320]], 'rgba(255,248,214,.22)'); });
  // dock door behind the conveyor
  s += rect(468, 112, 120, 188, C.steel) + Array.from({ length: 14 }, (_, i) => rect(472, 118 + i * 13, 112, 9, '#3C4850')).join('') + rect(468, 104, 120, 8, C.ink);
  s += text(528, 98, 'DOCK 3', 'svg-sign', ` fill="${C.ink}" text-anchor="middle"`);
  // racking with loaded pallets
  [22, 178].forEach(x => { s += rect(x, 92, 8, 228, C.deep) + rect(x + 140, 92, 8, 228, C.deep); });
  [150, 236].forEach(y => { s += rect(22, y, 304, 7, C.yellow) + rect(22, y + 7, 304, 2, C.yellowD); });
  s += palletLoad(34, 150, 2, 1, 44, 38, { wrap: true }) + palletLoad(190, 150, 2, 1, 44, 38) + palletLoad(36, 236, 2, 2, 42, 38, { labels: true }) + palletLoad(196, 236, 2, 1, 44, 40, { wrap: true });
  // floor + safety lines
  s += rect(0, 320, W, 80, C.sand2) + rect(0, 320, W, 3, C.sand3);
  s += Array.from({ length: 9 }, (_, i) => rect(i * 70 + 6, 352, 40, 4, C.yellow, 2)).join('') + rect(0, 392, W, 3, C.yellow);
  // forklift (yellow), easing back and forth in the aisle
  s += g((() => {
    const x = 300, y = 344;
    let f = shadow(x - 6, y + 2, 46, 4);
    f += rect(x - 46, y - 88, 5, 88, C.steel) + rect(x - 38, y - 88, 5, 88, C.steel) + rect(x - 66, y - 26, 28, 4, C.grey);
    f += path(`M${x - 34} ${y - 12} V${y - 44} H${x - 18} L${x - 8} ${y - 70} H${x + 16} V${y - 12} Z`, C.yellow);
    f += rect(x - 18, y - 68, 32, 3, C.ink) + rect(x - 16, y - 66, 3, 24, C.ink) + rect(x + 10, y - 66, 3, 24, C.ink);
    f += rect(x - 2, y - 44, 18, 32, C.yellowD, 3) + circ(x + 6, y - 74, 3, C.lamp, ' class="blink"');
    f += wheel(x - 24, y - 9, 9) + wheel(x + 8, y - 9, 9);
    return f;
  })(), '', 'forklift-idle');
  // conveyor with turning rollers
  s += rect(352, 300, 240, 12, C.steel, 3) + rect(352, 312, 240, 4, C.ink);
  s += g(Array.from({ length: 12 }, (_, i) => g(circ(362 + i * 20, 306, 4, C.grey2) + line(358 + i * 20, 306, 366 + i * 20, 306, C.steel, 1.2), '', 'spin')).join(''));
  s += rect(370, 316, 8, 20, C.steel) + rect(566, 316, 8, 20, C.steel);
  s += carton(376, 300, 34, 30, { d: 10, label: true }) + carton(540, 300, 30, 26, { d: 9 });
  // scanner arch: a screen on top, a beam that sweeps
  s += rect(414, 196, 10, 104, C.ink) + rect(516, 196, 10, 104, C.ink) + rect(406, 180, 128, 22, C.ink, 5);
  s += rect(444, 184, 52, 14, '#0B2A2A', 3) + g(check(470, 191, 0.55, C.tealB, 2) , '', 'scan-ok') + circ(422, 191, 3, C.tealB, ' class="blink"');
  s += g(rect(468, 202, 4, 98, 'rgba(94,234,212,.55)') + rect(462, 202, 16, 98, 'rgba(94,234,212,.16)'), '', 'scan-beam');
  return s;
})());
SPOTS[5] = { x: 470, y: 301, w: 88 };

// ---------------------------------------------------------------- 6 export: the yellow port crane
scenes[6] = svg(6, 'At the port, a yellow crane lifts the closed Amicis container towards the ship; a bubble above it shows the packages inside, the Amicis parcel among them', (() => {
  let s = rect(0, 0, W, H, C.sky) + cloud(560, 40, 0.8, 'drift') + cloud(70, 74, 0.6, 'drift drift--slow');
  s += rect(0, 268, W, 132, C.deep);
  s += g(strip(o => Array.from({ length: 6 }, (_, i) => rect(o + i * 100 + (i % 2) * 30 + 10, 282 + (i % 3) * 12, 40, 3, 'rgba(255,255,255,.22)', 2)).join('')), '', 'wave-run');
  // the ship being loaded, behind the quay on the right
  s += path('M470 250 H600 V300 H486 Q474 286 470 270 Z', C.ink) + rect(470, 286, 130, 14, C.red) + rect(470, 282, 130, 3, C.white);
  for (let t = 0; t < 3; t++) s += container(482, 232 - t * 16, 76, 16, [C.cBlue, C.cGreen, C.cGrey][t]) + container(560, 232 - t * 16, 76, 16, [C.cRust, C.cSand, C.cBlue][t]);
  // the quay
  s += rect(0, 318, W, 82, C.sand3) + rect(0, 318, W, 4, C.sand2) + rect(0, 314, W, 5, C.yellow) + Array.from({ length: 8 }, (_, i) => rect(i * 80 + 10, 350, 46, 3, C.yellow, 1.5)).join('');
  for (let i = 0; i < 2; i++) for (let r = 0; r < 2; r++) s += container(6 + i * 52, 248 - r * 33, 50, 33, [C.cRust, C.cBlue, C.cGreen, C.cGrey][(i * 2 + r) % 4], { code: ['TGHU 208114', 'MSCU 551027', 'CAIU 730918', 'SEGU 402267'][(i * 2 + r) % 4] });
  // the crane: legs, bracing, boom, machinery house, backstays, warning light
  s += rect(134, 48, 12, 270, C.yellow) + rect(222, 48, 12, 270, C.yellow) + rect(134, 48, 4, 270, C.yellowD) + rect(222, 48, 4, 270, C.yellowD);
  s += line(140, 110, 228, 210, C.yellow, 7) + line(228, 110, 140, 210, C.yellow, 7) + rect(128, 106, 112, 8, C.yellowD) + rect(128, 214, 112, 8, C.yellowD);
  s += rect(124, 306, 24, 12, C.steel) + rect(212, 306, 24, 12, C.steel);              // bogies on the rails
  s += rect(96, 40, 500, 16, C.yellow) + rect(96, 52, 500, 4, C.yellowD);
  for (let i = 0; i < 25; i++) s += line(104 + i * 20, 40, 114 + i * 20, 56, C.yellowD, 1.4);
  s += rect(98, 14, 62, 26, C.yellowD, 3) + rect(104, 20, 50, 5, C.yellow) + line(184, 0, 590, 40, C.steel, 1.6) + line(184, 0, 100, 40, C.steel, 1.6) + rect(178, 0, 12, 40, C.yellowD);
  s += circ(184, 4, 3.5, '#E5484D', ' class="blink"');
  // trolley with its cab
  s += rect(352, 56, 52, 18, C.yellowD, 3) + rect(358, 61, 22, 9, C.glass, 2) + rect(384, 61, 14, 9, C.yellow, 2);
  // hoist cables (stretch as the box is lowered) and the hoisted box
  s += g([[362, 300], [368, 322], [388, 432], [394, 454]].map(([a, b]) => line(a, 74, b, 230, C.ink, 1.5)).join(''), '', 'hoist-cables');
  s += g(
    rect(296, 228, 162, 8, C.ink, 2) + rect(296, 228, 162, 2, C.steel) + rect(292, 230, 10, 8, C.yellow, 1) + rect(452, 230, 10, 8, C.yellow, 1) + circ(377, 232, 2.2, C.tealB, ' class="blink"') +
    container(297, 238, 160, 68, C.ink, { ours: true, code: 'AMCU 482731 7' }) +
    rect(297, 238, 160, 68, 'none', 0, ` stroke="${C.ink2}" stroke-width="1"`) + text(450, 299, '22G1', 'svg-code', ` fill="rgba(255,255,255,.7)" text-anchor="end"`),
    '', 'hoist');
  // the bubble: what's inside this container (the Amicis parcel lands in the empty slot)
  s += g(
    rect(283, 100, 196, 112, C.ink, 16, ' opacity=".18" transform="translate(3 5)"') +
    rect(279, 96, 196, 112, C.white, 16) + rect(279, 96, 196, 112, 'none', 16, ` stroke="${C.tealB}" stroke-width="2.5"`) +
    poly([[364, 207], [390, 207], [377, 230]], C.white) + line(364, 207, 377, 230, C.tealB, 2.5) + line(390, 207, 377, 230, C.tealB, 2.5) + rect(365, 204, 24, 5, C.white) +
    rect(291, 106, 18, 18, C.ink, 5) + mark(300, 115.5, 0.6, C.white, C.tealB) +
    text(314, 113, 'Inside AMCU 482731', 'svg-note-title') + text(314, 122, '40 cartons · sealed', 'svg-note-text') +
    rect(291, 193, 172, 2, C.grey2) +
    carton(294, 193, 30, 28, { d: 9 }) + carton(294, 165, 26, 22, { d: 8, tape: false, label: true }) +
    carton(334, 193, 34, 36, { d: 10, label: true }) + carton(376, 193, 26, 22, { d: 8, tape: false }) +
    `<rect x="408" y="140" width="56" height="54" rx="8" fill="rgba(94,234,212,.14)" stroke="${C.teal}" stroke-width="1.4" stroke-dasharray="3 3"/>`,
    '', 'bubble-pop');
  s += g(path('M0 0 q6 -6 12 0 q6 -6 12 0', 'none', ` stroke="${C.ink}" stroke-width="2" stroke-linecap="round"`), 'translate(540 120)', 'gull');
  return s;
})());
SPOTS[6] = { x: 432, y: 192, w: 60 };

// ---------------------------------------------------------------- 7 international: the ship at sea
scenes[7] = svg(7, 'A container ship with a red hull at sea, a magnifier showing the Amicis parcel aboard, an aircraft overhead', (() => {
  let s = rect(0, 0, W, H, '#E7E1D6');                                                 // late-afternoon sky
  s += circ(108, 112, 30, '#F6E7C4') + g(cloud(300, 90, 0.6) + cloud(560, 64, 0.8), '', 'drift');
  s += g(g(path('M0 10 C 40 2, 120 2, 150 8 C 158 10, 158 16, 150 18 C 120 22, 40 22, 0 16 Z', C.white) +
    path('M62 14 L 92 14 L 70 44 L 58 44 Z', C.grey2) + path('M60 12 L 86 12 L 74 -10 L 64 -10 Z', C.grey2) +
    path('M2 12 L 14 12 L 6 -10 L 0 -10 Z', C.deep) + rect(130, 9, 12, 5, C.glass, 2) + Array.from({ length: 8 }, (_, i) => rect(26 + i * 11, 11, 4, 4, C.glass, 1)).join(''), 'rotate(-6) scale(.7)'), 'translate(30 30)', 'plane-fly');
  s += path('M0 238 Q 90 226 170 236 T 330 232 V240 H0 Z', '#8FA6A4') + rect(0, 236, W, 164, C.deep) + rect(0, 236, W, 2, '#2B5873');   // far coast + horizon
  s += g(strip(o => Array.from({ length: 7 }, (_, i) => rect(o + i * 600 / 7 + (i % 2) * 20, 250 + (i % 4) * 30, 40 + (i % 3) * 18, 2.5, 'rgba(255,255,255,.2)', 2)).join('')), '', 'wave-run');

  // ---- the ship: everything inside rocks together
  let sh = '';
  // superstructure at the stern: stepped decks, bridge with wings, funnel, mast and radar
  sh += rect(52, 132, 66, 94, C.white) + rect(48, 150, 74, 4, C.grey2) + rect(48, 176, 74, 4, C.grey2) + rect(48, 202, 74, 4, C.grey2);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) sh += rect(56 + c * 10, 158 + r * 26, 6, 9, C.glass, 1);
  sh += rect(40, 118, 90, 16, C.white, 2) + rect(44, 122, 82, 6, '#1E3A4C') + rect(36, 132, 98, 3, C.grey2);   // bridge + wings
  sh += rect(64, 86, 30, 32, C.ink, 3) + rect(64, 96, 30, 7, C.teal) + mark(79, 99.5, 0.42, C.white, C.white) + rect(62, 84, 34, 4, C.ink2, 2);   // funnel
  sh += g(circ(80, 72, 5, 'rgba(244,247,246,.75)') + circ(88, 62, 7, 'rgba(244,247,246,.55)') + circ(98, 50, 9, 'rgba(244,247,246,.35)'), '', 'smoke');
  sh += rect(112, 90, 2.5, 28, C.steel) + g(rect(103, 92, 20, 3, C.steel, 1.5), '', 'radar') + circ(113, 88, 2, '#E5484D', ' class="blink"');
  // deck cargo: four bays of 40ft boxes (about 4.7 : 1), varied stack heights, lashing bars between bays
  const cols = ['#3B6E9E', '#A6352D', '#3D7A5A', '#8A949B', '#22416A', '#C9A043', '#E2E7EA', '#5B4B8A'];
  const heights = [4, 5, 5, 3];
  for (let b = 0; b < 4; b++) {
    const bx = 140 + b * 84;
    for (let t = 0; t < heights[b]; t++) {
      const ours = b === 1 && t === 2;                                                  // ours: clear of the magnifier
      sh += container(bx, 208 - t * 18, 82, 18, ours ? C.ink : cols[(b * 3 + t * 5) % cols.length], { ours });
    }
    sh += line(bx + 82, 226, bx + 84, 190, C.chromeD, 1) + line(bx + 84, 226, bx + 82, 190, C.chromeD, 1);
  }
  // hull: raised bow, transom stern, navy topsides, white boot stripe, red underbody
  sh += path('M28 212 L44 212 L48 226 H476 Q508 220 532 196 L518 264 H74 Q50 258 40 240 Z', C.ink);
  sh += path('M44 252 H520 L518 264 H74 Q54 260 44 252 Z', C.red) + path('M42 248 H521 L520 252 H44 Z', C.white);
  sh += rect(48, 224, 428, 3, C.ink2) + text(458, 241, 'AMICIS LINE', 'svg-hull', ` fill="${C.white}" text-anchor="end"`);
  sh += path('M500 214 l9 -2 l2 10 l-6 6 l-6 -5 z', C.steel) + line(505, 222, 505, 236, C.steel, 1.2);          // anchor at the bow
  sh += [0, 1, 2].map(i => rect(512, 236 + i * 5, 5, 1.5, C.white)).join('');                                    // draught marks
  sh += path('M528 232 q10 8 26 6 q-12 8 -30 2 z', 'rgba(255,255,255,.75)', ' class="bow-wave"');
  s += g(sh, '', 'ship-rock');
  // the sea in front of the hull, and the wake behind it
  s += rect(0, 258, W, 142, 'rgba(18,60,82,.66)');
  s += g(strip(o => Array.from({ length: 5 }, (_, i) => rect(o + i * 120 + 30, 290 + (i % 3) * 30, 50, 3, 'rgba(255,255,255,.18)', 2)).join('')), '', 'wave-run wave-run--fast');
  s += g([0, 1, 2].map(i => rect(-40 + i * 26, 262 + i * 6, 70 - i * 16, 3, 'rgba(255,255,255,.4)', 2)).join(''), '', 'wake');
  // lens: a pointer from our container up into the magnified view
  s += path('M298 174 L 362 132 L 372 146 Z', C.white);
  s += circ(420, 104, 62, C.white) + circ(420, 104, 56, '#1A3142') + circ(420, 104, 62, 'none', ` stroke="${C.tealB}" stroke-width="3"`);
  s += rect(370, 128, 100, 6, C.ink2) + rect(372, 134, 96, 2, C.steel);
  return s;
})());
SPOTS[7] = { x: 420, y: 130, w: 82 };

// ---------------------------------------------------------------- 8 delivered
scenes[8] = svg(8, 'The Amicis parcel set down at the recipient’s door, marked as delivered', (() => {
  let s = rect(0, 0, W, H, C.sand2) + rect(0, 330, W, 70, C.sand3);
  s += rect(180, 40, 260, 290, C.paper) + rect(180, 40, 260, 10, C.grey2);
  s += rect(250, 120, 120, 210, C.ink) + rect(262, 132, 96, 110, C.glass) + rect(308, 132, 4, 110, C.ink) + rect(344, 252, 6, 26, C.tealB, 3);
  s += rect(234, 106, 152, 14, C.deep) + rect(282, 86, 56, 16, C.white, 3) + text(310, 98, 'No. 18', 'svg-sign', ` fill="${C.ink}" text-anchor="middle"`);
  s += rect(222, 330, 176, 12, C.grey2) + rect(206, 342, 208, 12, C.grey);
  s += circ(398, 160, 8, C.lamp, ' class="porch-light"') + rect(394, 150, 8, 4, C.ink);
  [[196, 330], [424, 330]].forEach(([x, y]) => { s += rect(x - 16, y - 34, 32, 34, C.deep, 3) + circ(x - 8, y - 54, 16, C.leaf) + circ(x + 8, y - 62, 18, C.leaf) + circ(x, y - 76, 14, C.leaf); });
  s += van(-150, 384);
  s += g(g(circ(0, 0, 34, C.teal) + check(0, 0, 1.5, C.white, 5), 'translate(484 150)'), '', 'badge-pop');
  return s;
})());
SPOTS[8] = { x: 310, y: 331, w: 104 };

for (const [k, data] of Object.entries(scenes)) writeFileSync(join(OUT_PARTIALS, `scene-${k}.html`), data);
writeFileSync(join(OUT_SPOTS, 'spots.json'), JSON.stringify(SPOTS, null, 2) + '\n');
console.log(`wrote ${Object.keys(scenes).length} scene partials and spots.json`);
