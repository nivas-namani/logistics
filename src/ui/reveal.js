// Entrances and route-line drawing: each element is marked .is-in the first time it
// comes into view, and CSS (styles/motion.css) does the rest. Runs once per element.
export function initReveal() {
  const root = document.documentElement;
  const groups = document.querySelectorAll('[data-reveal-group], [data-route]');
  groups.forEach(g => [...g.children].forEach((el, i) => el.style.setProperty('--i', String(i))));

  const targets = document.querySelectorAll('[data-reveal], [data-reveal-group], [data-route]');
  if (!('IntersectionObserver' in window)) return;          // nothing hidden, nothing to do
  root.classList.add('motion-ready');

  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
  targets.forEach(t => io.observe(t));

  // A visitor who jumps to an anchor, or uses find-in-page, shouldn't land on hidden
  // text: anything already above the fold of the new position is revealed at once.
  addEventListener('hashchange', () => requestAnimationFrame(() => {
    targets.forEach(t => { if (t.getBoundingClientRect().top < innerHeight) t.classList.add('is-in'); });
  }));
}
