// Tumbleworks — game loop, input, rounds and scoring. Ties the engine,
// parts, world, bot, audio and UI together into a playable game.
import { CONFIG, PART_DEFS, partDef } from './config.js';
import { Engine } from './physics.js';
import { Parts } from './parts.js';
import { World, CHALLENGES } from './world.js';
import { Bot } from './bot.js';
import { AudioFX } from './audio.js';
import { UI } from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  canvas.width = CONFIG.width;
  canvas.height = CONFIG.height;
}

const engine = new Engine();
const parts = new Parts(engine);
const world = new World(engine, parts);
const bot = new Bot(parts, engine);
const audio = new AudioFX();
const ui = new UI();

const state = {
  mode: 'free', // 'free' | 'challenge'
  round: 0,
  score: 0,
  partsPlaced: 0,
  roundEndsInS: null,
  phase: 'play', // 'play' | 'results'
  botActive: true,
  lastInputAt: performance.now(),
};

const particles = []; // {x, y, vx, vy, life, size, color}
const params = new URLSearchParams(location.search);
const shot = params.get('shot') || '';

function spawnDust(x, y, n = 10, color = '#c9b18a') {
  for (let i = 0; i < n; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 3,
      life: 40 + Math.random() * 30, size: 2 + Math.random() * 4, color,
    });
  }
}

engine.onBreak = (c) => {
  const mx = (c.a.x + c.b.x) / 2, my = (c.a.y + c.b.y) / 2;
  spawnDust(mx, my, 16);
  audio.snap();
  ui.showToast('Beam snapped!');
};

engine.onImpact = (p, speed) => {
  if (speed > 8) { spawnDust(p.x, p.y, 6); audio.thud(speed / 12); }
};

// ---- rounds & scoring -------------------------------------------------
function startChallenge(n) {
  const ch = CHALLENGES[n - 1];
  if (!ch) return;
  parts.clear();
  world.resetChallenge(n);
  state.mode = 'challenge';
  state.round = n;
  state.roundEndsInS = ch.seconds;
  state.phase = 'play';
  state.score = 0;
  ui.results = null;
  ui.showToast(`${ch.name} — ${ch.goal}`);
  audio.click();
}

function endRound() {
  state.phase = 'results';
  let lines = [];
  let gained = 0;
  if (state.round === 1) {
    const crossed = world.cart && world.cart.wheels.some((w) => w.x > 800);
    gained = crossed ? 500 : 120;
    lines = [
      crossed ? '🏆 The cart crossed the ravine!' : 'The cart never made it across.',
      `Parts placed: ${state.partsPlaced}`,
      `Bridge bonus: ${crossed ? '+500' : '+120'}`,
    ];
  } else if (state.round === 2) {
    const toppled = world.crates.filter((c) => c.toppled).length;
    gained = toppled * 120 + Math.max(0, 200 - state.partsPlaced * 20);
    lines = [
      `Crates toppled: ${toppled} of ${world.crates.length}`,
      `Parts placed: ${state.partsPlaced}`,
      `Topple bonus: +${gained}`,
    ];
  } else if (state.round === 3) {
    const lifted = world.cargo && world.cargo.y < 320;
    gained = lifted ? 600 : 100;
    lines = [
      lifted ? '🎈 Cargo reached the high platform!' : 'The cargo never reached the platform.',
      `Parts placed: ${state.partsPlaced}`,
      `Lift bonus: +${gained}`,
    ];
  }
  state.score += gained;
  ui.results = { title: `${CHALLENGES[state.round - 1].name} — Round Over`, lines: [...lines, `Total score: ${state.score}`] };
  state.roundEndsInS = null;
  audio.fanfare();
}

function nextRound() {
  if (state.round >= 3) {
    state.mode = 'free'; state.round = 0; state.phase = 'play';
    ui.results = null;
    ui.showToast('Free Play — build anything!');
  } else {
    startChallenge(state.round + 1);
  }
}

// ---- input ------------------------------------------------------------
let drag = null; // {x0, y0, x, y, part}
let ghostAngle = 0;

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (CONFIG.width / r.width),
    y: (e.clientY - r.top) * (CONFIG.height / r.height),
  };
}

function pokeInput() {
  state.lastInputAt = performance.now();
  state.botActive = false;
  bot.active = false;
}

canvas.addEventListener('pointerdown', (e) => {
  pokeInput();
  audio.ensure();
  const p = canvasPos(e);
  const picked = ui.partAt(p.x, p.y);
  if (picked) { ui.selected = picked; audio.click(); return; }
  const ch = ui.challengeAt(p.x, p.y);
  if (ch) { startChallenge(ch); return; }
  if (e.button === 2) { parts.removeAt(p.x, p.y); return; }
  if (ui.selected === 'delete') { parts.removeAt(p.x, p.y); return; }
  drag = { x0: p.x, y0: p.y, x: p.x, y: p.y, part: ui.selected };
});
canvas.addEventListener('pointermove', (e) => {
  if (drag) { const p = canvasPos(e); drag.x = p.x; drag.y = p.y; }
  pokeInput();
});
canvas.addEventListener('pointerup', (e) => {
  if (!drag) return;
  const p = canvasPos(e);
  const d = drag; drag = null;
  const dist = Math.hypot(p.x - d.x0, p.y - d.y0);
  if (['beam', 'plank', 'rope', 'spring'].includes(d.part)) {
    if (dist < 12) return;
    parts.place(d.part, d.x0, d.y0, p.x, p.y);
  } else {
    parts.place(d.part, p.x, p.y);
  }
  state.partsPlaced++;
  state.score += 2;
  audio.pop();
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('keydown', (e) => {
  pokeInput();
  const k = e.key.toLowerCase();
  if (k >= '1' && k <= '8') { ui.selected = PART_DEFS[Number(k) - 1].id; audio.click(); }
  else if (k === 'r') { ghostAngle += Math.PI / 6; }
  else if (k === 'x') { /* delete mode: next click deletes */ ui.selected = 'delete'; }
  else if (k === 'n' && state.phase === 'results') nextRound();
  else if (k === 'f') startChallenge(1);
  else if (k === ' ') { e.preventDefault(); bot.active = !bot.active; }
});

// ---- ?shot= staging for deterministic screenshots ----------------------
function stageShot() {
  if (shot === 'build') {
    ui.selected = 'beam';
    parts.place('beam', 300, 620, 420, 540);
    parts.place('beam', 420, 540, 540, 620);
    parts.place('wheel', 900, 598);
    drag = { x0: 620, y0: 540, x: 760, y: 460, part: 'beam' }; // ghost preview
  } else if (shot === 'collapse') {
    bot.buildDemo();
    bot.knockTower();
    // Advance the sim so the ball is mid-flight and the tower strains.
    for (let i = 0; i < 55; i++) engine.step();
  } else if (shot === 'results') {
    state.mode = 'challenge';
    state.round = 2;
    state.score = 840;
    state.partsPlaced = 6;
    world.buildCrateTower();
    world.crates.forEach((c, i) => { if (i < 4) { c.toppled = true; c.tilt = 1.1; c.x += 40; } });
    ui.results = {
      title: "Knock 'Em Down — Round Over",
      lines: ['Crates toppled: 4 of 7', 'Parts placed: 6', 'Topple bonus: +480', 'Total score: 840'],
    };
    state.phase = 'results';
  } else {
    // Default / cover: the demo bot builds and drives.
    bot.buildDemo();
  }
}

// ---- main loop ---------------------------------------------------------
let last = performance.now();
let acc = 0;

function frame(now) {
  const dtMs = Math.min(100, now - last);
  last = now;
  acc += dtMs;
  // Fixed-timestep physics, 60 Hz.
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60;
    engine.step();
    world.update(1);
    if (state.botActive) bot.update(1);
    // Idle handover: 5 s without input and the bot drives.
    if (now - state.lastInputAt > CONFIG.idleBotSeconds * 1000 && !state.botActive && state.phase === 'play') {
      state.botActive = true;
      bot.active = true;
      bot.buildDemo();
    }
    // Round timer.
    if (state.phase === 'play' && state.roundEndsInS != null) {
      state.roundEndsInS -= 1 / 60;
      if (state.roundEndsInS <= 0) endRound();
    }
    // Particles.
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.12; pt.life--;
      if (pt.life <= 0) particles.splice(i, 1);
    }
  }
  draw();
  requestAnimationFrame(frame);
}

function draw() {
  world.draw(ctx);
  parts.draw(ctx);
  // Drag ghost preview.
  if (drag && ['beam', 'plank', 'rope', 'spring'].includes(drag.part)) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(drag.x0, drag.y0); ctx.lineTo(drag.x, drag.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fff';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${partDef(drag.part).name} — ${Math.round(Math.hypot(drag.x - drag.x0, drag.y - drag.y0))} px`, drag.x + 10, drag.y - 10);
  }
  // Particles (dust / debris).
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life / 70);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  // Wind streaks.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  const wx = ((performance.now() / 30) % 1400) - 60;
  for (let i = 0; i < 3; i++) {
    const y = 120 + i * 60;
    ctx.beginPath(); ctx.moveTo(wx - i * 200, y); ctx.lineTo(wx - i * 200 + 46, y); ctx.stroke();
  }
  const modeLabel = state.mode === 'challenge'
    ? `Challenge ${state.round}: ${CHALLENGES[state.round - 1].name}`
    : state.botActive ? 'Free Play — bot demo (move to take over)' : 'Free Play';
  ui.draw(ctx, {
    modeLabel,
    score: state.score,
    round: state.round,
    roundEndsInS: state.roundEndsInS,
    wind: engine.wind,
  });
  // Expose match state for the harness.
  window.GAME_STATE = {
    mode: state.mode,
    round: state.round,
    score: state.score,
    partsPlaced: state.partsPlaced,
    roundEndsInS: state.roundEndsInS == null ? null : Math.max(0, state.roundEndsInS),
    phase: state.phase,
  };
  // Debug handle for local play-testing only.
  window.__DEBUG = { engine, parts };
}

// ---- boot --------------------------------------------------------------
fitCanvas();
world.setupPlatforms();
stageShot();
requestAnimationFrame(frame);
