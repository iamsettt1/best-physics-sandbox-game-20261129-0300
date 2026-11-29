// Tumbleworks — tiny WebAudio synth. No audio files: thuds, snaps and
// pops are made from oscillators and noise, so the game loads nothing.
export class AudioFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  blip(freq, dur, type = 'sine', gain = 0.12) {
    if (!this.enabled) return;
    const ac = this.ensure();
    if (!ac) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur);
  }

  thud(strength = 1) { this.blip(70 + strength * 20, 0.18, 'triangle', 0.15); }
  snap() { this.blip(320, 0.09, 'square', 0.1); this.blip(180, 0.14, 'sawtooth', 0.06); }
  pop() { this.blip(520, 0.08, 'sine', 0.12); }
  click() { this.blip(880, 0.05, 'sine', 0.06); }
  fanfare() {
    [523, 659, 784].forEach((f, i) => setTimeout(() => this.blip(f, 0.25, 'triangle', 0.12), i * 110));
  }
}
