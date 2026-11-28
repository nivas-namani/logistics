// Shipping guide — a trial of the Motion library (motion.dev), on this page only.
// To remove the trial: delete guide.html, this file and src/styles/guide.css, and the
// two links to guide.html (partials/footer.html, services.html).
//
// Motion is used where a spring or an interruptible animation earns its place:
//   - the suggestion card enters with a spring and swaps with one (blur bridges the crossfade)
//   - a live route preview: the vehicle crosses at its mode's pace; the route bends with a spring
//   - speed and cost meters spring to each mode's values
//   - answer buttons respond to presses with a spring
//   - FAQ answers open and close with a height spring that can be interrupted
//   - the FAQ list staggers in once, when it comes into view
//   - a thin reading-progress bar follows the scroll
import { animate, inView, scroll, stagger, press } from 'motion';
import './styles/guide.css';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPRING = { type: 'spring', bounce: 0.18, duration: 0.55 };
const SNAPPY = { type: 'spring', bounce: 0, duration: 0.35 };

// ---------------------------------------------------------------- the advice
// An honest rule of thumb from the transport-mode comparison on the services page.
// route: the curve the vehicle travels in the preview (a high arc for air, a slow swell for
// sea, the straight road); trip: seconds per crossing, so the preview shows relative speed
const MODES = {
  air:  { name: 'Air freight', icon: 'i-plane', trade: 'The highest cost per kilo, but the shortest wait.',
          route: [30, 90, 90, 2, 210, 2, 270, 90], trip: 1.6, speed: [0.95, 'Fastest'], cost: [0.9, 'Highest'] },
  sea:  { name: 'Sea freight', icon: 'i-ship', trade: 'The lowest cost per kilo, but plan in weeks.',
          route: [30, 90, 110, 116, 190, 64, 270, 90], trip: 5.2, speed: [0.2, 'Slowest'], cost: [0.15, 'Lowest'] },
  road: { name: 'Road freight', icon: 'i-truck', trade: 'Flexible and good value, for routes that cross land borders.',
          route: [30, 90, 110, 86, 190, 94, 270, 90], trip: 3.1, speed: [0.55, 'Days'], cost: [0.5, 'Moderate'] },
  talk: { name: 'Talk to us first', icon: 'i-person', trade: 'Urgent full containers need planning. We will look at sea, air and split options with you.',
          route: [30, 90, 100, 36, 200, 36, 270, 90], trip: 2.4, speed: [0.5, 'Depends'], cost: [0.5, 'Depends'] },
};
const toD = a => `M${a[0]} ${a[1]} C ${a[2]} ${a[3]}, ${a[4]} ${a[5]}, ${a[6]} ${a[7]}`;
const bez = (a, t) => {            // a point on the cubic curve a at t
  const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [k[0] * a[0] + k[1] * a[2] + k[2] * a[4] + k[3] * a[6], k[0] * a[1] + k[1] * a[3] + k[2] * a[5] + k[3] * a[7]];
};
const ADVICE = {
  week:  { cartons: ['air', 'A few cartons that must arrive this week should fly: air is the only mode fast enough over long distances.'],
           pallets: ['air', 'Pallets due this week usually need air freight. On a short regional route, road can also make it.'],
           container: ['talk', 'A full container in a week is rarely possible by sea. Let us look at the options with you.'] },
  month: { cartons: ['air', 'A few cartons within a month travel well by air: quick, and the cost per kilo matters less at this size.'],
           pallets: ['sea', 'Pallets with a few weeks to spare usually go by sea in a shared container, the economical choice.'],
           container: ['sea', 'A full container with weeks to spare is what sea freight is for: the lowest cost per kilo.'] },
  flex:  { cartons: ['sea', 'With no deadline, even a few cartons can share a container by sea and cost far less than air.'],
           pallets: ['sea', 'Pallets with no rush go by sea in a shared container: the most economical option.'],
           container: ['sea', 'A full container with no rush: sea freight, a whole container to yourself.'] },
};

function initAdvice() {
  const form = document.getElementById('chooser');
  const card = document.getElementById('advice');
  if (!form || !card) return;
  const el = id => document.getElementById(id);
  const icon = el('adviceIcon'), modeEl = el('adviceMode'), whyEl = el('adviceWhy'), tradeEl = el('adviceTrade'), cta = el('adviceCta');
  const svg = card.querySelector('.advice__icon');
  const routeEl = el('routePath'), routeShadow = el('routeShadow'), vehicle = el('vehicle'), vehicleIcon = el('vehicleIcon');
  const speedBar = el('speedBar'), costBar = el('costBar'), speedText = el('speedText'), costText = el('costText');
  let last = '', curve = MODES.air.route.slice(), trip = null, morph = null;

  // the vehicle crosses from the supplier to the door, again and again, at its mode's pace
  const place = t => { const [x, y] = bez(curve, t); vehicle.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); };
  function travel(m) {
    trip?.stop();
    if (reduce) { place(0.5); return; }
    trip = animate(0, 1, { duration: m.trip, ease: [0.65, 0, 0.35, 1], repeat: Infinity, repeatDelay: 0.6, onUpdate: place });
  }
  // the route bends into its new shape with a spring
  function bend(to) {
    morph?.stop();
    const from = curve.slice();
    const set = t => { curve = from.map((v, i) => v + (to[i] - v) * t); const d = toD(curve); routeEl.setAttribute('d', d); routeShadow.setAttribute('d', d); };
    if (reduce) { set(1); return; }
    morph = animate(0, 1, { type: 'spring', bounce: 0.25, duration: 0.8, onUpdate: set });
  }
  function meters(m, first) {
    speedText.textContent = m.speed[1]; costText.textContent = m.cost[1];
    if (reduce) { speedBar.style.transform = `scaleX(${m.speed[0]})`; costBar.style.transform = `scaleX(${m.cost[0]})`; return; }
    animate(speedBar, { scaleX: first ? [0, m.speed[0]] : m.speed[0] }, { type: 'spring', bounce: 0.2, duration: 0.8, delay: first ? 0.6 : 0 });
    animate(costBar, { scaleX: first ? [0, m.cost[0]] : m.cost[0] }, { type: 'spring', bounce: 0.2, duration: 0.8, delay: first ? 0.7 : 0.06 });
  }

  function fill() {
    const when = form.elements.when.value, size = form.elements.size.value;
    const [key, why] = ADVICE[when][size], m = MODES[key];
    icon.setAttribute('href', `#${m.icon}`);
    vehicleIcon.setAttribute('href', `#${m.icon}`);
    modeEl.textContent = m.name; whyEl.textContent = why; tradeEl.textContent = m.trade;
    const mode = key === 'talk' ? 'Advise me' : m.name;
    cta.href = `./contact.html?mode=${encodeURIComponent(mode)}#quote`;
    cta.textContent = key === 'talk' ? 'Ask us about your shipment' : `Get a quote for ${m.name.toLowerCase()}`;
    return key;
  }

  async function update() {
    if (reduce) { fill(); return; }
    // out: a quick lift and blur, so the two states blend instead of overlapping
    await animate(card, { opacity: 0.25, y: -6, filter: 'blur(3px)' }, { duration: 0.14, ease: [0.23, 1, 0.32, 1] }).finished;
    const key = fill();
    // in: a spring back into place; the icon redraws only when the mode actually changes
    animate(card, { opacity: 1, y: [8, 0], filter: 'blur(0px)' }, SPRING);
    if (key !== last) {
      animate(svg, { scale: [0.7, 1], rotate: [-8, 0] }, { type: 'spring', bounce: 0.35, duration: 0.6 });
      bend(MODES[key].route); travel(MODES[key]); meters(MODES[key]);
    }
    last = key;
  }
  last = fill();
  curve = MODES[last].route.slice();
  routeEl.setAttribute('d', toD(curve)); routeShadow.setAttribute('d', toD(curve));
  place(0);
  form.addEventListener('change', update);

  // entrance: the questions rise in one after another, the suggestion card springs in from the side
  if (!reduce) {
    animate('.chooser__title, .chooser__q, .chooser__note', { opacity: [0, 1], y: [18, 0] }, { delay: stagger(0.09, { startDelay: 0.25 }), type: 'spring', bounce: 0, duration: 0.7 });
    animate(card, { opacity: [0, 1], x: [48, 0] }, { type: 'spring', bounce: 0.18, duration: 0.9, delay: 0.4 });
    animate(svg, { scale: [0.6, 1], rotate: [-12, 0] }, { type: 'spring', bounce: 0.4, duration: 0.7, delay: 0.65 });
  }
  meters(MODES[last], true);
  setTimeout(() => travel(MODES[last]), reduce ? 0 : 900);

  // presses: a spring down, and back on release (interruptible, so fast taps feel right)
  if (!reduce) press('.chooser .seg__opt', opt => {
    const span = opt.querySelector('span');
    animate(span, { scale: 0.95 }, SNAPPY);
    return () => animate(span, { scale: 1 }, { type: 'spring', bounce: 0.3, duration: 0.4 });
  });
}

// ---------------------------------------------------------------- FAQ
function initFaq() {
  const items = [...document.querySelectorAll('.faq__details')];
  items.forEach(d => {
    const summary = d.querySelector('summary'), body = d.querySelector('.faq__a'), icon = d.querySelector('.faq__icon');
    let anim = null;
    summary.addEventListener('click', e => {
      if (reduce) return;                                   // native open/close
      e.preventDefault();
      const opening = !d.open;
      anim?.stop();
      if (opening) {
        d.open = true;
        const h = body.scrollHeight;
        anim = animate(body, { height: [0, h], opacity: [0, 1] }, SPRING);
        anim.finished.then(() => { body.style.height = ''; }).catch(() => {});
      } else {
        anim = animate(body, { height: [body.offsetHeight, 0], opacity: 0 }, SNAPPY);
        anim.finished.then(() => { d.open = false; body.style.height = ''; body.style.opacity = ''; }).catch(() => {});
      }
      animate(icon, { rotate: opening ? -90 : 0 }, SNAPPY);
    });
  });

  const list = document.querySelector('.faq__list');
  if (!list || reduce) return;
  const lis = [...list.children];
  lis.forEach(li => { li.style.opacity = '0'; });
  inView(list, () => {
    animate(lis, { opacity: [0, 1], y: [18, 0] }, { delay: stagger(0.06), type: 'spring', bounce: 0, duration: 0.6 });
  }, { margin: '0px 0px -15% 0px' });
}

// ---------------------------------------------------------------- reading progress
function initProgress() {
  const bar = document.querySelector('.guide-progress i');
  if (!bar) return;
  if (reduce) { bar.parentElement.hidden = true; return; }
  scroll(animate(bar, { scaleX: [0, 1] }, { ease: 'linear' }));
}

initAdvice();
initFaq();
initProgress();
