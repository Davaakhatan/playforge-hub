// All cues are synthesized locally. No samples, network requests or autoplay.
export function soundscape(button) {
  let ctx,
    master,
    noise,
    air,
    engine,
    muted = false,
    distance = 0;
  try {
    muted = localStorage.getItem("iron-muted") === "1";
  } catch {}
  function label() {
    button.textContent = muted ? "Sound off" : "Sound on";
    button.setAttribute("aria-pressed", String(!muted));
  }
  label();
  function channel(level) {
    const g = ctx.createGain();
    g.gain.value = level;
    g.connect(master);
    return g;
  }
  function wind(hz, level) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      out = channel(level);
    src.buffer = noise;
    src.loop = true;
    filter.type = "bandpass";
    filter.frequency.value = hz;
    filter.Q.value = 0.65;
    src.connect(filter).connect(out);
    src.start();
    return out.gain;
  }
  function start() {
    if (muted) return;
    try {
      if (!ctx) {
        ctx = new AudioContext();
        master = ctx.createGain();
        master.gain.value = 0.48;
        master.connect(ctx.destination);
        noise = ctx.createBuffer(1, 3 * ctx.sampleRate, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
        air = wind(560, 0.1);
        engine = wind(94, 0.2);
        document.addEventListener("visibilitychange", () => {
          if (document.hidden) ctx.suspend().catch(() => {});
          else if (!muted) ctx.resume().catch(() => {});
        });
      }
      ctx.resume().catch(() => {});
    } catch {
      button.hidden = true;
      muted = true;
    }
  }
  button.onclick = () => {
    muted = !muted;
    if (!muted) start();
    if (master)
      master.gain.setTargetAtTime(muted ? 0 : 0.48, ctx.currentTime, 0.02);
    try {
      localStorage.setItem("iron-muted", muted ? "1" : "0");
    } catch {}
    label();
  };
  function note(hz, end, length, level, delay = 0, hiss = false) {
    const t = ctx.currentTime + delay,
      g = channel(0);
    const src = hiss ? ctx.createBufferSource() : ctx.createOscillator();
    let freq;
    if (hiss) {
      src.buffer = noise;
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      src.connect(f).connect(g);
      freq = f.frequency;
    } else {
      src.connect(g);
      freq = src.frequency;
    }
    freq.setValueAtTime(hz, t);
    freq.exponentialRampToValueAtTime(end, t + length);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + Math.min(0.025, length / 8));
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.start(t);
    src.stop(t + length);
    src.onended = () => g.disconnect();
  }
  function cue(name) {
    if (!ctx || muted || document.hidden) return;
    switch (name) {
      case "bell":
        for (const [hz, amp] of [
          [392, 0.17],
          [787, 0.08],
          [1061, 0.042],
          [1590, 0.02],
        ])
          note(hz, hz, 3.6, amp);
        break;
      case "grapple":
        note(1250, 300, 0.2, 0.18);
        note(5100, 510, 1.92, 0.36, 0, true);
        for (let i = 0; i < 13; i++)
          note(1100 - i * 32, 530, 0.068, 0.04, 0.095 * i);
        break;
      case "short":
      case "long":
        note(720, 270, 0.08, 0.23, 0, true);
        note(174, 117, name === "long" ? 0.63 : 0.17, 0.3);
        break;
      case "land":
      case "step":
        note(132 + Math.random() * 18, 54, 0.16, name === "land" ? 0.38 : 0.14);
        note(1700, 330, 0.14, 0.1, 0, true);
        break;
      case "valve":
        note(4200, 360, 1.75, 0.38, 0, true);
        break;
      case "relay":
        note(790, 374, 0.1, 0.11);
        note(2200, 610, 0.12, 0.19, 0, true);
        break;
    }
  }
  function update(dt, x, speed, indoor, fly) {
    if (!ctx || muted || document.hidden) return;
    const t = ctx.currentTime;
    air.setTargetAtTime(
      indoor
        ? 0.014
        : 0.088 + 0.023 * Math.sin(t * 0.76) + 0.14 * Math.sin(fly * Math.PI),
      t,
      0.22,
    );
    engine.setTargetAtTime(
      indoor
        ? 0.29
        : 0.07 +
            0.31 *
              Math.exp(-Math.abs(x) / 10) *
              (0.83 + 0.17 * Math.sin(t * 5)),
      t,
      0.16,
    );
    distance += speed * dt * 5;
    if (distance >= 1.31) {
      distance %= 1.31;
      cue("step");
    }
  }
  return { start, cue, update };
}
