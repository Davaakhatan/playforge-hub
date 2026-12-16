import * as T from "three";

// Coordinates on the original 1536 x 1024 turnaround. Use separate islands
// for front and rear faces to avoid sampling across figures near the side seam.
const clamp = T.MathUtils.clamp;
export function dress(g, pattern) {
  const { position: p } = g.attributes;
  const texels = new Float32Array(p.count * 2);
  if (pattern) {
    for (let k = 0; k < p.count; k += 3) {
      const front = p.getZ(k) + p.getZ(k + 1) + p.getZ(k + 2) < 0;
      for (let j = k; j < k + 3; j++) {
        const [x, y] = pattern(p.getX(j), p.getY(j), p.getZ(j), front);
        texels[j * 2] = x / 1536;
        texels[j * 2 + 1] = 1 - y / 1024;
      }
    }
  }
  g.setAttribute("uv", new T.BufferAttribute(texels, 2));
}
export const patterns = {
  bodice(x, y, z, front) {
    const t = clamp((y - 0.105) / 0.39, 0, 1);
    const dx = clamp(x / (0.163 + 0.04 * t), -1, 1) * (51 + 10 * t);
    if (y < 0.105) return [900 + dx * 0.48, 480 + (0.105 - y) * 300];
    if (front) return [907 - dx * 0.69, 566 - t * 98];
    return [956 + dx * 0.79, 309 - t * 110];
  },
  sleeve(x, y, z) {
    const t = clamp((y + 0.25) / 0.305, 0, 1);
    return [579 + clamp((x - z * 0.34) * 280, -21, 21), 281 - 88 * t];
  },
  cuff(x, y, z) {
    return [
      140 + clamp((x + z * 0.28) * 136, -11, 11),
      307 - 13 * clamp((y + 0.287) / 0.059, 0, 1),
    ];
  },
  thigh(x, y, z) {
    return [
      291 + clamp((x + z * 0.31) * 230, -18, 18),
      638 - 156 * clamp((y + 0.45) / 0.44, 0, 1),
    ];
  },
  shin(x, y, z) {
    return [
      298 + clamp((x + z * 0.22) * 309, -25, 25),
      761 - 107 * clamp((y + 0.15) / 0.15, 0, 1),
    ];
  },
  boot(x, y, z) {
    return [
      1347 + clamp((x + z * 0.26) * 205, -11, 11),
      925 - 104 * clamp((y + 0.405) / 0.21, 0, 1),
    ];
  },
  wrist(x, y, z) {
    return [
      366 + clamp((x + z * 0.35) * 132, -6, 6) - 0.37 * (y + 0.14) * 303,
      375 - 303 * (y + 0.14),
    ];
  },
};
export function coatPanel(side, map) {
  const n = 40,
    m = 36;
  const g = new T.PlaneGeometry(1, 1, n, m);
  const { position, uv } = g.attributes;
  const tint = [];
  for (let j = 0; j < position.count; j++) {
    const u = (j % (n + 1)) / n,
      v = Math.floor(j / (n + 1)) / m;
    // The seam on each panel runs with the fabric, even as its hem lifts.
    const pattern = u < 0.5 ? u * 2 : 2 - 2 * u;
    uv.setXY(
      j,
      (975 + pattern * (58 + 18 * v)) / 1536,
      1 - (478 + 88 * v) / 1024,
    );
    const edge = Math.min(u, 1 - u, v, 1 - v);
    const fade =
      0.71 + 0.27 * v + 0.11 * Math.cos(u * 24) + (edge < 0.006 ? 0.5 : 0);
    tint.push(fade, fade, fade);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  const mesh = new T.Mesh(
    g,
    new T.MeshPhongMaterial({
      map,
      vertexColors: true,
      side: T.DoubleSide,
      specular: 0x090705,
      shininess: 12,
    }),
  );
  // Sewn edges use panel coordinates, independent of the animated UV layout.
  const coords = [];
  for (let i = 0; i < position.count; i++)
    coords.push((i % (n + 1)) / n, Math.floor(i / (n + 1)) / m);
  g.setAttribute("panel", new T.Float32BufferAttribute(coords, 2));
  mesh.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute vec2 panel; varying vec2 clothUV;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nclothUV=panel;",
      );
    shader.fragmentShader =
      "varying vec2 clothUV;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
   vec2 hem=vec2(min(clothUV.x,1.-clothUV.x),1.-clothUV.y);
   float edge=min(hem.x,hem.y);
   float path=hem.x<hem.y?clothUV.y:clothUV.x;
   float weave=sin(clothUV.x*1164.)*sin(clothUV.y*956.);
   diffuseColor.rgb*=1.+.14*weave*(1.-smoothstep(.65,2.,fwidth(clothUV.x)*1164.));
   float welt=1.-smoothstep(.002,.006,abs(edge-.021));
   float stitch=smoothstep(-.25,.15,sin(path*350.));
   diffuseColor.rgb*=1.-.35*(1.-smoothstep(.0,.034,edge));
   diffuseColor.rgb+=vec3(.15,.093,.049)*welt*(.4+stitch);
  `,
      );
  };
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.name = side > 0 ? "Short coat panel" : "Long coat panel";
  return {
    mesh,
    update(t, drift, pull, stride, drive) {
      for (let j = 0; j < position.count; j++) {
        const u = (j % (n + 1)) / n,
          v = Math.floor(j / (n + 1)) / m;
        const front = T.MathUtils.smoothstep(
          u,
          side > 0 ? 0.37 : 0.5,
          side > 0 ? 0.7 : 1,
        );
        const a = u * (3.12 - 0.173 * v);
        const length =
          0.392 -
          0.033 * u -
          front * (side > 0 ? 0.192 : 0.009) +
          0.021 * Math.cos(6 * u);
        const swing = Math.sin(t * 4 + side + 0.7 * u);
        const flare =
          v * v * (0.038 + 0.022 * swing + 0.124 * drift + 0.11 * pull);
        const fold =
          v *
          (0.009 * Math.sin(a * 9 + 0.72 * v + swing * 0.3) +
            0.005 * Math.cos(17 * a - 2 * v));
        const depth = (0.139 + 0.059 * v + fold) * Math.cos(a);
        const kick = Math.max(0, drive) * 0.155 * stride + 0.24 * pull;
        position.setXYZ(
          j,
          side * ((0.177 + 0.068 * v + fold) * Math.sin(a) + 0.023 * v * v),
          -0.062 - v * length + 0.023 * stride * swing * v * v,
          depth +
            Math.max(0, Math.cos(a)) * flare -
            v * front * kick +
            0.009 * v * Math.sin(9 * u + v * 3 + t * 2),
        );
      }
      position.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
}

// Sections along the length of the foot, with a narrower heel and a
// broad flattened toe. The sole, welt and upper share the same outline.
export function boot(foot, { add, line, box, hide, saddle }) {
  const rows = [
    [-0.207, 0.002, -0.045],
    [-0.2, 0.036, -0.027],
    [-0.188, 0.054, -0.014],
    [-0.16, 0.065, -0.009],
    [-0.125, 0.069, -0.003],
    [-0.094, 0.066, 0.017],
    [-0.064, 0.061, 0.054],
    [-0.036, 0.057, 0.081],
    [0, 0.058, 0.093],
    [0.043, 0.055, 0.073],
    [0.061, 0.046, 0.042],
    [0.069, 0.032, 0.02],
    [0.073, 0.002, -0.003],
  ];
  const contour = new T.Shape();
  const outline = [];
  for (const d of [1, -1]) {
    for (const [z, w] of d > 0 ? rows : [...rows].reverse()) {
      const x = d * w;
      if (!outline.length) contour.moveTo(x, -z);
      else contour.lineTo(x, -z);
      outline.push([x, -0.055, z]);
    }
  }
  contour.closePath();
  const layer = (color, base, depth) => {
    add(
      foot,
      color,
      new T.ExtrudeGeometry(contour, {
        depth,
        bevelSegments: 2,
        bevelThickness: 0.002,
        bevelSize: 0.002,
      })
        .rotateX(-Math.PI / 2)
        .translate(0, base, 0),
    );
  };
  layer(0x261c19, -0.091, 0.025);
  layer(saddle, -0.067, 0.008);
  line(foot, 0xbd8c57, 0.0018, ...outline, outline[0]);
  const g = new T.PlaneGeometry(1, 1, 24, rows.length - 1);
  const p = g.attributes.position;
  const arch = (i, j) => {
    const [z, w, top] = rows[i],
      angle = (j * Math.PI) / 24;
    return [
      -w * Math.cos(angle),
      -0.059 + (top + 0.059) * Math.sin(angle) ** 0.68,
      z,
    ];
  };
  for (let i = 0; i < rows.length; i++)
    for (let j = 0; j <= 24; j++) p.setXYZ(i * 25 + j, ...arch(i, j));
  g.computeVertexNormals();
  add(foot, hide, g);
  for (const row of [4, 6])
    line(
      foot,
      saddle,
      0.0023,
      ...Array.from({ length: 25 }, (_, j) => arch(row, j)),
    );
  for (const [z, w] of rows.slice(2, -2))
    box(foot, 0x251b1b, 0, -0.094, z, w * 1.86, 0.012, 0.015);
  for (let i = 0; i < outline.length; i++) {
    const [x, y, z] = outline[i];
    box(foot, 0x976b42, x, y - 0.006, z, 0.003, 0.003, 0.006);
  }
}
export function gloves(
  hand,
  s,
  { joint, loft, line, oval, hide, saddle, skin, brass },
) {
  const fingers = [];
  loft(hand, hide, [
    [-0.09, 0.023, 0.04],
    [-0.071, 0.028, 0.047],
    [-0.04, 0.026, 0.044],
    [-0.014, 0.025, 0.038],
    [0.009, 0.032, 0.04],
  ]);
  for (let j = 0; j < 4; j++) {
    const z = -0.033 + 0.022 * j,
      len = [0.074, 0.082, 0.077, 0.062][j],
      r = [0.0105, 0.011, 0.01, 0.009][j];
    const base = joint(hand, 0, -0.074 + 0.003 * Math.abs(j - 1), z);
    base.name = (s > 0 ? "Right" : "Left") + " finger " + j;
    const tip = joint(base, 0, -len * 0.55, 0);
    const end = -len * 0.45;
    loft(base, hide, [
      [-len * 0.41, r * 1.15, r * 1.16],
      [-0.015, r * 1.26, r * 1.19],
      [0.012, r, r],
    ]);
    loft(base, saddle, [
      [-len * 0.41, r * 1.19, r * 1.18],
      [-len * 0.41 + 0.004, r * 1.22, r * 1.19],
    ]);
    oval(base, skin, 0, -len * 0.45, 0, r, len * 0.23, r);
    oval(tip, skin, 0, end * 0.37, 0, r * 0.94, -end * 0.71, r * 0.91);
    oval(tip, 0xbd795f, s * r * 0.81, end * 0.69, 0, 0.0016, 0.007, 0.005);
    line(
      hand,
      saddle,
      0.0016,
      [s * 0.023, -0.027, z * 0.74],
      [s * 0.028, -0.059, z * 0.88],
      [s * 0.021, -0.076, z],
    );
    fingers.push({ base, tip });
  }
  const thumb = joint(hand, -s * 0.009, -0.023, -0.033);
  line(
    thumb,
    hide,
    0.014,
    [0, 0, 0],
    [-s * 0.015, -0.022, -0.017],
    [-s * 0.031, -0.045, -0.02],
  );
  oval(thumb, skin, -s * 0.035, -0.053, -0.018, 0.011, 0.021, 0.011, -s * 0.35);
  for (let j = 0; j < 3; j++)
    oval(hand, brass, s * 0.027, -0.025, 0.02 * (j - 1), 0.002, 0.003, 0.003);
  return (grip) => {
    fingers.forEach(({ base, tip }, j) => {
      base.rotation.z = -s * (0.1 + 0.046 * j + 0.78 * grip);
      tip.rotation.z = -s * (0.21 + 0.087 * j + grip);
      base.rotation.x = (1.5 - j) * 0.076 * (1 - grip);
    });
    thumb.rotation.y = -s * grip * 0.65;
  };
}
