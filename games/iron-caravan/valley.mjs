import { skySample } from "./sky.mjs";
import { watercourse } from "./watercourse.mjs";
import * as T from "three";
import panorama from "./rust-valley.webp";
const tau = Math.PI * 2;
// Map one half-turn to the full painting. Reflect the far half and soften
// both joins. The dome follows the camera while the trestle and rocks stay put.
export function valley(scene, rand, box, rod) {
  const sky = new T.TextureLoader().load(panorama);
  sky.wrapS = T.MirroredRepeatWrapping;
  const dusk = { value: 0 };
  const flow = watercourse(scene, rand, sky, dusk);
  const dome = new T.Mesh(
    new T.SphereGeometry(185, 64, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { sky: { value: sky }, dusk },
      vertexShader:
        "varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 ray;uniform sampler2D sky;uniform float dusk;
 ${skySample}
 void main(){
 vec3 d=normalize(ray);

 float v=.5+.61*asin(d.y);
 vec3 c=valleySky(sky,d);
 c=mix(c,vec3(.26,.24,.35),smoothstep(.83,1.,v));
 c=mix(c,vec3(.37,.19,.16),1.-smoothstep(.03,.28,v));
 gl_FragColor=vec4(mix(c,c*vec3(.53,.57,.79)+vec3(.04,.04,.09),dusk),1.);
 }`,
    }),
  );
  dome.renderOrder = -5;
  scene.add(dome);
  // Eroded track bed. The downhill rim breaks the silhouette over the ravine.
  const bed = new T.PlaneGeometry(148, 61, 240, 110).rotateX(-Math.PI / 2);
  const pos = bed.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) - 10,
      z = pos.getZ(i) + 5;
    const h = Math.max(0, Math.abs(z - 3) - 6);
    pos.setXYZ(
      i,
      x,
      -0.06 +
        Math.min(1, h) *
          (0.34 * Math.sin(x * 0.52 + z * 0.95) + rand() * 0.35) -
        0.044 * h * h,
      z,
    );
  }
  bed.computeVertexNormals();
  const ground = new T.Mesh(
    bed,
    new T.MeshStandardMaterial({ color: 0xb67e61 }),
  );
  ground.receiveShadow = true;
  scene.add(ground);
  // Shared vertex-coloured faces for sandstone strata and botanical details.
  const xyz = [],
    rgb = [];
  function face(a, b, c, color, shade = 1) {
    xyz.push(...a, ...b, ...c);
    const col = new T.Color(color).multiplyScalar(shade);
    for (let i = 0; i < 3; i++) rgb.push(col.r, col.g, col.b);
  }
  function quad(a, b, c, d, color, s = 1) {
    face(a, b, c, color, s);
    face(a, c, d, color, s * 0.97);
  }
  function mesa(x, z, r, h, y) {
    const n = 44,
      offset = rand() * tau,
      profile = Array.from({ length: n }, () => 0.78 + rand() * 0.39);
    let prev;
    for (const [height, width, col] of [
      [0, 1.5, 0],
      [0.26, 1.22, 0xa35842],
      [0.45, 0.89, 0xda8053],
      [0.5, 0.92, 0x814131],
      [0.58, 0.82, 0xbd6744],
      [0.82, 0.79, 0x9e4938],
      [0.86, 0.82, 0xe69360],
      [0.96, 0.78, 0xb66042],
      [1, 0.69, 0xf3ae74],
    ]) {
      const ring = profile.map((f, i) => {
        const a = offset + (i * tau) / n,
          R = r * f * width * (1 + rand() * 0.045);
        return [
          x + R * Math.cos(a),
          y + h * (height + rand() * 0.024 + 0.025 * Math.cos(a)),
          z + R * 0.76 * Math.sin(a),
        ];
      });
      if (prev)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          quad(prev[i], ring[i], ring[j], prev[j], col, 0.73 + rand() * 0.38);
        }
      prev = ring;
    }
    for (let i = 0; i < n; i++)
      face(prev[i], [x, y + h, z], prev[(i + 1) % n], 0xc58262);
  }
  for (let i = 0; i < 55; i++) {
    let x = rand() * 130 - 75,
      z = i % 2 ? -35 - rand() * 18 : 27 + rand() * 19;
    mesa(x, z, 3 + rand() * 9, 4 + rand() * 6, -11);
  }
  for (let x of [-63, 34, 42]) mesa(x, 7, 6, 4 + rand() * 3, -5);
  // Twin steel arches, riveted towers, cross braces and maintenance rail.
  function beam(x, y, X, Y, z, w, c) {
    box(
      (x + X) / 2,
      (y + Y) / 2,
      z,
      Math.hypot(X - x, Y - y),
      w,
      w,
      c,
      null,
      Math.atan2(Y - y, X - x),
    );
  }
  for (let x = -91; x < 69; x += 16) {
    box(x + 8, 4, -25, 16, 0.32, 2.35, 0x493637);
    for (let z of [-26, -24]) {
      for (let h of [4.45, 4.93]) box(x + 8, h, z, 16, 0.055, 0.055, 0x513633);
      for (let k = 0; k < 16; k++) {
        const arch = (t) =>
          3.46 - 10 * (1 - Math.sqrt(Math.max(0, 1 - (t / 8 - 1) ** 2)));
        for (let dy of [0, -0.72])
          beam(
            x + k,
            arch(k) + dy,
            x + k + 1,
            arch(k + 1) + dy,
            z,
            0.19,
            0x432f2c,
          );
        beam(x + k, arch(k), x + k + 1, arch(k + 1) - 0.72, z, 0.083, 0x34262b);
        if (k % 2 === 0) {
          beam(x + k, arch(k), x + k, 4.95, z, 0.09, 0x4c3531);
          beam(x + k, 3.85, x + k + 2, arch(k + 2), z, 0.11, 0x553530);
        }
      }
      for (let s of [-1, 1])
        beam(x + s * 0.44, 4, x + s * 1.24, -15, z, 0.36, 0x482f2e);
      for (let j = 0; j < 7; j++) {
        let y = 3 - j * 2.5,
          w = 0.46 + j * 0.1;
        for (let s of [-1, 1])
          beam(x + s * w, y, x - s * (w + 0.1), y - 2.5, z, 0.13, 0x543531);
      }
    }
  }
  // Bent leaf blades, flowering spikes and little cream daisies.
  function plant(x, y, z, h) {
    const green = [0x495425, 0x81812f, 0x596a32, 0x9d9539][
      Math.floor(rand() * 4)
    ];
    for (let k = 0; k < 8; k++) {
      let a = k * 2.4 + x * 8,
        l = h * (0.36 + rand() * 0.47),
        dx = Math.sin(a) * l,
        dz = Math.cos(a) * l;
      if (y > 4) {
        // Near-camera leaves have a bent midrib, tapered tips and curled margins.
        const leaf = (t, s) => {
          const w = 0.126 * s * Math.sin(t * Math.PI) ** 0.8;
          return [
            x + dx * t + w * dz,
            y +
              l *
                (0.93 * t +
                  0.28 * Math.sin(t * Math.PI) -
                  0.37 * t * t -
                  0.26 * Math.abs(w)),
            z + dz * t - w * dx,
          ];
        };
        for (let j = 0; j < 6; j++)
          for (const side of [-1, 1]) {
            const start = j / 6,
              end = (j + 1) / 6;
            quad(
              leaf(start, 0),
              leaf(start, side),
              leaf(end, side),
              leaf(end, 0),
              green,
              0.51 + j * 0.13,
            );
          }
        continue;
      }
      const middle = [x + dx * 0.52, y + l * 0.72, z + dz * 0.52],
        tip = [x + dx, y + l * 0.64, z + dz];
      for (let s of [-0.15, 0.15]) {
        let edge = [
          middle[0] + dz * s,
          middle[1] - 0.05 * l,
          middle[2] - dx * s,
        ];
        face([x, y, z], edge, middle, green, 0.6);
        face(middle, edge, tip, green, 1.25);
      }
    }
    const X = x + 0.1 * h,
      Y = y + h;
    quad(
      [x - 0.009, y, z],
      [x + 0.009, y, z],
      [X + 0.006, Y, z],
      [X - 0.006, Y, z],
      green,
    );
    if (rand() < 0.47) {
      for (let j = 0; j < 13; j++) {
        let a = j * 2.4,
          u = X + h * 0.069 * Math.sin(a),
          v = Y - h * j * 0.022;
        face(
          [X, v, z],
          [u, v + 0.064 * h, z + 0.046 * h],
          [u + 0.036 * h, v, z - 0.036 * h],
          j % 2 ? 0xcf93d6 : 0x88509e,
        );
      }
      // Petals bend away from a pollen disk instead of meeting at a flat point.
    } else {
      const r = h * 0.086;
      for (let j = 0; j < 9; j++) {
        const a = (j * tau) / 9;
        const petal = (angle, lift, length) => [
          X + Math.cos(angle) * r * length,
          Y + Math.sin(angle) * r * length * 0.82 + lift * r,
          z + Math.sin(angle) * r * 0.47 + lift * r,
        ];
        const base = petal(a, 0, 0.16),
          tip = petal(a, 0.16, 1);
        quad(
          base,
          petal(a - 0.29, 0.08, 0.74),
          tip,
          petal(a + 0.29, 0.08, 0.74),
          j % 2 ? 0xffeace : 0xfff9eb,
        );
        face(
          [X, Y, z + 0.012],
          petal(a, 0.06, 0.23),
          petal(a + tau / 9, 0.06, 0.23),
          0xe69623,
        );
      }
    }
  }
  const foliageStart = xyz.length / 3;
  // Clusters leave patches of exposed soil around the stone spillway.
  for (let clump = 0; clump < 195; clump++) {
    let x = -39 + rand() * 51,
      z = rand() < 0.5 ? 5.86 : 9.52;
    for (let j = 0; j < 15; j++) {
      const X = x + (rand() - 0.5) * 0.66,
        Z = z + (rand() - 0.5) * 0.46;
      const h = 0.18 + rand() * 0.62,
        a = rand() * tau,
        r = 0.032;
      const dx = Math.cos(a),
        dz = Math.sin(a);
      const tip = [X + dx * h * 0.49, h, Z + dz * h * 0.49];
      const l = [
        X + dx * h * 0.13 + dz * r,
        h * 0.54,
        Z + dz * h * 0.13 - dx * r,
      ];
      const m = [
        X + dx * h * 0.13 - dz * r,
        h * 0.54,
        Z + dz * h * 0.13 + dx * r,
      ];
      const c = rand() < 0.6 ? 0x9d983c : 0x67743a;
      quad(
        [X + dz * r, -0.1, Z - dx * r],
        l,
        m,
        [X - dz * r, -0.1, Z + dx * r],
        c,
        0.45,
      );
      face(l, tip, m, c, 1.17);
    }
  }
  for (let i = 0; i < 320; i++)
    plant(rand() * 41 - 34, 0, 9.27 + rand() * 0.5, 0.18 + rand() * 0.56);
  for (let i = 0; i < 670; i++)
    plant(rand() * 49 - 38, -0.05, 5.68 + rand() * 0.59, 0.22 + rand() * 0.67);
  for (let x of [5.95, 10.8, 12.4]) {
    box(x, 4.19, 10.31, 1.53, 0.38, 0.55, 0x583725);
    for (let s of [-0.65, 0, 0.65])
      box(x + s, 4.19, 10.31, 0.06, 0.42, 0.58, 0x423638);
    for (let j = -6; j <= 6; j++)
      box(
        x + j * 0.115,
        4.19,
        10.596,
        0.105,
        0.37,
        0.023,
        j % 2 ? 0x73412c : 0x925638,
      );
    for (let y of [4.04, 4.33]) box(x, y, 10.62, 1.54, 0.026, 0.025, 0x4b3630);
    for (let i = 0; i < 14; i++) {
      const X = x + rand() * 1.3 - 0.65,
        Y = 4.39 + rand() * 0.19,
        Z = 10.55 + rand() * 0.04;
      const radius = 0.044 + rand() * 0.035;
      for (let j = 0; j < 8; j++) {
        const fruit = (a, b) => [
          X + radius * Math.cos(a) * Math.cos(b),
          Y + radius * Math.sin(b),
          Z + radius * Math.sin(a) * Math.cos(b),
        ];
        const a = (j * tau) / 8,
          b = ((j + 1) * tau) / 8;
        for (let k = -2; k < 2; k++) {
          const l = (k * tau) / 8,
            u = ((k + 1) * tau) / 8;
          quad(
            fruit(a, l),
            fruit(a, u),
            fruit(b, u),
            fruit(b, l),
            i % 3 ? 0xbd3717 : 0xe77a18,
            1 + k * 0.17,
          );
        }
      }
      rod(X, Y + radius, Z, 0.006, 0.067, 0x48592c);
    }
    for (let i = 0; i < 42; i++)
      plant(
        x + rand() * 1.45 - 0.72,
        4.38,
        10.13 + rand() * 0.37,
        0.25 + rand() * 0.56,
      );
  }
  const foliageEnd = xyz.length / 3;
  // Riveted loading gantry and lantern over the departure platform.
  for (let x of [4.55, 13.55]) {
    for (let dx of [-0.19, 0.19]) rod(x + dx, 3, 13.55, 0.082, 10, 0x362a29);
    for (let y = 1; y <= 8; y += 0.69)
      box(x, y, 13.55, 0.56, 0.083, 0.22, 0x594039);
  }
  for (let y of [7.32, 8.06]) box(9, y, 13.55, 9.6, 0.13, 0.28, 0x423332);
  for (let i = 0; i < 14; i++)
    beam(
      4.5 + i * 0.65,
      i % 2 ? 8 : 7.3,
      5.15 + i * 0.65,
      i % 2 ? 7.3 : 8,
      13.55,
      0.092,
      0x482f2e,
    );
  for (let x of [5.38, 12.53]) {
    rod(x, 6.94, 13.55, 0.02, 0.88, 0x30202a);
    rod(x, 6.44, 13.55, 0.178, 0.076, 0x261d21);
    rod(x, 6.23, 13.55, 0.115, 0.38, 0xffcc76);
    rod(x, 6.02, 13.55, 0.153, 0.062, 0x382429);
    for (let j = 0; j < 6; j++)
      rod(
        x + 0.127 * Math.cos((j * tau) / 6),
        6.25,
        13.55 + 0.127 * Math.sin((j * tau) / 6),
        0.011,
        0.4,
        0x563329,
      );
  }
  for (let i = 0; i < 32; i++) {
    let x = 4.5 + rand() * 3.3;
    for (let j = 0; j < rand() * 13; j++) {
      const y = 7.31 - j * 0.07;
      const s = j % 2 ? 1 : -1;
      quad(
        [x, y, 13.555],
        [x + 0.045 * s, y + 0.036, 13.559],
        [x + 0.118 * s, y - 0.067, 13.557],
        [x + 0.057 * s, y - 0.052, 13.552],
        j % 3 ? 0x636923 : 0x3b451a,
      );
      x += rand() * 0.054 - 0.027;
    }
  }
  // Steam drifts in world space. The soft radial texture fades at the edges.
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 96;
  const ctx = sprite.getContext("2d"),
    g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.48, "#ffffff68");
  g.addColorStop(1, "#ffffff00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  const map = new T.CanvasTexture(sprite);
  for (const x of [5.38, 12.53]) {
    const glow = new T.Sprite(
      new T.SpriteMaterial({
        map,
        depthWrite: false,
        transparent: true,
        color: 0xffad4a,
        blending: T.AdditiveBlending,
        opacity: 0.58,
      }),
    );
    glow.position.set(x + 0.15, 6.25, 13.67);
    glow.scale.setScalar(1.13);
    scene.add(glow);
  }
  const steam = Array.from({ length: 19 }, (_, i) => {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map,
        depthWrite: false,
        transparent: true,
        color: 0xffe9d8,
      }),
    );
    scene.add(s);
    return s;
  });
  let clock = 0;
  function animate(dt) {
    clock += dt;
    steam.forEach((s, i) => {
      const t = (clock * 0.32 + i / steam.length) % 1;
      s.position.set(
        2.45 - t * t * 3.7,
        4.58 + 2.34 * t + 0.1 * Math.sin(i * 35),
        Math.sin(i * 45) * 0.43 * t,
      );
      s.scale.setScalar(0.44 + 1.48 * t);
      s.material.opacity = 0.19 * (1 - t);
    });
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  const sway = new Float32Array(xyz.length / 3);
  for (let i = foliageStart; i < foliageEnd; i++) {
    const h = xyz[i * 3 + 1];
    sway[i] = Math.min(1, Math.max(0, h > 4 ? h - 4.38 : h));
  }
  geo.setAttribute("sway", new T.BufferAttribute(sway, 1));
  const family = new Float32Array(xyz.length / 3).fill(5);
  family.fill(6, 0, foliageStart);
  geo.setAttribute("finish", new T.BufferAttribute(family, 1));
  const details = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  details.material.userData.wind = { value: 0 };
  details.receiveShadow = true;
  scene.add(details);
  return (cam, night, dt) => {
    animate(dt);
    flow(dt);
    details.material.userData.wind.value = clock;
    dome.position.copy(cam.position);
    dusk.value += ((night ? 1 : 0) - dusk.value) * Math.min(1, dt * 0.8);
  };
}
