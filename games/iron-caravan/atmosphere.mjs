import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

function falloff() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d"),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [p, alpha] of [
    [0, 1],
    [0.17, 0.7],
    [0.4, 0.26],
    [0.7, 0.075],
    [1, 0],
  ])
    g.addColorStop(p, "rgba(255,255,255," + alpha + ")");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
export function atmosphere(scene, inside, mira) {
  const map = falloff(),
    warm = [];
  function halo(x, y, z, size, strength) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map,
        color: 0xffab53,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        opacity: strength,
      }),
    );
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    scene.add(sprite);
    warm.push({ sprite, strength });
  }
  for (let x = -36; x <= 0; x += 8) halo(x, 3.72, 2.09, 1.42, 0.36);
  halo(-7.1, 3.44, 1.18, 1.6, 0.61);
  halo(4.59, 2.75, 0.05, 2.7, 0.71);
  for (const s of [-1, 1]) halo(4.13, 1.64, 1.18 * s, 1.34, 0.64);
  const shade = new T.Mesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map,
      color: 0x1d0d09,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }),
  );
  scene.add(shade);
  const glow = new T.PointLight(0xffac59, 0, 4.5);
  scene.add(glow);
  // Thin muntins and warm recessed window panels break up the carriage walls.
  const frames = [],
    glass = [];
  for (let i = 0; i < 5; i++) {
    const x = -8 - 8 * i;
    for (let j = -3; j <= 3; j++) {
      if ((i === 0 && Math.abs(j) < 2) || (i === 1 && j === 0)) continue;
      const panel = new T.BoxGeometry(0.81, 1.19, 0.025).translate(
        x + j,
        3.34,
        1.52,
      );
      glass.push(panel);
      for (const offset of [-0.39, 0, 0.39])
        frames.push(
          new T.BoxGeometry(0.034, 1.24, 0.06).translate(
            x + j + offset,
            3.34,
            1.56,
          ),
        );
      for (const y of [2.74, 3.56, 3.93])
        frames.push(
          new T.BoxGeometry(0.87, 0.036, 0.065).translate(x + j, y, 1.56),
        );
    }
  }
  const frame = new T.Mesh(
    mergeGeometries(frames),
    new T.MeshStandardMaterial({ color: 0x73502e }),
  );
  frame.castShadow = frame.receiveShadow = true;
  scene.add(frame);
  const panes = new T.Mesh(
    mergeGeometries(glass),
    new T.MeshStandardMaterial({
      color: 0x86969f,
      roughness: 0.19,
      metalness: 0.28,
      opacity: 0.29,
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(panes);
  // Pennants are fixed at the top and have progressively more travel near the hem.
  const flags = [];
  for (const x of [-36, -28, -12, -4]) {
    const geo = new T.PlaneGeometry(0.53, 1.16, 6, 14);
    const flag = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ color: 0x932d23, side: T.DoubleSide }),
    );
    flag.position.set(x, 4.04, 1.87);
    flag.castShadow = true;
    scene.add(flag);
    flags.push(geo);
  }
  const motes = new Float32Array(240 * 3);
  for (let i = 0; i < motes.length; i += 3) {
    motes[i] = Math.sin(i * 39.91) * 25 - 10;
    motes[i + 1] = 2.7 + Math.sin(i * 1.2) * 2.25;
    motes[i + 2] = 6.6 + Math.cos(i * 2.31) * 5.9;
  }
  const dust = new T.BufferGeometry();
  dust.setAttribute("position", new T.BufferAttribute(motes, 3));
  const specks = new T.Points(
    dust,
    new T.PointsMaterial({
      map,
      size: 0.062,
      color: 0xffdb96,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      opacity: 0.53,
    }),
  );
  scene.add(specks);
  let time = 0;
  return (dt, indoor, step, fly) => {
    time += dt;
    const p = mira.position;
    if (shade.parent !== mira.parent) mira.parent.add(shade);
    shade.position.set(p.x, indoor ? 0.101 : step ? 1.305 : 4.004, p.z);
    shade.scale.set(0.88, 1, 0.54);
    shade.rotation.y = mira.rotation.y;
    shade.visible = !fly && mira.visible;
    if (indoor) return;
    specks.position.set(
      Math.sin(time * 0.29) * 0.94,
      0.26 * Math.sin(time * 0.81),
      0.2 * Math.cos(time),
    );
    let nearest = warm[0];
    warm.forEach(({ sprite, strength }, i) => {
      sprite.material.opacity =
        strength *
        (1 +
          0.045 * Math.sin(time * 5 + i) +
          0.026 * Math.cos(time * 9 + i * 4));
      if (
        i < 5 &&
        Math.abs(sprite.position.x - p.x) <
          Math.abs(nearest.sprite.position.x - p.x)
      )
        nearest = warm[i];
    });
    glow.position.copy(nearest.sprite.position);
    glow.intensity = 3.4 * Math.max(0, 1 - Math.abs(p.x - glow.position.x) / 4);
    flags.forEach((g, i) => {
      const pos = g.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        const u = (j % 7) / 6,
          v = Math.floor(j / 7) / 14,
          a = time * 3.7 - v * 4 + i * 1.9;
        pos.setXYZ(
          j,
          (u - 0.5) * 0.53 - v * v * (0.14 + 0.086 * Math.sin(a)),
          -v * (1.16 - 0.12 * Math.abs(u - 0.5) * 2) +
            v * v * 0.04 * Math.sin(a),
          v * (0.085 + 0.057 * Math.sin(a + u * 7) + 0.027 * Math.sin(u * 19)),
        );
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
    });
  };
}
