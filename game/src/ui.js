// Tumbleworks — toolbar, HUD, challenge buttons and the results card.
// Drawn on the canvas so the whole game is one canvas, no DOM UI.
import { CONFIG, PART_DEFS } from './config.js';

export class UI {
  constructor() {
    this.selected = 'beam';
    this.toolbarY = CONFIG.height - CONFIG.toolbarHeight;
    this.buttonW = 132;
    this.gap = 8;
    this.startX = 16;
    this.results = null; // {title, lines[]} shown after a round ends
    this.toast = '';
    this.toastUntil = 0;
  }

  buttonRect(i) {
    return {
      x: this.startX + i * (this.buttonW + this.gap),
      y: this.toolbarY + 10,
      w: this.buttonW,
      h: 56,
    };
  }

  partAt(x, y) {
    for (let i = 0; i < PART_DEFS.length; i++) {
      const r = this.buttonRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return PART_DEFS[i].id;
    }
    return null;
  }

  // Challenge buttons sit at the top-right.
  challengeAt(x, y) {
    for (let i = 0; i < 3; i++) {
      const r = { x: CONFIG.width - 320 + i * 104, y: 12, w: 98, h: 30 };
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i + 1;
    }
    return 0;
  }

  showToast(text, ms = 2500) {
    this.toast = text;
    this.toastUntil = performance.now() + ms;
  }

  draw(ctx, state) {
    const W = CONFIG.width;
    // Top bar: title, mode, score, timer, wind.
    ctx.fillStyle = 'rgba(20,30,44,0.82)';
    ctx.fillRect(0, 0, W, 52);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('⚙ TUMBLEWORKS', 16, 34);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#cfe6ff';
    ctx.fillText(state.modeLabel, 250, 32);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`Score ${state.score}`, 560, 33);
    if (state.roundEndsInS != null) {
      ctx.fillStyle = state.roundEndsInS <= 10 ? '#ff6b5e' : '#fff';
      ctx.fillText(`⏱ ${Math.ceil(state.roundEndsInS)}s`, 700, 33);
    }
    ctx.fillStyle = '#cfe6ff';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`Wind ${state.wind >= 0 ? '→' : '←'} ${Math.abs(state.wind).toFixed(2)}`, 800, 32);
    // Challenge buttons
    const labels = ['1 Bridge', '2 Knock', '3 Sky Hook'];
    for (let i = 0; i < 3; i++) {
      const r = { x: W - 320 + i * 104, y: 12, w: 98, h: 30 };
      ctx.fillStyle = state.round === i + 1 ? '#f2c14e' : '#3d5a80';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = state.round === i + 1 ? '#222' : '#fff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], r.x + r.w / 2, r.y + 20);
    }
    ctx.textAlign = 'left';
    // Toolbar background
    ctx.fillStyle = 'rgba(30,38,52,0.94)';
    ctx.fillRect(0, this.toolbarY, W, CONFIG.toolbarHeight);
    ctx.fillStyle = '#8fa8c4';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Click a part, then click-drag on the yard to build  •  R rotate  •  Right-click / X deletes  •  Keys 1–8 pick parts', 16, this.toolbarY + 78);
    for (let i = 0; i < PART_DEFS.length; i++) {
      const d = PART_DEFS[i];
      const r = this.buttonRect(i);
      const sel = this.selected === d.id;
      ctx.fillStyle = sel ? '#f2c14e' : '#4a5a70';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = sel ? '#fff' : '#2b3648';
      ctx.lineWidth = 2;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = sel ? '#222' : '#fff';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${d.key} ${d.name}`, r.x + r.w / 2, r.y + 22);
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(`cost ${d.cost}`, r.x + r.w / 2, r.y + 42);
    }
    ctx.textAlign = 'left';
    // Ghost hint line under the toolbar
    ctx.fillStyle = '#cfe6ff';
    ctx.font = '13px system-ui, sans-serif';
    // Toast
    if (this.toast && performance.now() < this.toastUntil) {
      ctx.fillStyle = 'rgba(20,30,44,0.9)';
      const tw = ctx.measureText(this.toast).width + 28;
      ctx.fillRect((W - tw) / 2, 64, tw, 30);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.fillText(this.toast, W / 2, 84);
      ctx.textAlign = 'left';
    }
    // Results card
    if (this.results) this.drawResults(ctx);
  }

  drawResults(ctx) {
    const W = CONFIG.width, H = CONFIG.height;
    ctx.fillStyle = 'rgba(10,16,26,0.55)';
    ctx.fillRect(0, 0, W, H);
    const cw = 520, ch = 300, cx = (W - cw) / 2, cy = (H - ch) / 2;
    ctx.fillStyle = '#fdf6e3';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = '#b07a3f'; ctx.lineWidth = 5;
    ctx.strokeRect(cx, cy, cw, ch);
    ctx.fillStyle = '#222';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.results.title, W / 2, cy + 52);
    ctx.font = '17px system-ui, sans-serif';
    this.results.lines.forEach((line, i) => {
      ctx.fillText(line, W / 2, cy + 102 + i * 32);
    });
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#7d5527';
    ctx.fillText('Press N for the next round, or keep building in Free Play', W / 2, cy + ch - 24);
    ctx.textAlign = 'left';
  }
}
