import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const V = T.Vector3,
  tau = Math.PI * 2;
// Horizontal head sections in metres. Front and rear are independent so the
// lower jaw can tuck under the ears without narrowing the whole cranium.
const sections = [
  [0.001, 0.009, -0.074, -0.061],
  [0.007, 0.027, -0.083, -0.039],
  [0.017, 0.042, -0.084, -0.014],
  [0.034, 0.057, -0.082, 0.019],
  [0.053, 0.067, -0.084, 0.046],
  [0.079, 0.073, -0.084, 0.076],
  [0.102, 0.078, -0.082, 0.091],
  [0.126, 0.077, -0.078, 0.099],
  [0.147, 0.076, -0.085, 0.104],
  [0.174, 0.077, -0.083, 0.103],
  [0.199, 0.074, -0.074, 0.09],
  [0.221, 0.061, -0.053, 0.075],
  [0.239, 0.037, -0.027, 0.051],
  [0.247, 0.001, 0.011, 0.013],
];
export function faceSurface() {
  const profile = new T.CatmullRomCurve3(
    sections.map(([y, r, z]) => new V(y, r, z)),
  );
  const back = new T.CatmullRomCurve3(
    sections.map(([y, r, , z]) => new V(y, r, z)),
  );
  const n = 144,
    m = 112;
  const g = new T.PlaneGeometry(1, 1, n, m),
    { position: p, uv } = g.attributes;
  const tint = [];
  for (let j = 0; j <= m; j++) {
    const t = 1 - j / m,
      { x: y, y: r, z: front } = profile.getPoint(t),
      rear = back.getPoint(t).z;
    for (let k = 0; k <= n; k++) {
      const i = j * (n + 1) + k,
        a = tau * (0.5 - k / n),
        f = Math.cos(a),
        x = r * Math.sin(a),
        u = Math.abs(x);
      const bump = (cx, cy, w, h) =>
        Math.exp(-(((u - cx) / w) ** 2 + ((y - cy) / h) ** 2));
      const relief =
        0.01 * bump(0.045, 0.101, 0.026, 0.022) -
        0.008 * bump(0.037, 0.128, 0.021, 0.014) +
        0.004 * bump(0.039, 0.128, 0.012, 0.006) +
        0.004 * bump(0.039, 0.148, 0.027, 0.009) +
        0.014 * bump(0, 0.113, 0.009, 0.028) +
        0.015 * bump(0, 0.092, 0.012, 0.012) +
        0.011 * bump(0.012, 0.087, 0.007, 0.007) -
        0.004 * bump(0.01, 0.082, 0.005, 0.003) +
        0.005 * bump(0.005, 0.071, 0.013, 0.013) +
        0.007 * bump(0.008, 0.058, 0.018, 0.005) +
        0.008 * bump(0.004, 0.049, 0.019, 0.005) -
        0.002 * bump(0.012, 0.053, 0.02, 0.0015) +
        0.004 * bump(0, 0.023, 0.02, 0.01);
      const z =
        front +
        (rear - front) *
          0.5 *
          (1 - Math.sign(f) * Math.abs(f) ** (f > 0 ? 0.72 : 1)) -
        relief * Math.max(f, 0);
      p.setXYZ(i, x, y, z);
      // Register the pupils, lip seam and hairline in the original detail sheet.
      const lateral = Math.min(0.073, u + 0.004 * Math.max(0, 1 - f));
      const px = 274 - Math.sign(x) * lateral * 1300;
      const py = Math.min(335, 341 - y * 1335);
      uv.setXY(i, px / 1536, 1 - py / 1024);
      const fade = T.MathUtils.smoothstep(f, 0.035, 0.54);
      tint.push(fade, fade, fade);
    }
  }
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  g.computeVertexNormals();
  return g;
}
export function portrait(head, map = new T.Texture()) {
  const blink = { value: 0 };
  const mat = new T.MeshPhongMaterial({
    map,
    vertexColors: true,
    specular: 0x171312,
    shininess: 24,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.closure = blink;
    s.fragmentShader =
      "uniform float closure;\n" +
      s.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
  vec2 pixel=vMapUv*vec2(1536.,-1024.)+vec2(0.,1024.);
  float across=abs(abs(pixel.x-274.)-48.);
  float lid=1.-smoothstep(19.,28.,across);
  float height=10.*lid;
  float lineY=171.+.1*(274.-pixel.x)/48.;
  vec3 pigment=texture2D(map,vMapUv).rgb;
  float folded=closure*height*2.;
  float edge=lineY-height+folded;
  float cover=smoothstep(lineY-height-6.,lineY-height,pixel.y)*(1.-smoothstep(edge,edge+1.5,pixel.y));
  vec3 eyelid=texture2D(map,vMapUv+vec2(0.,max(0.,pixel.y-lineY+15.)/1024.)).rgb;
  pigment=mix(pigment,eyelid,cover*lid*smoothstep(0.,.2,closure));
  pigment*=1.-.8*lid*closure*exp(-pow(abs(pixel.y-edge)*.48,2.));
  diffuseColor.rgb*=mix(vec3(.27,.119,.069),pigment*.87,vColor.r);
  `,
        )
        .replace("#include <color_fragment>", "");
  };
  const face = new T.Mesh(faceSurface(), mat);
  face.castShadow = face.receiveShadow = true;
  head.add(face);
  const locks = [],
    hairs = [];
  let seed = 298;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  // Tapered locks have an elliptical cross-section and a continuous root-to-tip grain.
  function lock(points, w, h, loose = false) {
    const path = new T.CatmullRomCurve3(points.map((p) => new V(...p)));
    const n = loose ? 38 : 24,
      sides = loose ? 3 : 8;
    const g = new T.TubeGeometry(path, n, 1, sides),
      p = g.attributes.position;
    const offset = rand(),
      shade = 0.54 + rand() * 0.7;
    const colors = [];
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        center = path.getPointAt(t),
        a = g.normals[j],
        b = g.binormals[j];
      const size =
        (0.57 + 0.43 * Math.sin(Math.PI * t)) *
        (1 - 0.96 * T.MathUtils.smoothstep(t, 0.7, 1));
      for (let k = 0; k <= sides; k++) {
        const i = j * (sides + 1) + k,
          angle = (tau * k) / sides;
        const q = center
          .clone()
          .addScaledVector(a, w * size * Math.cos(angle))
          .addScaledVector(b, h * size * Math.sin(angle));
        p.setXYZ(i, q.x, q.y, q.z);
        g.attributes.uv.setXY(i, offset + t, k / sides);
        colors.push(shade, shade, shade);
      }
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    (loose ? hairs : locks).push(g);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 32; j++) {
      const f = j / 31,
        lift = 0.005 * rand();
      lock(
        [
          [0.011, 0.211 + 0.041 * f, -0.063 + 0.121 * f],
          [s * 0.044, 0.228 + 0.022 * f + lift, -0.081 + 0.132 * f],
          [
            s * (0.072 + 0.01 * Math.sin(f * 6)),
            0.187 + 0.041 * f,
            -0.065 + 0.145 * f,
          ],
          [s * (0.081 - 0.034 * f), 0.14 + 0.059 * f, 0.012 + 0.093 * f],
          [s * 0.048, 0.115, 0.099],
          [0, 0.092, 0.129],
        ],
        0.011,
        0.008,
      );
    }
    for (let i = 0; i < 21; i++) {
      const f = i / 20;
      lock(
        [
          [s * 0.05, 0.192 - 0.071 * f, -0.043 + 0.059 * f],
          [s * 0.082, 0.15 - 0.059 * f, -0.022 + 0.063 * f],
          [s * 0.078, 0.13 - 0.078 * f, 0.056],
          [s * 0.047, 0.115 - 0.059 * f, 0.103],
          [-0.018, 0.083, 0.139],
        ],
        0.008,
        0.009,
      );
    }
    for (let i = 0; i < 24; i++) {
      const a = rand(),
        z = -0.049 + 0.024 * rand(),
        y = 0.06 * rand();
      lock(
        [
          [s * 0.046, 0.207, -0.063],
          [s * (0.077 + a * 0.016), 0.175, z - 0.011],
          [s * (0.069 + a * 0.012), 0.136 + y * 0.55, z - 0.018],
          [s * (0.081 + 0.012 * rand()), 0.093 + y * 0.6, z - 0.012],
          [s * (0.069 + a * 0.019), 0.039 + y, z],
          [s * (0.082 + 0.024 * rand()), y, z + 0.024],
        ],
        0.00026 + rand() * 0.00063,
        0.00055,
        true,
      );
    }
  }
  // Fill the crown, then comb the part across the temples. Hair flows into
  // the knot instead of terminating in a flat edge at the back of the head.
  for (let j = 0; j < 35; j++) {
    const u = j / 17 - 1;
    const d = Math.sqrt(1 - u * u),
      x = u * 0.074;
    lock(
      [
        [x, 0.22 - 0.04 * u * u, -0.015],
        [x, 0.19 + 0.073 * d, 0.044],
        [x, 0.18 + 0.056 * d, 0.056 + 0.047 * d],
        [x, 0.147 + 0.018 * d, 0.059 + 0.066 * d],
        [x * 0.8, 0.112, 0.118 - 0.013 * u * u],
        [x * 0.37, 0.083, 0.118],
      ],
      0.01,
      0.008,
    );
  }
  for (let s of [-1, 1])
    for (let i = 0; i < 21; i++) {
      const f = i / 20,
        jitter = rand() * 0.009;
      lock(
        [
          [-0.013 + 0.014 * f, 0.214 + 0.032 * f, -0.069 + 0.013 * f],
          [-0.012 + s * 0.021, 0.215 + jitter + 0.031 * f, -0.089 + 0.039 * f],
          [s * 0.049, 0.207 + 0.046 * f + s * 0.004, -0.085 + 0.069 * f],
          [s * 0.079, 0.173 + 0.055 * f, -0.06 + 0.062 * f],
          [s * 0.087, 0.153 + 0.04 * f, -0.011 + 0.036 * f],
          [s * 0.071, 0.139, 0.071],
          [s * 0.014, 0.097, 0.12],
        ],
        0.006,
        0.004,
      );
    }
  for (let i = 0; i < 24; i++) {
    const t = i / 24,
      s = i % 2 ? 1 : -1;
    lock(
      [
        [s * 0.011, 0.228, -0.055],
        [s * 0.037, 0.245 + 0.013 * rand(), -0.063 + 0.076 * t],
        [s * 0.066, 0.228 + 0.024 * rand(), -0.024 + 0.048 * t],
        [s * 0.084, 0.204, 0.028],
        [s * 0.06, 0.163, 0.08],
      ],
      0.00073,
      0.00061,
      true,
    );
  }
  // Wisps lie over the parting and soften its silhouette from the front.
  for (let j = 0; j < 19; j++) {
    const f = j / 18;
    lock(
      [
        [-0.019, 0.206, -0.068],
        [-0.004 + 0.01 * f, 0.224 + 0.015 * f, -0.084 + 0.014 * f],
        [0.031, 0.231 + 0.014 * f, -0.088 + 0.021 * f],
        [0.067, 0.207 + 0.014 * f, -0.079 + 0.016 * f],
        [0.079, 0.16 + 0.017 * f, -0.047],
        [0.078, 0.135, 0.02],
      ],
      0.0012 + 0.002 * rand(),
      0.0018,
    );
  }
  for (let side of [-1, 1])
    for (let j = 0; j < 26; j++) {
      const f = j / 25,
        a = side * (0.2 + 1.29 * f);
      const x = Math.sin(a),
        z = Math.cos(a);
      lock(
        [
          [0.014 * side, 0.255, 0.012],
          [0.048 * x, 0.244, 0.047 + 0.046 * z],
          [0.08 * x, 0.199, 0.05 + 0.075 * z],
          [0.083 * x, 0.168, 0.049 + 0.078 * z],
          [0.072 * x - 0.015, 0.135, 0.066 + 0.055 * z],
          [-0.01, 0.086, 0.132],
        ],
        0.006,
        0.006,
      );
    }
  for (let j = 0; j < 42; j++) {
    const a = (j * tau) / 42,
      r = 0.055 + 0.022 * rand();
    lock(
      Array.from({ length: 8 }, (_, k) => {
        const t = k / 7,
          angle = a + 2.8 * t,
          radius = r * (0.55 + 0.46 * Math.sin(t * Math.PI));
        return [
          -0.013 + radius * Math.cos(angle),
          0.082 + 0.86 * radius * Math.sin(angle),
          0.097 + 0.066 * t + 0.022 * Math.sin(Math.PI * t),
        ];
      }),
      0.012,
      0.009,
    );
  }
  for (let i = 0; i < 29; i++) {
    const x = rand() * 0.051 - 0.027,
      y = rand() * 0.041;
    lock(
      [
        [0, 0.1, 0.132],
        [x - 0.044, 0.082, 0.16],
        [x - 0.056, 0.062, 0.18],
        [x - 0.033, 0.019 + y, 0.192],
        [x - 0.055, y - 0.017, 0.18],
        [x - 0.062, y - 0.035, 0.16],
      ],
      0.0004 + 0.0011 * rand(),
      0.0008,
      true,
    );
  }
  const hairMat = new T.MeshPhongMaterial({
    color: 0x38251f,
    vertexColors: true,
    shininess: 17,
    specular: 0x1b1511,
    side: T.DoubleSide,
  });
  hairMat.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec2 strand;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nstrand=uv;",
      );
    s.fragmentShader =
      "varying vec2 strand;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
   float phase=strand.y*159.+1.2*sin(strand.x*11.);
   float grain=.6+.17*sin(phase)+.12*sin(phase*1.79);
   diffuseColor.rgb*=mix(grain,.61,smoothstep(.5,3.,fwidth(phase)));`,
      );
  };
  const hair = new T.Mesh(mergeGeometries(locks), hairMat);
  hair.castShadow = true;
  head.add(hair);
  const curls = new T.Mesh(mergeGeometries(hairs), hairMat);
  head.add(curls);
  return (t, drift) => {
    const phase = (t % 4.7) - 2.4;
    blink.value = Math.max(0, 1 - Math.abs(phase) * 9);
    curls.rotation.x = 0.013 * Math.sin(t * 3) + 0.036 * drift;
  };
}
