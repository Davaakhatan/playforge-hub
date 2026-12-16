// Use the playable world for the establishing shots so the final frame
// leads straight into Mira's normal camera, including in portrait mode.
export function prologue(camera, overlay, hud, marker, sound, bell) {
  let elapsed = 0,
    active = false,
    shot = -1;
  const caption = overlay.querySelector("p");
  const lines = [
    "BRAM  /  “Last call, Mira. Leave the toolbox.”",
    "MIRA  /  “That’s my mother’s bell. I buried it with her nine years ago.”",
    "BRAM  /  “Then who just rang it?”",
  ];
  function stop() {
    bell.rotation.z = 0;
    active = false;
    hud.hidden = false;
    overlay.hidden = true;
    marker.visible = true;
  }
  overlay.querySelector("button").onclick = stop;
  function play() {
    active = true;
    hud.hidden = true;
    overlay.hidden = false;
    marker.visible = false;
  }
  function frame(dt) {
    if (!active) return;
    elapsed += dt;
    if (elapsed >= 12) {
      stop();
      return;
    }
    const index = Math.floor(elapsed / 4),
      t = elapsed / 4 - index;
    if (index !== shot) {
      shot = index;
      caption.textContent = lines[index];
      if (index === 1) sound.cue("bell");
      if (index === 0) sound.cue("valve");
    }
    bell.rotation.z =
      index === 1 ? 0.65 * Math.sin(13 * t) * Math.exp(-3 * t) : 0;
    const wide = Math.max(1, 1 / camera.aspect);
    if (index === 0) {
      camera.position.set(10 - t * 3, 3.4 + t * 1.45, 4 + wide);
      camera.lookAt(2 - t * 1.6, 2.8, 0);
    } else if (index === 1) {
      camera.position.set(-13 + 5 * t, 3.12 + t, 5.5 + wide);
      camera.lookAt(-8, 3.3, 1.42);
    } else {
      const ease = t * t * (3 - 2 * t);
      const end = camera.position.clone();
      camera.position.set(12.8, 6.48, 15.4).lerp(end, ease);
      camera.lookAt(9 + 0.417 * ease, 5.48, 13 - 0.537 * ease);
    }
  }
  return {
    frame,
    play,
    stop,
    get active() {
      return active;
    },
  };
}
