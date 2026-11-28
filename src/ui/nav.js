// Header: mobile menu, scrolled state and the "you are here" link.
export function initNav() {
  const header = document.getElementById('header');
  const btn = document.getElementById('menuBtn');
  const list = document.getElementById('navList');
  if (!header || !btn || !list) return;

  // ---- mobile menu
  const isOpen = () => btn.getAttribute('aria-expanded') === 'true';
  const setOpen = open => {
    btn.setAttribute('aria-expanded', String(open));
    list.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);   // dims the page behind the menu
    btn.querySelector('.sr-only').textContent = open ? 'Close menu' : 'Menu';
  };
  btn.addEventListener('click', () => {
    setOpen(!isOpen());
    if (isOpen()) list.querySelector('a')?.focus();
  });
  list.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen()) { setOpen(false); btn.focus(); }
  });
  // keep focus inside the open menu (button + links)
  document.addEventListener('focusin', e => {
    if (isOpen() && !list.contains(e.target) && e.target !== btn) setOpen(false);
  });
  document.addEventListener('click', e => {
    if (isOpen() && !header.contains(e.target)) setOpen(false);
  });
  matchMedia('(min-width: 1100px)').addEventListener('change', e => { if (e.matches) setOpen(false); });

  // ---- border + shadow once the page has moved
  const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---- highlight the section in view
  const links = [...list.querySelectorAll('a[href^="#"]')];
  const targets = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if (!('IntersectionObserver' in window) || !targets.length) return;
  const visible = new Map();
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => visible.set(en.target, en.isIntersecting));
    const current = targets.find(t => visible.get(t));
    links.forEach(a => {
      const on = current && a.getAttribute('href') === `#${current.id}`;
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  targets.forEach(t => io.observe(t));
}
