// Smooth scrolling for wheel and trackpad (Lenis). Touch scrolling stays native, where
// the phone's own momentum already feels right. Switched off for reduced motion.
import Lenis from 'lenis';

export let lenis = null;

export function initSmooth() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const header = document.getElementById('header');
  lenis = new Lenis({
    lerp: 0.065,              // how quickly the page catches up with the wheel (lower = silkier)
    wheelMultiplier: 1,
    touchMultiplier: 1,
    smoothWheel: true,
    syncTouch: false,
    autoRaf: true,
    anchors: { offset: -((header?.offsetHeight || 72) + 16), duration: 1.1 },
  });
  window.__lenis = lenis;     // for the browser tests
  return lenis;
}

/** scroll to an element or y position: smooth when Lenis runs, native otherwise */
export function scrollToTarget(target, { duration = 1.1, immediate = false, onComplete } = {}) {
  if (lenis) {
    // lerp: 0 makes Lenis honour the duration (with a lerp set it would ignore it)
    lenis.scrollTo(target, { duration, immediate, lerp: 0, easing: t => 1 - Math.pow(1 - t, 4), onComplete });
    return;
  }
  const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + scrollY;
  scrollTo({ top: y, behavior: immediate ? 'instant' : 'smooth' });
  onComplete?.();
}
