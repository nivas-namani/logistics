// The story: an intro page and eight stage pages pinned to the screen, one parcel.
//
// The page position p (0 = intro … 8 = delivered) comes straight from the scroll
// position. Inside the story one wheel gesture (or arrow / Page Down) glides exactly one
// stage, eased, through Lenis (src/ui/smooth.js); touch scrolls natively and settles on
// the nearest stage when it comes to rest. Outside the story scrolling is free.
//
// Per frame: one scroll read, then transform/opacity writes only. Everything that needs
// layout (art boxes, page height, tracker width) is measured once and again on resize.
import SPOTS from '../assets/illustrations/spots.json';
import { lenis, scrollToTarget } from '../ui/smooth.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (v, a, b) => clamp((v - a) / (b - a));
const inOut = t => t * t * t * (t * (t * 6 - 15) + 10);   // zero speed at both ends
const out = t => 1 - Math.pow(1 - t, 3);

export function initStory() {
  const story = document.querySelector('.story');
  const stage = document.getElementById('stage');
  const parcel = document.getElementById('parcel');
  if (!story || !stage || !parcel) return;
  const shadow = document.getElementById('parcelShadow');
  const cards = [...stage.querySelectorAll('.card')];
  const N = cards.length;
  const arts = cards.map(c => c.querySelector('.card__art'));
  const shades = cards.map(c => c.querySelector('.card__shade'));
  const kids = cards.map(c => [...c.querySelector('.card__text').children]);
  const dark = cards.map(c => c.classList.contains('card--dark'));
  const sleeve = parcel.querySelector('.parcel__sleeve');
  const stops = [...stage.querySelectorAll('.rail__stops a')];
  const line = stage.querySelector('.rail__line');
  const railFill = document.getElementById('railFill');
  const railParcel = document.getElementById('railParcel');
  const railNum = document.getElementById('railNum');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const PARCEL_W = 200, PARCEL_H = PARCEL_W * 100 / 120, AX = 0.375, AY = 0.95;   // anchor in the parcel image
  const ART_LAG = 70;                                       // px the scene trails its text while a page slides in

  let top0 = 0, H = innerHeight, spots = [], lineH = 0;
  function measure() {
    H = stage.clientHeight || innerHeight;
    top0 = story.getBoundingClientRect().top + scrollY;
    // the rail's line runs exactly from the first stop's centre to the last; the parcel rides it
    if (line && stops.length) {
      const list = stops[0].closest('ol');
      const c = a => list.offsetTop + a.offsetTop + a.offsetHeight / 2;   // the link's own box (phones give it a negative margin)
      const y0 = c(stops[0]), y1 = c(stops[stops.length - 1]);
      line.style.top = `${y0}px`; line.style.height = `${y1 - y0}px`; line.style.bottom = 'auto';
      if (railParcel) railParcel.style.top = `${y0 - railParcel.offsetHeight / 2}px`;
      lineH = y1 - y0;
    }
    // each scene's art box inside its page (offsets ignore the slide transforms)
    spots = cards.map((c, k) => {
      const art = arts[k], sp = SPOTS[k], w = art.offsetWidth, h = art.offsetHeight;
      return { x: art.offsetLeft + sp.x / 600 * w, y: art.offsetTop + sp.y / 400 * h, s: (sp.w / 600 * w) / PARCEL_W };
    });
  }
  const rawP = () => (scrollY - top0) / H;
  const yOf = k => top0 + k * H;

  /** how far page k has slid in (0 = below the screen, 1 = in place) */
  const arrived = (k, p) => (k === 0 ? 1 : inOut(seg(p - (k - 1), 0.04, 0.96)));
  /** vertical offset of page k: slides up into place, then lifts a touch as the next covers it */
  const pageY = (k, p) => (1 - arrived(k, p)) * H - (k < N - 1 ? arrived(k + 1, p) * H * 0.04 : 0);
  /** the scene trails its page slightly on the way in (depth) */
  const artY = (k, p) => (1 - arrived(k, p)) * ART_LAG;

  let current = -1, lastP = -1, queued = false;
  function render() {
    queued = false;
    let p = clamp(rawP(), 0, N - 1);
    if (reduce.matches) p = Math.round(p);                   // reduced motion: straight cuts, no travel
    if (p === lastP) return;
    lastP = p;
    const i = Math.min(N - 2, Math.floor(p)), t = p - i;

    // ---- pages: the one sliding in, and the one it covers (which sinks back and dims)
    cards.forEach((c, k) => {
      if (k > i + 1) { if (c._park !== 1) { c.style.transform = 'translate3d(0, 100%, 0)'; c.classList.remove('is-moving'); c._park = 1; } return; }
      if (k < i) { if (c._park !== -1) { c.style.transform = `translate3d(0, ${(-H * 0.04).toFixed(1)}px, 0) scale(.94)`; shades[k].style.opacity = '0.45'; c.classList.add('is-moving'); c._park = -1; } return; }
      c._park = 0;
      const next = k < N - 1 ? arrived(k + 1, p) : 0;
      const sink = 1 - 0.06 * next;
      c.style.transform = `translate3d(0, ${pageY(k, p).toFixed(1)}px, 0)${next > 0 ? ` scale(${sink.toFixed(4)})` : ''}`;
      c.classList.toggle('is-moving', k > 0 && (arrived(k, p) < 1 || next > 0));
      shades[k].style.opacity = (next * 0.45).toFixed(3);
      if (k > 0) {
        const e = arrived(k, p);
        arts[k].style.transform = `translate3d(0, ${artY(k, p).toFixed(1)}px, 0)`;
        // lines rise in behind the page edge, one after another
        kids[k].forEach((el, n) => {
          const u = clamp((e - 0.12 - n * 0.07) / 0.6);
          el.style.transform = `translate3d(0, ${((1 - out(u)) * (30 + n * 14)).toFixed(1)}px, 0)`;
          el.style.opacity = out(u).toFixed(3);
        });
      }
    });

    // ---- the parcel: from its spot in page i to its spot in page i+1, riding with both pages.
    // (the covered page's sink is ignored for the take-off point: the parcel leaves before it is noticeable)
    const A = spots[i], B = spots[i + 1];
    const ay = A.y + pageY(i, p) + (i > 0 ? artY(i, p) : 0), by = B.y + pageY(i + 1, p) + artY(i + 1, p);
    const f = inOut(seg(t, 0.12, 0.86));
    const lift = Math.min(H * 0.18, 70 + Math.abs(B.x - A.x) * 0.25) * Math.sin(Math.PI * f);
    const x = lerp(A.x, B.x, f), ground = lerp(ay, by, f), y = ground - lift;
    const sc = Math.exp(lerp(Math.log(A.s), Math.log(B.s), f));
    const tilt = Math.sin(Math.PI * f) * 8 * Math.sign(B.x - A.x || 1);
    parcel.style.transform = `translate3d(${(x - PARCEL_W * AX).toFixed(1)}px, ${(y - PARCEL_H * AY).toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
    if (shadow) {
      // the shadow stays on the ground and fades and shrinks as the parcel lifts away from it
      const air = lift / (H * 0.18);
      shadow.style.transform = `translate3d(${(x + (PARCEL_W * 0.03) * sc).toFixed(1)}px, ${(ground - 2).toFixed(1)}px, 0) scale(${(sc * 0.62 * (1 - 0.35 * air)).toFixed(4)}, ${(sc * 0.9).toFixed(4)})`;
      shadow.style.opacity = (0.9 - 0.6 * air).toFixed(3);
    }

    // ---- the Amicis cover drops onto the parcel as it reaches the warehouse
    const cover = seg(p, 4.55, 4.92);
    sleeve.style.opacity = cover.toFixed(3);
    sleeve.style.transform = `translateY(${((1 - out(cover)) * -14).toFixed(2)}px)`;

    // ---- rail: the line fills downward and the little parcel rides it continuously
    const along = clamp((p - 1) / (N - 2));
    if (railFill) railFill.style.transform = `scaleY(${along.toFixed(4)})`;
    if (railParcel) railParcel.style.transform = `translate3d(0, ${(along * lineH).toFixed(1)}px, 0)`;
    const at = Math.round(p);
    if (at !== current) {
      if (current >= 0) cards[current].classList.remove('is-active');
      cards[at].classList.add('is-active');                  // only this page's scene animates
      current = at;
      stops.forEach((a, k) => {
        if (k + 1 === at) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
        a.classList.toggle('is-passed', k + 1 < at);
      });
      if (railNum) railNum.textContent = String(at).padStart(2, '0');
      stage.classList.toggle('is-dark', dark[at]);
    }
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(render); } };
  // With Lenis the story draws inside Lenis's own frame, on the same frame the page moves
  // (a separate rAF would draw one frame late, which reads as a faint judder).
  if (lenis) lenis.on('scroll', () => { queued = false; render(); });
  const remeasure = () => { measure(); lastP = -1; queue(); };

  // ---- gentle settle: when scrolling stops between two pages, glide to the one you were heading for
  let lastY = scrollY, dir = 0, idle = 0, touching = false, settling = false, gliding = false;
  function settle() {
    if (touching || settling || gliding || reduce.matches) return;   // never cut a stage glide short
    const raw = rawP();
    if (raw <= 0.001 || raw >= N - 1 - 0.001) return;        // outside the story (or at its ends)
    const frac = raw - Math.floor(raw);
    if (frac < 0.004 || frac > 0.996) return;               // already on a page
    // a deliberate nudge (12% of a page) is enough to go on; less springs back
    let k = dir > 0 ? (frac > 0.12 ? Math.ceil(raw) : Math.floor(raw)) : dir < 0 ? (frac < 0.88 ? Math.floor(raw) : Math.ceil(raw)) : Math.round(raw);
    k = clamp(k, 0, N - 1);
    settling = true;
    scrollToTarget(yOf(k), { duration: 0.7 + 0.9 * Math.abs(k - raw), onComplete: () => { settling = false; } });
    setTimeout(() => { settling = false; }, 1400);           // in case the glide is interrupted
  }
  addEventListener('scroll', () => {
    const y = scrollY;
    if (Math.abs(y - lastY) > 0.5) dir = Math.sign(y - lastY);
    lastY = y;
    queue();
    clearTimeout(idle);
    idle = setTimeout(settle, lenis ? 90 : 140);             // Lenis has already eased out by now
  }, { passive: true });
  addEventListener('touchstart', () => { touching = true; clearTimeout(idle); }, { passive: true });
  addEventListener('touchend', () => { touching = false; clearTimeout(idle); idle = setTimeout(settle, 220); }, { passive: true });
  addEventListener('wheel', () => { if (settling && lenis && !gliding) settling = false; }, { passive: true });

  // ---- one wheel gesture = one stage (inside the story only)
  // Lenis hands us each wheel event first (virtualScroll). Inside the story we turn the
  // first event of a gesture into a full, eased glide to the next or previous stage and
  // swallow the rest of that gesture (including trackpad momentum), so a flick never
  // skips a stage and the page never stops half-way. At the story's two ends, and
  // everywhere else on the page, wheel scrolling stays free and smooth.
  let glideK = 0, lastWheel = 0, lastDir = 0, lastAbs = 0, glideTimer = 0;
  const easeGlide = t => -(Math.cos(Math.PI * t) - 1) / 2;   // gentle ease-in-out: on-screen travel, no sudden start
  function glideTo(k) {
    gliding = true; settling = true; glideK = k;
    clearTimeout(glideTimer);
    const dist = Math.abs(k - rawP());
    lenis.scrollTo(yOf(k), {
      // slow enough to follow the parcel from scene to scene (about 1.6 s a stage)
      duration: 1.6 + 0.18 * Math.min(4, Math.max(0, dist - 1)), easing: easeGlide, lerp: 0, lock: true, force: true,   // lerp: 0 so Lenis uses this exact duration
      onComplete: () => { gliding = false; settling = false; },
    });
    glideTimer = setTimeout(() => { gliding = false; settling = false; }, 3000);
  }
  if (lenis) {
    lenis.options.virtualScroll = ({ deltaY, event }) => {
      if (event.type !== 'wheel' || event.ctrlKey || reduce.matches) return true;
      const dir = Math.sign(deltaY);
      if (!dir) return true;
      const raw = rawP();
      if (raw < -0.02 || raw > N - 1 + 0.02) return true;                 // not in the story: free scrolling
      if ((dir < 0 && raw <= 0.01) || (dir > 0 && raw >= N - 1 - 0.01)) return true;   // leaving at either end
      event.preventDefault();
      const now = performance.now(), a = Math.abs(deltaY);
      // a new gesture: after a pause, on a change of direction, or a fresh flick over fading momentum
      const fresh = now - lastWheel > 220 || dir !== lastDir || (a > lastAbs * 2.2 && a > 30);
      lastWheel = now; lastDir = dir; lastAbs = a;
      if (!fresh) return false;
      if (gliding) {
        // a second flick the same way carries on to the following stage, but only once the
        // current glide is nearly there (so two quick flicks never skip a stage unseen)
        const ahead = Math.sign(glideK - raw) === dir;
        if (!ahead || Math.abs(glideK - raw) > 0.35) return false;
        glideTo(clamp(glideK + dir, 0, N - 1));
        return false;
      }
      const k = dir > 0 ? Math.floor(raw + 0.02) + 1 : Math.ceil(raw - 0.02) - 1;
      glideTo(clamp(k, 0, N - 1));
      return false;
    };
  }
  // the keyboard gets the same one-stage steps inside the story
  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !lenis) return;
    if (e.target.closest('input, textarea, select, button, a, [contenteditable]') && e.key === ' ') return;
    if (e.target.closest('input, textarea, select, [contenteditable]')) return;
    const down = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey);
    const up = e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey);
    if (!down && !up) return;
    const raw = rawP();
    if (raw < -0.02 || raw > N - 1 + 0.02 || (up && raw <= 0.01) || (down && raw >= N - 1 - 0.01)) return;
    e.preventDefault();
    if (gliding) return;
    glideTo(clamp(down ? Math.floor(raw + 0.02) + 1 : Math.ceil(raw - 0.02) - 1, 0, N - 1));
  });

  // ---- links and buttons that go to a page of the story (tracker stops, "Follow a parcel")
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-go]');
    if (!el || !(+el.dataset.go >= 0) || +el.dataset.go >= N) return;
    e.preventDefault();
    const k = +el.dataset.go;
    scrollToTarget(yOf(k), { duration: Math.min(3, 1.2 + 0.28 * Math.abs(k - rawP())), immediate: reduce.matches });
  });
  // keyboard users tabbing into a page's buttons: bring that page on screen
  stage.addEventListener('focusin', e => {
    const k = cards.indexOf(e.target.closest('.card'));
    if (k >= 0 && Math.round(rawP()) !== k) scrollToTarget(yOf(k), { immediate: true });
  });

  measure(); render();
  addEventListener('resize', remeasure);
  addEventListener('load', remeasure);
  document.fonts?.ready.then(remeasure);
  reduce.addEventListener?.('change', remeasure);
}
