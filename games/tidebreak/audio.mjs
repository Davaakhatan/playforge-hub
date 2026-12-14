export class Audio {
  constructor() {
    this.muted = false;
    this.time = 0;
    this.musicTick = 0;
  }
  unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.3;
      this.master.connect(this.ctx.destination);
    }
    this.ctx.resume().catch(() => {});
  }
  tone(f, len = 0.2, type = "sine", volume = 0.1) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.value = f;
    o.connect(g);
    g.connect(this.master);
    g.gain.setValueAtTime(0.001, c.currentTime);
    g.gain.linearRampToValueAtTime(volume, c.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + len);
    o.start();
    o.stop(c.currentTime + len + 0.01);
  }
  play(kind) {
    if (kind === "attack") {
      this.tone(130, 0.15, "triangle", 0.13);
      this.tone(340, 0.09, "sawtooth", 0.03);
    }
    if (kind === "hit") {
      this.tone(75, 0.18, "square", 0.06);
      this.tone(620, 0.1, "triangle", 0.08);
    }
    if (kind === "dash") {
      this.tone(440, 0.25, "triangle", 0.1);
    }
    if (kind === "jump") this.tone(220, 0.18, "sine", 0.08);
    if (kind === "hurt") this.tone(63, 0.35, "sawtooth", 0.08);
    if (["objective", "loot", "kill", "memory"].includes(kind)) {
      this.tone(523, 0.6, "sine", 0.1);
      setTimeout(() => this.tone(784, 0.7, "sine", 0.1), 120);
    }
    if (kind === "pulse") {
      this.tone(110, 0.7, "sine", 0.2);
      this.tone(880, 0.4, "triangle", 0.08);
    }
  }
  update(dt, combat = false) {
    if (!this.ctx || this.muted) return;
    this.time += dt;
    if (this.time < this.musicTick) return;
    this.musicTick = this.time + (combat ? 0.65 : 1.35);
    const chords = [146.83, 174.61, 220, 261.63, 293.66, 349.23, 440];
    this.tone(
      chords[Math.floor(this.time * 0.7) % chords.length] * (combat ? 1 : 1),
      1.8,
      "sine",
      0.04,
    );
    if (Math.floor(this.time) % 4 === 0) this.tone(73.42, 3, "triangle", 0.03);
  }
}
