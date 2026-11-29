// Tumbleworks — the verlet physics engine. Points + distance constraints,
// circles, ground/platform collision, gravity and wind. No libraries.
import { CONFIG } from './config.js';

export function makePoint(x, y, opts = {}) {
  return {
    x, y, px: x, py: y,
    mass: opts.mass ?? 1,
    fixed: !!opts.fixed,
    radius: opts.radius ?? 4,
    kind: opts.kind ?? 'point',
  };
}

export function makeConstraint(a, b, opts = {}) {
  const dx = b.x - a.x, dy = b.y - a.y;
  return {
    a, b,
    rest: Math.hypot(dx, dy),
    stiff: opts.stiff ?? 1,
    breakable: !!opts.breakable,
    kind: opts.kind ?? 'beam',
    color: opts.color ?? '#b07a3f',
    width: opts.width ?? 7,
    broken: false,
    strain: 0,
  };
}

// A circle body: one point with a radius that rolls on the ground.
export function makeCircle(x, y, radius, opts = {}) {
  const p = makePoint(x, y, { ...opts, radius, kind: 'circle' });
  p.circleRadius = radius;
  return p;
}

export class Engine {
  constructor() {
    this.points = [];
    this.constraints = [];
    this.circles = [];
    this.wind = 0;
    this.time = 0;
    this.platforms = []; // {x, y, w, h} solid rectangles
    this.onBreak = null; // (constraint) => void
    this.onImpact = null; // (point, speed) => void
  }

  addPoint(p) { this.points.push(p); return p; }
  addConstraint(c) { this.constraints.push(c); return c; }
  addCircle(p) { this.circles.push(p); this.points.push(p); return p; }
  removePoint(p) {
    this.points = this.points.filter((q) => q !== p);
    this.circles = this.circles.filter((q) => q !== p);
    this.constraints = this.constraints.filter((c) => c.a !== p && c.b !== p);
  }

  step(dt = 1) {
    this.time += dt;
    // Slowly gusting wind, so flags and balloons drift.
    this.wind = Math.sin(this.time * 0.011) * CONFIG.windMax
      + Math.sin(this.time * 0.0043 + 2) * CONFIG.windMax * 0.6;
    for (const p of this.points) {
      if (p.fixed) continue;
      const vx = (p.x - p.px) * CONFIG.airDrag;
      const vy = (p.y - p.py) * CONFIG.airDrag;
      p.px = p.x; p.py = p.y;
      let g = CONFIG.gravity * p.mass;
      if (p.kind === 'balloon') g = -0.34; // balloons lift
      p.x += vx;
      p.y += vy + g * dt * dt;
      // Wind is a bounded drift, not an acceleration: shift x and px
      // together so it never compounds into runaway velocity.
      const windPush = this.wind * (p.kind === 'balloon' ? 1.6 : 0.12);
      p.x += windPush;
      p.px += windPush;
      if (p.thrust) { p.x += p.thrust.x; p.y += p.thrust.y; }
    }
    for (let i = 0; i < CONFIG.constraintIterations; i++) this.solveConstraints();
    this.collide();
  }

  solveConstraints() {
    for (const c of this.constraints) {
      if (c.broken) continue;
      const dx = c.b.x - c.a.x, dy = c.b.y - c.a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const diff = (dist - c.rest) / dist;
      c.strain = Math.abs(diff);
      if (c.breakable && c.strain > CONFIG.breakStrain) {
        c.broken = true;
        if (this.onBreak) this.onBreak(c);
        continue;
      }
      const k = 0.5 * c.stiff;
      const offX = dx * diff * k, offY = dy * diff * k;
      const wa = c.a.fixed ? 0 : 1 / c.a.mass;
      const wb = c.b.fixed ? 0 : 1 / c.b.mass;
      const sum = wa + wb || 1;
      if (!c.a.fixed) { c.a.x += offX * (wa / sum) * 2; c.a.y += offY * (wa / sum) * 2; }
      if (!c.b.fixed) { c.b.x -= offX * (wb / sum) * 2; c.b.y -= offY * (wb / sum) * 2; }
    }
  }

  collide() {
    for (const p of this.points) {
      if (p.fixed) continue;
      const r = p.circleRadius ?? p.radius;
      const floorY = this.floorAt(p.x);
      if (p.y + r > floorY) {
        const impact = Math.abs(p.y - p.py);
        p.y = floorY - r;
        p.py = p.y + (p.y - p.py) * -0.25; // small bounce
        if (impact > 6 && this.onImpact) this.onImpact(p, impact);
      }
      if (p.y - r < 0) { p.y = r; }
      if (p.x - r < 0) { p.x = r; }
      if (p.x + r > CONFIG.width) { p.x = CONFIG.width - r; }
      for (const pl of this.platforms) {
        if (p.x > pl.x && p.x < pl.x + pl.w && p.y + r > pl.y && p.y + r < pl.y + pl.h + 14 && p.py <= pl.y) {
          p.y = pl.y - r;
        }
      }
    }
  }

  // Ground height at x: flat except the ravine gap.
  floorAt(x) {
    if (x > 560 && x < 760) return CONFIG.height + 400; // the ravine: no floor
    return CONFIG.groundY;
  }
}
