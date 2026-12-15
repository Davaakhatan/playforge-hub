import { shoreRadius } from "./content.mjs";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const geometryCache = new Map();
const cached = (key, make) => {
  if (!geometryCache.has(key)) geometryCache.set(key, make());
  return geometryCache.get(key);
};
const surfaceCache = new Map();
export function surface(name, color, metalness = 0, roughness = 0.8) {
  if (surfaceCache.has(name)) return surfaceCache.get(name);
  const m = new T.MeshStandardMaterial({ name, color, metalness, roughness });
  m.onBeforeCompile = (s) => {
    s.vertexShader = "varying vec3 vSurface;\n" + s.vertexShader;
    s.vertexShader = s.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvSurface=(modelMatrix*vec4(position,1.)).xyz;",
    );
    s.fragmentShader = "varying vec3 vSurface;\n" + s.fragmentShader;
    s.fragmentShader = s.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
 float grain=fract(sin(dot(floor(vSurface*75.),vec3(12.9898,78.233,39.425)))*43758.5453);
 float veins=sin(vSurface.y*13.+sin(vSurface.x*5.)+sin(vSurface.z*4.));
 diffuseColor.rgb*=.97+grain*.035+veins*.022;`,
    );
  };
  m.customProgramCacheKey = () => "forge-surface-v1";
  surfaceCache.set(name, m);
  return m;
}
export function mesh(
  parent,
  geometry,
  material,
  x = 0,
  y = 0,
  z = 0,
  scale = [1, 1, 1],
) {
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.scale.set(...scale);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function rounded(g, x, y, z, w, h, d, m, r = 0.12) {
  return mesh(
    g,
    cached("round" + r, () => new RoundedBoxGeometry(1, 1, 1, 2, r)),
    m,
    x,
    y,
    z,
    [w, h, d],
  );
}
export function ellipsoid(g, x, y, z, w, h, d, m) {
  return mesh(
    g,
    cached("sphere", () => new T.SphereGeometry(1, 20, 14)),
    m,
    x,
    y,
    z,
    [w, h, d],
  );
}
export function profile(g, points, m, zScale = 1) {
  const key = "lathe" + JSON.stringify(points);
  return mesh(
    g,
    cached(
      key,
      () =>
        new T.LatheGeometry(
          points.map((p) => new T.Vector2(...p)),
          24,
        ),
    ),
    m,
    0,
    0,
    0,
    [1, 1, zScale],
  );
}
export function tube(g, points, r, m, key) {
  const geo = cached(
    key || "tube" + JSON.stringify([points, r]),
    () =>
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        12,
        r,
        7,
        false,
      ),
  );
  return mesh(g, geo, m);
}
export function panel(g, outline, depth, m, x = 0, y = 0, z = 0) {
  const key = "panel" + JSON.stringify([outline, depth]);
  return mesh(
    g,
    cached(key, () => {
      const s = new T.Shape();
      s.moveTo(...outline[0]);
      outline.slice(1).forEach((p) => s.lineTo(...p));
      s.closePath();
      return new T.ExtrudeGeometry(s, {
        depth,
        bevelEnabled: true,
        bevelSize: 0.025,
        bevelThickness: 0.025,
        bevelSegments: 2,
        steps: 1,
      });
    }),
    m,
    x,
    y,
    z,
  );
}
// Merge fixed surfaces without flattening animated joints.
export function bakeRig(group) {
  for (const child of group.children.slice()) if (child.isGroup) bakeRig(child);
  const bins = new Map();
  for (const m of group.children.slice())
    if (m.isMesh) {
      m.updateMatrix();
      const geo = (
        m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      ).applyMatrix4(m.matrix);
      if (!bins.has(m.material)) bins.set(m.material, []);
      bins.get(m.material).push(geo);
      group.remove(m);
    }
  for (const [material, geos] of bins) {
    const geo = mergeGeometries(geos);
    geos.forEach((g) => g.dispose());
    const m = mesh(group, geo, material);
    m.userData.ownedGeometry = true;
  }
}
export function island(g, r, seed, land, cliff) {
  // All visual edges extend beyond the circular walkable core.
  const n = 72,
    rings = [
      { y: 0, r: 1 },
      { y: -0.22, r: 1.018 },
      { y: -1.4, r: 1.06 },
      { y: -3.6, r: 0.92 },
      { y: -6.3, r: 0.67 },
    ],
    positions = [],
    colors = [],
    indices = [];
  for (let j = 0; j < rings.length; j++)
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        rough =
          0.018 * Math.sin(a * 7 + seed) +
          0.025 * Math.sin(a * 11 - seed * 0.2) +
          0.014 * Math.sin(a * 17);
      const rad =
        j < 2
          ? shoreRadius(r, seed, a) + (rings[j].r - 1) * r
          : r * (rings[j].r + 0.07 + rough);
      positions.push(
        Math.sin(a) * rad,
        rings[j].y + (j > 1 ? Math.sin(a * 9 + seed) * 0.3 : 0),
        Math.cos(a) * rad,
      );
      const shade = 0.76 + 0.16 * Math.sin(i * 0.7 + seed) + j * 0.025;
      colors.push(shade, shade, shade);
    }
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i,
        b = a + n + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  mesh(g, geo, cliff).userData.transient = true;
  const top = [0, 0, 0],
    idx = [];
  for (let i = 0; i <= n; i++) {
    top.push(positions[i * 3], 0, positions[i * 3 + 2]);
    if (i < n) idx.push(0, i + 1, i + 2);
  }
  const cap = new T.BufferGeometry();
  cap.setAttribute("position", new T.Float32BufferAttribute(top, 3));
  cap.setIndex(idx);
  cap.computeVertexNormals();
  mesh(g, cap, land).userData.transient = true;
}
const bark = surface("weathered cedar", 0x655647, 0, 0.97);
export function tree(g, x, z, h, seed, leaves) {
  const t = new T.Group();
  t.position.set(x, 0, z);
  t.rotation.y = seed;
  t.scale.setScalar(h / 5);
  g.add(t);
  tube(
    t,
    [
      [0, 0, 0],
      [0.12, 1.2, 0.05],
      [-0.15, 2.6, 0.08],
      [0.3, 4.4, 0],
    ],
    0.19,
    bark,
    "trunk",
  );
  for (let k = 0; k < 5; k++) {
    const a = k * 2.4,
      tx = Math.sin(a) * 1.45,
      tz = Math.cos(a) * 1.25,
      ty = 3.3 + (k % 3) * 0.6;
    tube(
      t,
      [
        [0, 1.6 + k * 0.23, 0],
        [tx * 0.55, ty - 0.6, tz * 0.55],
        [tx, ty, tz],
      ],
      0.075,
      bark,
      "branch" + k,
    );
    const geometry = cached("canopy" + k, () => {
      const geo = new T.SphereGeometry(1, 14, 10),
        p = geo.attributes.position;
      const c = [];
      for (let i = 0; i < p.count; i++) {
        let xx = p.getX(i),
          yy = p.getY(i),
          zz = p.getZ(i);
        const bump =
          1 +
          0.13 * Math.sin(xx * 8 + k) * Math.cos(zz * 9) +
          0.07 * Math.sin(yy * 13);
        p.setXYZ(i, xx * bump, yy * bump, zz * bump);
        const shade =
          0.74 + 0.22 * (yy * 0.5 + 0.5) + 0.06 * Math.sin(xx * 8 + zz * 8);
        c.push(shade, shade, shade);
      }
      geo.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      geo.computeVertexNormals();
      return geo;
    });
    mesh(t, geometry, leaves, tx, ty + 0.1, tz, [1.28, 0.9, 1.1]);
  }
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    tube(
      t,
      [
        [0, 0.6, 0],
        [Math.sin(a) * 0.45, 0.08, Math.cos(a) * 0.45],
        [Math.sin(a) * 0.85, 0.03, Math.cos(a) * 0.85],
      ],
      0.08,
      bark,
      "root" + k,
    );
  }
}
export function cape(g, material) {
  const vertices = [],
    indices = [],
    w = 10,
    h = 14;
  for (let y = 0; y <= h; y++)
    for (let x = 0; x <= w; x++) {
      const v = y / h,
        u = (x / w) * 2 - 1;
      vertices.push(
        u * (0.24 + v * 0.2),
        1.79 - v * 0.92,
        -0.19 -
          v * 0.16 -
          Math.cos(u * 3.14) * 0.08 -
          Math.sin(u * 15) * v * 0.018,
      );
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = y * (w + 1) + x;
      indices.push(a, a + w + 1, a + 1, a + 1, a + w + 1, a + w + 2);
    }
  const geo = cached("cape", () => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  });
  return mesh(g, geo, material);
}
