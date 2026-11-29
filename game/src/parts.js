// Tumbleworks — part definitions and drawing. Each part is built from
// engine points + constraints, and drawn with its own material look.
import { CONFIG, partDef } from './config.js';
import { makePoint, makeConstraint, makeCircle } from './physics.js';

export class Parts {
  constructor(engine) {
    this.engine = engine;
    this.built = []; // {id, points, constraints, kind}
  }

  // Place a part. For drag parts (beam/plank/rope/spring) pass start+end;
  // for click parts pass a single point.
  place(id, x1, y1, x2, y2) {
    const e = this.engine;
    const mk = (x, y, mass = 1) => e.addPoint(makePoint(x, y, { mass }));
    let part = null;
    if (id === 'beam' || id === 'plank') {
      // Snap each end to a nearby existing joint so beams form real
      // connected structures instead of loose sticks.
      const a = this.nearestPoint(x1, y1, 30) ?? mk(x1, y1);
      const b = this.nearestPoint(x2 ?? x1 + 70, y2 ?? y1, 30) ?? mk(x2 ?? x1 + 70, y2 ?? y1);
      const c = e.addConstraint(makeConstraint(a, b, {
        breakable: id === 'beam', kind: id, color: partDef(id).color, width: id === 'beam' ? 8 : 10,
      }));
      part = { id, points: [a, b], constraints: [c], kind: id };
    } else if (id === 'wheel') {
      const p = e.addCircle(makeCircle(x1, y1, 22, { mass: 2 }));
      part = { id, points: [p], constraints: [], kind: 'wheel' };
    } else if (id === 'ball') {
      const p = e.addCircle(makeCircle(x1, y1, 18, { mass: 5 }));
      part = { id, points: [p], constraints: [], kind: 'ball' };
    } else if (id === 'balloon') {
      const p = e.addPoint(makePoint(x1, y1, { mass: 0.4, kind: 'balloon', radius: 6 }));
      part = { id, points: [p], constraints: [], kind: 'balloon' };
    } else if (id === 'rope' || id === 'spring') {
      const a = this.nearestPoint(x1, y1, 60) ?? mk(x1, y1, 0.6);
      const b = this.nearestPoint(x2, y2, 60) ?? mk(x2 ?? x1 + 60, y2 ?? y1, 0.6);
      const c = e.addConstraint(makeConstraint(a, b, {
        stiff: id === 'rope' ? 0.9 : 0.35, kind: id,
        color: partDef(id).color, width: id === 'rope' ? 3 : 5, breakable: false,
      }));
      part = { id, points: [a, b], constraints: [c], kind: id };
    } else if (id === 'thruster') {
      const anchor = this.nearestPoint(x1, y1, 80) ?? mk(x1, y1, 1);
      anchor.thrust = { x: 0.15, y: -0.05 };
      anchor.isThruster = true;
      part = { id, points: [anchor], constraints: [], kind: 'thruster' };
    }
    if (part) this.built.push(part);
    return part;
  }

  nearestPoint(x, y, maxDist = 70) {
    let best = null, bestD = maxDist;
    for (const p of this.engine.points) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  removeAt(x, y, maxDist = 40) {
    const p = this.nearestPoint(x, y, maxDist);
    if (!p) return false;
    this.engine.removePoint(p);
    this.built = this.built.filter((b) => b.points.some((q) => q === p) ? false : true);
    // Drop parts left with no live points.
    this.built = this.built.filter((b) => b.points.some((q) => this.engine.points.includes(q)));
    return true;
  }

  clear() {
    for (const b of this.built) for (const p of b.points) this.engine.removePoint(p);
    this.built = [];
  }

  draw(ctx) {
    for (const b of this.built) {
      for (const c of b.constraints) {
        if (c.broken) continue;
        ctx.strokeStyle = c.color;
        ctx.lineWidth = c.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (c.kind === 'spring') {
          // Zig-zag coil between the two ends.
          const steps = 8;
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const px = c.a.x + (c.b.x - c.a.x) * t;
            const py = c.a.y + (c.b.y - c.a.y) * t + (i % 2 ? 8 : -8) * (i > 0 && i < steps ? 1 : 0);
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
        } else {
          ctx.moveTo(c.a.x, c.a.y);
          ctx.lineTo(c.b.x, c.b.y);
        }
        ctx.stroke();
        // Bolt heads at beam joints.
        if (c.kind === 'beam' || c.kind === 'plank') {
          for (const p of [c.a, c.b]) {
            ctx.fillStyle = '#5c3d1e';
            ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      for (const p of b.points) {
        if (b.kind === 'wheel') {
          ctx.fillStyle = CONFIG.colors.wheel;
          ctx.beginPath(); ctx.arc(p.x, p.y, 22, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = CONFIG.colors.hub;
          ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#cfd6de'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 18, p.y); ctx.stroke();
        } else if (b.kind === 'ball') {
          const g = ctx.createRadialGradient(p.x - 6, p.y - 6, 2, p.x, p.y, 20);
          g.addColorStop(0, '#6f8fb5'); g.addColorStop(1, '#24344d');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, 18, 0, Math.PI * 2); ctx.fill();
        } else if (b.kind === 'balloon') {
          ctx.fillStyle = CONFIG.colors.balloon;
          ctx.beginPath(); ctx.ellipse(p.x, p.y - 22, 20, 26, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#8a2f28'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(p.x, p.y + 4); ctx.lineTo(p.x, p.y); ctx.stroke();
          ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.ellipse(p.x - 7, p.y - 32, 5, 8, -0.4, 0, Math.PI * 2); ctx.fill();
        } else if (b.kind === 'thruster' && p.isThruster) {
          ctx.fillStyle = CONFIG.colors.thruster;
          ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffe08a';
          ctx.beginPath(); ctx.arc(p.x - 8, p.y + 3, 5, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }
}
