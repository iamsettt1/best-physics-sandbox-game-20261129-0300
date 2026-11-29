// Tumbleworks — the demo bot. On load it builds a small tower and a
// wheeled vehicle and drives it; after 5 s of player idleness it takes
// over again. Any key or mouse input hands control back to the player.
import { CONFIG } from './config.js';

export class Bot {
  constructor(parts, engine) {
    this.parts = parts;
    this.engine = engine;
    this.active = true;
    this.builtDemo = false;
    this.driveDir = 1;
    this.vehicleWheels = [];
  }

  // Build the opening demo: a beam tower on the left, a wheeled cart
  // with a thruster in the middle of the yard.
  buildDemo() {
    if (this.builtDemo) return;
    this.builtDemo = true;
    const P = this.parts;
    // Tower: three stacked beam triangles near x=300, feet on the grass.
    P.place('beam', 260, 620, 300, 540);
    P.place('beam', 340, 620, 300, 540);
    P.place('beam', 260, 620, 340, 620);
    P.place('beam', 280, 580, 320, 580);
    P.place('beam', 280, 580, 300, 540);
    P.place('beam', 320, 580, 300, 540);
    // Wheeled vehicle: two wheels + a beam chassis, on flat ground clear
    // of the ravine (560–760) so the chassis is never torn by a falling wheel.
    const w1 = P.place('wheel', 820, 598);
    const w2 = P.place('wheel', 902, 598);
    P.place('beam', 820, 576, 902, 576);
    if (w1) this.vehicleWheels.push(...w1.points);
    if (w2) this.vehicleWheels.push(...w2.points);
  }

  // Drive the demo vehicle back and forth across the yard.
  update(dt) {
    if (!this.active) return;
    for (const w of this.vehicleWheels) {
      if (!w) continue;
      if (w.x > 1080) this.driveDir = -1;
      if (w.x < 820) this.driveDir = 1;
      w.x += this.driveDir * 1.1 * dt;
      w.px = w.x - this.driveDir * 1.1 * dt;
    }
  }

  // Shove the tower over for the collapse screenshot scene: the wrecking
  // ball flies in, the apex gets a hard shove and one diagonal snaps, so
  // the engine itself simulates the tower coming down.
  knockTower() {
    const ball = this.parts.place('ball', 200, 460);
    if (ball) {
      const p = ball.points[0];
      p.px = p.x - 9; // launch it toward the tower
      p.py = p.y - 2;
    }
    const apex = this.engine.points.reduce((best, p) =>
      (!best || Math.hypot(p.x - 300, p.y - 540) < Math.hypot(best.x - 300, best.y - 540)) ? p : best, null);
    if (apex) apex.px = apex.x - 13; // hard shove to the right
    const diagonal = this.engine.constraints.find((c) =>
      c.kind === 'beam' && !c.broken
      && Math.min(c.a.x, c.b.x) < 300 && Math.max(c.a.x, c.b.x) > 280
      && c.a.y < 620 && c.b.y < 620);
    if (diagonal) {
      diagonal.broken = true;
      if (this.engine.onBreak) this.engine.onBreak(diagonal);
    }
  }
}
