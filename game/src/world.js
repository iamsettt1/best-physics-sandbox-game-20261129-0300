// Tumbleworks — the workshop yard: static scenery, platforms, the ravine,
// the windmill, target crates/dummies, the flag platform, and the three
// timed challenge rounds.
import { CONFIG } from './config.js';
import { makePoint, makeConstraint, makeCircle } from './physics.js';

export const CHALLENGES = [
  { id: 1, name: "Bridge the Gap", goal: 'Span the ravine and get the cart across', seconds: 90 },
  { id: 2, name: "Knock 'Em Down", goal: 'Topple the crate tower with limited parts', seconds: 90 },
  { id: 3, name: 'Sky Hook', goal: 'Lift the cargo to the high platform with balloons', seconds: 90 },
];

export class World {
  constructor(engine, parts) {
    this.engine = engine;
    this.parts = parts;
    this.windmillAngle = 0;
    this.crates = []; // {x, y, w, h, toppled}
    this.dummies = [];
    this.cart = null;
    this.cargo = null;
    this.flagX = 1150;
  }

  // Static scenery the engine collides with.
  setupPlatforms() {
    this.engine.platforms = [
      { x: 90, y: 470, w: 170, h: 18 },   // left ledge
      { x: 990, y: 300, w: 180, h: 18 },  // high flag platform
      { x: 330, y: 540, w: 120, h: 16 },  // mid step
    ];
  }

  // Challenge 1: a little cart waiting at the ravine's left edge.
  buildCart() {
    const e = this.engine;
    const w1 = e.addCircle(500, 604, 16, { mass: 2 });
    const w2 = e.addCircle(548, 604, 16, { mass: 2 });
    const body1 = e.addPoint(makePoint(500, 582, { mass: 1 }));
    const body2 = e.addPoint(makePoint(548, 582, { mass: 1 }));
    e.addConstraint(makeConstraint(body1, body2, { kind: 'beam', color: '#7d8aa0', width: 6 }));
    e.addConstraint(makeConstraint(body1, w1, { kind: 'beam', color: '#7d8aa0', width: 4 }));
    e.addConstraint(makeConstraint(body2, w2, { kind: 'beam', color: '#7d8aa0', width: 4 }));
    this.cart = { wheels: [w1, w2], body: [body1, body2] };
  }

  // Challenge 2: a stack of crates the player must topple.
  buildCrateTower() {
    this.crates = [];
    const baseY = CONFIG.groundY;
    for (let row = 0; row < 4; row++) {
      const y = baseY - 18 - row * 36;
      const count = row === 0 ? 3 : row === 1 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const x = 950 + i * 38 - (count - 1) * 19;
        this.crates.push({ x, y, w: 36, h: 36, toppled: false, tilt: 0, startX: x });
      }
    }
  }

  // Challenge 3: a cargo crate to lift onto the high platform.
  buildCargo() {
    const p = this.engine.addPoint(makePoint(880, 604, { mass: 3, radius: 16, kind: 'cargo' }));
    this.cargo = p;
  }

  resetChallenge(n) {
    this.crates = []; this.dummies = [];
    if (n === 1) this.buildCart();
    if (n === 2) this.buildCrateTower();
    if (n === 3) this.buildCargo();
  }

  update(dt) {
    this.windmillAngle += dt * 0.02 + Math.abs(this.engine.wind) * 0.01;
    // Crates topple when a heavy ball or beam shoves them: a fast point
    // passing through a crate shoves it sideways, and a crate that slid
    // far from its start spot counts as toppled.
    for (const c of this.crates) {
      for (const p of this.engine.points) {
        const speed = Math.hypot(p.x - p.px, p.y - p.py);
        if (speed > 3 && Math.abs(p.x - c.x) < 42 && Math.abs(p.y - c.y) < 42) {
          c.x += (p.x - p.px) * 1.6;
          c.tilt += 0.06;
        }
      }
      if (c.x < 40) c.x = 40;
      if (c.x > CONFIG.width - 40) c.x = CONFIG.width - 40;
      if (!c.toppled && Math.abs(c.x - c.startX) > 26) c.toppled = true;
    }
  }

  draw(ctx) {
    const W = CONFIG.width, H = CONFIG.height;
    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, CONFIG.colors.skyTop);
    sky.addColorStop(1, CONFIG.colors.skyBottom);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // Sun + clouds
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(1080, 90, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [cx, cy, s] of [[220, 100, 1], [520, 70, 0.7], [820, 130, 0.85]]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 60 * s, 20 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40 * s, cy + 6, 40 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Windmill on the left hill
    ctx.save();
    ctx.translate(150, 470);
    ctx.fillStyle = '#e8dcc0'; ctx.fillRect(-14, -140, 28, 140);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.moveTo(-20, -140); ctx.lineTo(20, -140); ctx.lineTo(12, -165); ctx.lineTo(-12, -165); ctx.closePath(); ctx.fill();
    ctx.translate(0, -150);
    ctx.rotate(this.windmillAngle);
    ctx.fillStyle = '#f5efe0';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(8, -78); ctx.lineTo(-8, -78); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // Distant hills
    ctx.fillStyle = '#a8d08a';
    ctx.beginPath(); ctx.moveTo(0, CONFIG.groundY); ctx.quadraticCurveTo(300, CONFIG.groundY - 60, 640, CONFIG.groundY); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    // Ground (with the ravine gap) + grass
    ctx.fillStyle = CONFIG.colors.ground;
    ctx.fillRect(0, CONFIG.groundY, 560, H - CONFIG.groundY);
    ctx.fillRect(760, CONFIG.groundY, W - 760, H - CONFIG.groundY);
    ctx.fillStyle = CONFIG.colors.grass;
    ctx.fillRect(0, CONFIG.groundY, 560, 12);
    ctx.fillRect(760, CONFIG.groundY, W - 760, 12);
    // Ravine walls + warning stripes
    ctx.fillStyle = '#6d5233';
    ctx.fillRect(540, CONFIG.groundY, 20, 80);
    ctx.fillRect(760, CONFIG.groundY, 20, 80);
    ctx.fillStyle = '#f2c14e';
    for (let i = 0; i < 4; i++) ctx.fillRect(548 + i * 4, CONFIG.groundY - 22, 10, 6);
    // Platforms
    for (const pl of this.engine.platforms) {
      ctx.fillStyle = '#9c7b52'; ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.fillStyle = '#5da24a'; ctx.fillRect(pl.x, pl.y, pl.w, 5);
    }
    // Flag on the high platform
    ctx.strokeStyle = '#5c3d1e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(this.flagX, 300); ctx.lineTo(this.flagX, 218); ctx.stroke();
    ctx.fillStyle = '#27ae60';
    ctx.beginPath(); ctx.moveTo(this.flagX, 218); ctx.lineTo(this.flagX + 44, 230); ctx.lineTo(this.flagX, 244); ctx.closePath(); ctx.fill();
    // Crates
    for (const c of this.crates) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.toppled ? Math.min(c.tilt, 1.2) : 0);
      ctx.fillStyle = '#c98f4a';
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.strokeStyle = '#7d5527'; ctx.lineWidth = 2;
      ctx.strokeRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.beginPath(); ctx.moveTo(-c.w / 2, -c.h / 2); ctx.lineTo(c.w / 2, c.h / 2); ctx.stroke();
      ctx.restore();
    }
    // Cargo crate
    if (this.cargo) {
      ctx.fillStyle = '#8e6fc0';
      ctx.fillRect(this.cargo.x - 16, this.cargo.y - 16, 32, 32);
      ctx.strokeStyle = '#5b3f8a'; ctx.lineWidth = 2;
      ctx.strokeRect(this.cargo.x - 16, this.cargo.y - 16, 32, 32);
    }
  }
}
