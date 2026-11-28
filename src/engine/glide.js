// Glide — the page-motion engine.
// Every page change is a minimum-jerk trajectory (the curve a steady human hand follows):
// position, velocity and acceleration are continuous, there is no sudden start and no
// bump on arrival. A move can be re-aimed mid-flight; the new curve starts with the
// current velocity, so chained gestures never stutter.

/** quintic with x(0)=0, x'(0)=m, x''(0)=0, x(1)=D, x'(1)=0, x''(1)=0 (u in 0..1) */
function quintic(D, m) {
  const r = D - m;
  const a3 = 4 * m + 10 * r, a4 = -7 * m - 15 * r, a5 = 3 * m + 6 * r;
  return {
    x: u => u * (m + u * u * (a3 + u * (a4 + u * a5))),
    v: u => m + u * u * (3 * a3 + u * (4 * a4 + u * 5 * a5)),   // dx/du
  };
}

export class Glide {
  constructor() { this.active = false; this.y = 0; }
  /** start (or re-aim) a move from `from` to `to` over `dur` seconds, starting at velocity v0 (px/s) */
  to(from, to, dur, now, v0 = 0) {
    const D = to - from;
    let m = v0 * dur;                                   // initial velocity in u-units
    // keep the start velocity in the direction of travel and never fast enough to overshoot
    if (D === 0 || Math.sign(m) !== Math.sign(D)) m = 0;
    else if (Math.abs(m) > Math.abs(D) * 1.5) m = D * 1.5;
    this.from = from; this.target = to; this.dur = Math.max(0.05, dur); this.t0 = now;
    this.q = quintic(D, m); this.active = true; this.y = from;
    return this;
  }
  // (input events can carry a slightly later clock than the frame that follows them)
  progress(now) { return this.active ? Math.min(1, Math.max(0, (now - this.t0) / 1000 / this.dur)) : 1; }
  /** exact position at `now` without advancing */
  at(now) { return this.active ? this.from + this.q.x(this.progress(now)) : this.y; }
  /** current velocity in px/s */
  velocity(now) { return this.active ? this.q.v(this.progress(now)) / this.dur : 0; }
  /** advance; returns the position, or null when idle */
  step(now) {
    if (!this.active) return null;
    const u = this.progress(now);
    this.y = this.from + this.q.x(u);
    if (u >= 1) { this.y = this.target; this.active = false; }
    return this.y;
  }
  stop() { this.active = false; }
}
