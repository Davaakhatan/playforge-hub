import { skySample } from "./sky.mjs";
import * as T from "three";

// A stepped irrigation flume. Each terrace ends with a rounded lip, a vertical
// sheet and a short runout. The same cross section locates stones and foam.
export function watercourse(scene, rand, sky, dusk) {
  const time = { value: 0 };
  const levels = [
    [-44, 1.06],
    [-25, 0.84],
    [-14, 0.62],
    [-6, 0.38],
    [1, 0.14],
    [14, 0.14],
  ];
  const section = [];
  const point = (x, y, foam = 0) => section.push({ x, y, foam });
  for (let i = 0; i < levels.length; i++) {
    const [x, y] = levels[i];
    if (i === 0) {
      point(x, y);
      continue;
    }
    const prev = levels[i - 1][1];
    if (prev === y) {
      point(x, y);
      continue;
    }
    point(x - 0.4, prev);
    point(x, prev, 0.14);
    point(x + 0.08, prev - 0.025, 0.34);
    point(x + 0.13, prev - 0.092, 0.58);
    point(x + 0.18, y, 0.98);
    point(x + 0.3, y + 0.025, 0.88);
    point(x + 0.53, y, 0.36);
    point(x + 0.97, y);
  }
  const xyz = [],
    strength = [],
    indices = [];
  section.forEach(({ x, y, foam }, i) => {
    for (let s of [-1, 1]) {
      xyz.push(x, y, 7.68 + s * 1.03);
      strength.push(foam);
    }
    let a = 2 * i;
    if (i) indices.push(a - 2, a - 1, a, a, a - 1, a + 1);
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("froth", new T.Float32BufferAttribute(strength, 1));
  geo.setIndex(indices);
  const water = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { time, sky: { value: sky }, dusk },
      side: T.DoubleSide,
      vertexShader: `attribute float froth;varying float foam;varying vec3 world;
 void main(){world=position;foam=froth;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D sky;uniform float time,dusk;varying float foam;varying vec3 world;
 float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
 ${skySample}
 void main(){
 vec2 uv=world.xz-vec2(time*.44,0.);
 float r=noise(uv*vec2(5,17));
 float swirl=noise(uv*vec2(2,7)+r*.48);
 float sparkle=noise(uv*vec2(31,53));
 vec3 v=normalize(world-cameraPosition);
 vec3 n=normalize(vec3((swirl-.5)*.42,1.,(r-.5)*.36));
 vec3 refl=reflect(v,n);
 vec3 light=valleySky(sky,vec3(refl.x,max(0.,refl.y),refl.z));
 float edge=smoothstep(.5,1.02,abs(world.z-7.68));
 vec3 base=mix(vec3(.10,.28,.27),vec3(.32,.56,.52),swirl);
 vec3 color=mix(base,light,.19+.48*pow(1.-abs(dot(n,v)),3.));
 color*=1.-edge*.41;
 color+=vec3(1.,.78,.53)*pow(max(0.,dot(refl,normalize(vec3(-1,.34,-.3)))),220.)*.76;
 float bubbles=smoothstep(.42,.89,foam*(.5+r*.5)+sparkle*.39+edge*.14);
 color=mix(color,vec3(.98,.95,.87),bubbles);
 color*=mix(vec3(1),vec3(.51,.67,.85),dusk);
 gl_FragColor=vec4(color,1.);}`,
    }),
  );
  scene.add(water);
  // Irregular blocks, gravel and half-buried shale with horizontal bedding.
  const vertices = [],
    colors = [];
  function stone(x, y, z, w, h, d) {
    const tint = new T.Color().setHSL(
      0.045 + rand() * 0.035,
      0.22 + rand() * 0.27,
      0.125 + rand() * 0.21,
    );
    const outline = Array.from({ length: 9 }, (_, i) => {
      let a = ((i + rand() * 0.4) * Math.PI * 2) / 9;
      return [
        Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.62) * w,
        Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.62) * d,
        rand() * 0.13,
      ];
    });
    function tri(a, b, c, v) {
      vertices.push(...a, ...b, ...c);
      for (let j = 0; j < 3; j++)
        colors.push(tint.r * v, tint.g * v, tint.b * v);
    }
    let last;
    for (const [t, k] of [
      [0, 0.94],
      [0.65, 1],
      [0.89, 0.84],
      [1, 0.68],
    ]) {
      const ring = outline.map(([dx, dz, j]) => [
        x + dx * k,
        y + (t + j) * h,
        z + dz * k,
      ]);
      if (last)
        for (let i = 0; i < 9; i++) {
          const j = (i + 1) % 9;
          tri(last[i], ring[i], ring[j], t * t);
          tri(last[i], ring[j], last[j], t * t);
        }
      last = ring;
    }
    for (let i = 0; i < 9; i++)
      tri(last[i], [x, y + h * 1.11, z], last[(i + 1) % 9], 1.32);
  }
  for (let s of [-1, 1]) {
    for (let x = -44; x < 14;) {
      const w = 0.27 + rand() * 0.37;
      const height = levels.find(([end]) => end >= x)?.[1] ?? 0.14;
      stone(
        x,
        -0.21,
        7.68 + s * 1.15,
        w,
        height + 0.35 + rand() * 0.09,
        0.25 + rand() * 0.12,
      );
      x += w * 1.54;
    }
  }
  for (const [x, h] of [
    [-44, 1.06],
    [14, 0.14],
  ]) {
    for (let j = -2; j <= 2; j++)
      stone(x, -0.25, 7.68 + j * 0.48, 0.31, h + 0.39, 0.31);
  }
  for (let i = 0; i < 840; i++) {
    const x = rand() * 75 - 51,
      z = rand() < 0.52 ? 5.77 + rand() * 0.52 : 9.14 + rand() * 0.76;
    const size = 0.032 + rand() ** 4 * 0.34;
    stone(x, -0.097, z, size * 1.3, 0.08 + size * 0.9, size);
  }
  for (let i = 0; i < 160; i++) {
    const x = rand() * 70 - 47,
      z = -3 - rand() * 7;
    const r = 0.17 + rand() ** 3 * 1.8;
    stone(x, -0.55 - 0.044 * (z + 3) ** 2, z, r * 1.5, r + 0.5, r);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  g.setAttribute(
    "finish",
    new T.BufferAttribute(new Float32Array(vertices.length / 3).fill(6), 1),
  );
  const banks = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
  );
  banks.receiveShadow = true;
  scene.add(banks);
  return (dt) => {
    time.value += dt;
  };
}
