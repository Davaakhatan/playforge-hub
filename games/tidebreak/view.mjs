import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { surface, island, tree, rounded } from "./sculpt.mjs";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { chapters, bridges } from "./content.mjs";
import {
  box,
  cyl,
  orb,
  ring,
  arch,
  hero,
  kest,
  beacon,
  animateHero,
  mat,
  stone,
  dark,
  gold,
  cream,
  teal,
  glow,
  ember,
} from "./art.mjs";
export class View {
  constructor(canvas, quality) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.03;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.camera = new T.PerspectiveCamera(52, 1, 0.1, 700);
    this.scene = new T.Scene();
    const pmrem = new T.PMREMGenerator(this.renderer),
      room = new RoomEnvironment();
    this.environment = pmrem.fromScene(room, 0.06);
    this.scene.environment = this.environment.texture;
    this.scene.environmentIntensity = 0.35;
    room.dispose();
    pmrem.dispose();
    const pixels = new Uint8Array(64 * 64 * 4);
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const i = (y * 64 + x) * 4,
          d = Math.hypot((x - 31.5) / 31.5, (y - 31.5) / 31.5);
        pixels[i] = 15;
        pixels[i + 1] = 22;
        pixels[i + 2] = 24;
        pixels[i + 3] = Math.max(0, 1 - d) ** 2 * 150;
      }
    const contactTexture = new T.DataTexture(pixels, 64, 64);
    contactTexture.needsUpdate = true;
    contactTexture.magFilter = T.LinearFilter;
    this.contactMaterial = new T.MeshBasicMaterial({
      map: contactTexture,
      transparent: true,
      depthWrite: false,
    });
    this.contactGeometry = new T.PlaneGeometry(1, 1);

    this.yaw = 0;
    this.pitch = 0.48;
    this.zoom = 13;
    this.orbit = 0;
    this.hit = 0;
    this.quality = quality;
    this.fps = 60;
    this.target = new T.Vector3();
    this.eye = new T.Vector3();
    this.effects = [];
    this.toDispose = [];
    this.scene.add(new T.HemisphereLight(0xc5e2ff, 0x485950, 1.15));
    this.sun = new T.DirectionalLight(0xffdab0, 2.5);
    this.sun.position.set(-28, 55, 22);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.1;
    Object.assign(this.sun.shadow.camera, {
      left: -44,
      right: 44,
      top: 44,
      bottom: -44,
      near: 1,
      far: 180,
    });
    this.scene.add(this.sun, this.sun.target);
    this.rim = new T.DirectionalLight(0x9bb8d1, 0.8);
    this.rim.position.set(30, 10, -40);
    this.scene.add(this.rim);
    this.buildSky();
    this.setQuality(quality);
    this.resize();
  }
  setQuality(q) {
    this.quality = q;
    this.renderer.shadowMap.enabled = q !== "low";
    this.renderer.setPixelRatio(
      q === "low" ? 1 : Math.min(devicePixelRatio, 1.6),
    );
    this.sun.shadow.mapSize.set(
      q === "low" ? 1024 : 2048,
      q === "low" ? 1024 : 2048,
    );
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
    this.resize();
  }
  resize() {
    const w = innerWidth,
      h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  buildSky() {
    const sky = new T.Mesh(
      new T.SphereGeometry(500, 32, 16),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: {
          zenith: { value: new T.Color(0x4992ab) },
          horizon: { value: new T.Color(0xe4d5b9) },
          time: { value: 0 },
        },
        vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec3 v;uniform vec3 zenith,horizon;uniform float time;void main(){vec3 d=normalize(v);float h=pow(max(d.y,0.),.45);vec3 col=mix(horizon,zenith,h);float s=dot(d,normalize(vec3(-.4,.32,-.65)));col+=vec3(1.,.7,.35)*pow(max(s,0.),320.)*1.9;float cloud=sin(d.x*18.+time*.008)+sin(d.z*22.-d.x*9.)+sin(d.x*43.+d.z*18.);col=mix(col,vec3(.95,.94,.86),smoothstep(1.65,2.5,cloud)*smoothstep(.1,.3,d.y)*.28);gl_FragColor=vec4(col,1.);}`,
      }),
    );
    this.scene.add(sky);
    this.sky = sky;
    const waterMat = new T.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        deep: { value: new T.Color(0x14566b) },
        light: { value: new T.Color(0x72c5c0) },
        eye: { value: this.camera.position },
      },
      vertexShader: `varying vec3 p;uniform float time;void main(){vec3 v=position;v.z+=sin(v.x*.15+time*.8)*.2+sin(v.y*.13+time*.7)*.18;p=(modelMatrix*vec4(v,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 p;uniform float time;uniform vec3 deep,light,eye;void main(){float w=sin(p.x*.75+time)*sin(p.z*.55-time*.8)+sin(p.z*1.6+time*.4)*.3;float fres=pow(1.-max(dot(normalize(eye-p),vec3(0.,1.,0.)),0.),3.);float glint=pow(max(0.,sin(p.x*.32+p.z*.39+time*.5)),24.);vec3 c=mix(deep,light,.22+fres*.4)+vec3(.13,.22,.2)*smoothstep(.7,1.2,w)+vec3(1.,.83,.55)*glint*.12;gl_FragColor=vec4(c,1.);}`,
    });
    this.water = new T.Mesh(new T.PlaneGeometry(700, 700, 100, 100), waterMat);
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.y = -5.2;
    this.scene.add(this.water);
  }
  load(sim) {
    if (this.world) {
      this.world.traverse((o) => {
        if (o.userData.ownedGeometry) o.geometry.dispose();
        if (o.userData.disposable) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      this.scene.remove(this.world);
      for (const g of this.toDispose) g.dispose();
      this.toDispose = [];
    }
    this.world = new T.Group();
    this.scene.add(this.world);
    this.sim = sim;
    this.effects = [];
    this.enemies = new Map();
    this.objects = new Map();
    this.bulletMeshes = [];
    const c = chapters[sim.ch];
    this.scene.background = new T.Color(c.sky);
    this.scene.fog = new T.Fog(c.sky, 65, 210);
    this.sky.material.uniforms.zenith.value.set(c.sky).multiplyScalar(0.75);
    this.sky.material.uniforms.horizon.value
      .set(c.sky)
      .lerp(new T.Color(c.sun), 0.45);
    this.sun.color.set(c.sun);
    this.water.material.uniforms.deep.value.set(c.sea);
    this.water.material.uniforms.light.value
      .set(c.color)
      .lerp(new T.Color(0xd4e9c8), 0.5);
    const land = surface(
        "grass" + sim.ch,
        new T.Color(c.color).lerp(new T.Color(0x8c9670), 0.5),
      ),
      cliff = surface(
        "eroded limestone" + sim.ch,
        new T.Color(0x9c9481).lerp(new T.Color(c.color), 0.15),
      ),
      leaf = surface(
        "leaf" + sim.ch,
        sim.ch === 2 ? 0xa89755 : sim.ch === 3 ? 0x786859 : 0x5e8066,
      ),
      flowers = mat("flower" + sim.ch, c.accent),
      statics = new T.Group();
    this.world.add(statics);
    leaf.vertexColors = true;
    cliff.vertexColors = true;
    let seed = 87 + sim.ch;
    const rnd = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let j = 0; j < sim.islands.length; j++) {
      const p = sim.islands[j],
        g = new T.Group();
      g.position.set(p.x, 0, p.z);
      statics.add(g);
      island(g, p.r, sim.ch * 17 + j, land, cliff);
      // Uneven flagstone paving, mortar joints and weathered edging.
      for (let x = -3; x <= 3; x++)
        for (let z = -3; z <= 3; z++) {
          if (x * x + z * z > 11) continue;
          const tile = rounded(
            g,
            x * 1.12,
            0.025,
            z * 1.12,
            1.06,
            0.09,
            1.06,
            stone,
            0.04,
          );
          tile.rotation.y = (rnd() - 0.5) * 0.055;
        }
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2,
          r = p.r * (0.96 + rnd() * 0.06);
        const rock = orb(
          g,
          Math.sin(a) * r,
          -0.55 - rnd(),
          Math.cos(a) * r,
          0.6 + rnd() * 0.9,
          cliff,
          1,
        );
        rock.scale.y *= 0.7;
        rock.rotation.y = a;
      }
      for (let k = 0; k < 27; k++) {
        const a = rnd() * Math.PI * 2,
          r = p.r * (0.67 + rnd() * 0.21),
          x = Math.sin(a) * r,
          z = Math.cos(a) * r;
        // Keep bridge mouths and landmarks open.
        if (Math.abs(x) < 3 || Math.abs(z) < 2) continue;
        if (k % 2 === 0) {
          const h = 3.7 + rnd() * 1.8;
          tree(g, x, z, h, k + j * 31, leaf);
          const shade = this.contact(4.8);
          shade.position.set(p.x + x + 0.5, 0.035, p.z + z + 0.5);
        } else {
          const rock = orb(g, x, 0.25, z, 0.3 + rnd() * 0.5, cliff, 0);
          rock.scale.y = 0.65;
        }
      }
      for (let k = 0; k < 65; k++) {
        const a = rnd() * Math.PI * 2,
          r = p.r * (0.55 + rnd() * 0.38),
          x = Math.sin(a) * r,
          z = Math.cos(a) * r;
        if (Math.abs(x) < 2.9) continue;
        for (let blade = 0; blade < 2; blade++) {
          const grass = box(
            g,
            x + blade * 0.15,
            0.2,
            z,
            0.035,
            0.4 + rnd() * 0.3,
            0.08,
            leaf,
          );
          grass.rotation.z = rnd() - 0.5;
        }
        if (k % 7 === 0) orb(g, x, 0.5, z, 0.1, flowers, 0);
      }
      if (j === 0) {
        arch(g, -4, -4, 0.85);
        arch(g, 5, -4, 0.85, true);
      }
      if (j === 4) {
        arch(g, -6, -2, 1.2);
        arch(g, 6, -2, 1.2, true);
      }
      if (j === 7) {
        arch(g, 0, -8, 1.5);
        for (const x of [-9, 9]) {
          cyl(g, x, 2.6, -5, 0.7, 5.2, stone);
          cyl(g, x, 5.3, -5, 1, 0.3, gold);
          orb(g, x, 6.2, -5, 0.65, glow, 0);
        }
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          box(
            g,
            Math.sin(a) * 9,
            0.14,
            Math.cos(a) * 9,
            0.85,
            0.28,
            1.8,
            stone,
          ).rotation.y = a;
        }
      }
      if (sim.ch === 1 || sim.ch === 5) {
        for (const s of [-1, 1]) {
          const a = new T.Group();
          a.position.set(s * (p.r - 3), 0, -2);
          g.add(a);
          box(a, 0, 2.3, 0, 0.8, 4.6, 0.8, stone);
          box(a, 0, 4.8, 0, 1.4, 0.3, 1.4, gold);
          cyl(a, 0, 5.1, 0, 0.7, 0.4, stone, 0.2, 4);
        }
      }
      if (sim.ch === 3) {
        for (let k = 0; k < 3; k++) {
          const x = 5 + k * 1.1;
          box(g, x, 1.4, -4, 0.7, 2.8, 0.7, dark);
          orb(g, x, 3, -4, 0.25, ember);
        }
      }
    }
    for (let i = 0; i < bridges.length; i++) {
      const [ai, bi] = bridges[i],
        a = sim.islands[ai],
        b = sim.islands[bi],
        dx = b.x - a.x,
        dz = b.z - a.z,
        len = Math.hypot(dx, dz),
        ang = Math.atan2(dx, dz),
        g = new T.Group();
      g.position.set(a.x, 0, a.z);
      g.rotation.y = ang;
      statics.add(g);
      const start = a.r - 1,
        end = len - b.r + 1;
      for (let d = start; d < end; d += 0.8) {
        if ((i === 3 || i === 7) && Math.abs(d - len * 0.5) < 1.4) continue;
        box(g, 0, -0.16, d, 4.4, 0.32, 0.72, i % 2 ? stone : dark);
        if (Math.floor(d / 0.8) % 4 === 0)
          for (const s of [-1, 1]) {
            cyl(g, s * 2, 0.7, d, 0.11, 1.4, gold);
            orb(g, s * 2, 1.45, d, 0.13, glow, 0);
          }
      }
      for (const s of [-1, 1]) {
        box(
          g,
          s * 2.12,
          0.32,
          (start + end) / 2,
          0.16,
          0.14,
          end - start,
          gold,
        );
      }
    }
    // Large distant silhouettes give each chapter a readable horizon.
    for (let i = 0; i < 11; i++) {
      const x = (i % 2 ? -1 : 1) * (58 + rnd() * 75),
        z = -20 - rnd() * 170,
        r = 8 + rnd() * 12;
      cyl(statics, x, -3, z, r * 0.6, 14, cliff, r, 7);
      cyl(statics, x, 4, z, r, 0.35, land, r, 12);
      for (let j = 0; j < 3; j++) {
        const h = 8 + rnd() * 18;
        cyl(statics, x + (j - 1) * 3, 4 + h / 2, z, 0.8, h, stone, 0.5, 6);
        cyl(statics, x + (j - 1) * 3, 4 + h, z, 1.2, 3, gold, 0, 6);
      }
    }
    for (const child of statics.children.slice())
      if (child.isGroup) this.merge(child);
    this.merge(statics);
    for (const o of sim.objects) {
      let g;
      if (o.type === "gate") {
        g = new T.Group();
        const r = ring(g, 0, 4, 0, 2.6, 0.06, glow);
        g.userData.gem = r;
      } else if (o.type === "camp") {
        g = new T.Group();
        cyl(g, 0, 0.2, 0, 1.5, 0.4, dark);
        for (let i = 0; i < 5; i++) {
          const flame = orb(
            g,
            Math.sin(i) * 0.35,
            0.6 + i * 0.15,
            Math.cos(i) * 0.3,
            0.3,
            glow,
          );
          g.userData.gem = flame;
        }
      } else g = beacon(o.type);
      g.position.set(o.x, 0, o.z);
      this.world.add(g);
      this.objects.set(o.id, g);
    }
    for (const e of sim.enemies) {
      const g = hero(true, e.type === "boss" || e.type === "warden", e.type);
      if (e.type === "warden") g.scale.setScalar(1.6);
      this.world.add(g);
      this.enemies.set(e.id, g);
      g.userData.contact = this.contact(e.type === "boss" ? 3 : 1.3);
      const warn = new T.Mesh(
        new T.RingGeometry(0.82, 1, 48),
        new T.MeshBasicMaterial({
          color: 0xff7c51,
          transparent: true,
          opacity: 0.6,
          side: T.DoubleSide,
          depthWrite: false,
        }),
      );
      warn.userData.disposable = true;
      warn.rotation.x = -Math.PI / 2;
      warn.position.y = 0.09;
      this.world.add(warn);
      g.userData.warning = warn;
    }
    // The chapter destination is a visible, original mechanical lighthouse.
    const last = sim.islands[7];
    this.lens = new T.Group();
    this.lens.position.set(last.x, 0, last.z - 11);
    this.world.add(this.lens);
    const towerHeight = sim.ch === 5 ? 22 : 13;
    cyl(this.lens, 0, 0.4, 0, 3.3, 0.8, dark, 3.1, 12);
    for (const x of [-2.7, 2.7])
      for (const z of [-2.7, 2.7]) {
        cyl(this.lens, x, towerHeight / 2, z, 0.3, towerHeight, stone, 0.17, 8);
        cyl(this.lens, x, towerHeight * 0.7, z, 0.46, 0.28, gold);
        orb(this.lens, x, towerHeight + 0.3, z, 0.26, glow, 0);
      }
    for (const y of [2, towerHeight * 0.6, towerHeight]) {
      cyl(this.lens, 0, y, 0, 3.4, 0.25, gold, 3.4, 12);
    }
    this.rotor = new T.Group();
    this.rotor.position.y = towerHeight + 3;
    this.lens.add(this.rotor);
    const lensCore = orb(this.rotor, 0, 0, 0, 1.2, glow, 2);
    lensCore.scale.y = 1.5;
    for (let i = 0; i < 3; i++) {
      const lensRing = ring(this.rotor, 0, 0, 0, 2 + i * 0.35, 0.06, gold);
      lensRing.rotation.set(i * 0.7, i * 0.8, 0);
    }
    this.iona = hero();
    this.heroContact = this.contact(1.3);
    this.world.add(this.iona);
    this.drone = kest();
    this.world.add(this.drone);
    const moteGeo = new T.BufferGeometry(),
      points = [];
    for (let i = 0; i < 150; i++)
      points.push((rnd() - 0.5) * 90, rnd() * 14, (rnd() - 0.5) * 130 - 30);
    moteGeo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    this.motes = new T.Points(
      moteGeo,
      new T.PointsMaterial({
        color: c.accent,
        size: 0.07,
        transparent: true,
        opacity: 0.8,
      }),
    );
    this.motes.userData.disposable = true;
    this.world.add(this.motes);
    this.target.set(0, 1, 18);
    this.camera.position.set(18, 12, 36);
    this.yaw = 0;
  }
  contact(size) {
    const m = new T.Mesh(this.contactGeometry, this.contactMaterial);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(size * 1.3, size, 1);
    this.world.add(m);
    return m;
  }
  merge(group) {
    group.updateMatrixWorld(true);
    const bins = new Map();
    group.traverse((o) => {
      if (o.isMesh) {
        const key = o.material.uuid;
        if (!bins.has(key))
          bins.set(key, { material: o.material, geometry: [] });
        const geo = (
          o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
        ).applyMatrix4(o.matrixWorld);
        if (!geo.attributes.uv)
          geo.setAttribute(
            "uv",
            new T.Float32BufferAttribute(
              new Float32Array(geo.attributes.position.count * 2),
              2,
            ),
          );
        if (!geo.attributes.color)
          geo.setAttribute(
            "color",
            new T.Float32BufferAttribute(
              new Float32Array(geo.attributes.position.count * 3).fill(1),
              3,
            ),
          );
        bins.get(key).geometry.push(geo);
        if (o.userData.transient) o.geometry.dispose();
      }
    });
    group.parent?.remove(group);
    for (const { material, geometry } of bins.values()) {
      const combined = mergeGeometries(geometry, false);
      for (const g of geometry) g.dispose();
      if (!combined) continue;
      const mesh = new T.Mesh(combined, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.world.add(mesh);
      this.toDispose.push(combined);
    }
  }
  burst(x, z, color = 0x8cffe4, n = 10) {
    for (let i = 0; i < n; i++) {
      const g = orb(
        this.world,
        x,
        0.8,
        z,
        0.055 + Math.random() * 0.08,
        mat("particle" + color, color, 0, 0.5, color),
      );
      this.effects.push({
        g,
        t: 0.4 + Math.random() * 0.4,
        dx: (Math.random() - 0.5) * 6,
        dy: 2 + Math.random() * 3,
        dz: (Math.random() - 0.5) * 6,
      });
    }
  }
  frame(dt, menu = false) {
    const sim = this.sim,
      p = sim.player,
      time = sim.time,
      now = performance.now() / 1000;
    this.sky.material.uniforms.time.value = now;
    this.water.material.uniforms.time.value = now;
    const dest = new T.Vector3(p.x, 1.5 + p.y, p.z);
    if (menu) {
      dest.set(0, 2, -12);
      this.yaw = 0.32 + Math.sin(now * 0.05) * 0.15;
      this.zoom = 25;
      this.pitch = 0.32;
    }
    this.target.lerp(dest, 1 - Math.exp(-dt * 8));
    const zoom = this.zoom * (this.camera.aspect < 0.85 ? 1.27 : 1);
    this.eye.set(
      this.target.x + Math.sin(this.yaw) * zoom,
      Math.max(this.target.y + 4, this.target.y + zoom * this.pitch),
      this.target.z + Math.cos(this.yaw) * zoom,
    );
    this.camera.position.lerp(this.eye, 1 - Math.exp(-dt * 7));
    if (this.hit > 0) {
      this.hit -= dt;
      this.camera.position.x += Math.sin(now * 65) * this.hit * 0.2;
    }
    this.camera.lookAt(this.target);
    this.sun.position.set(p.x - 30, 55, p.z + 20);
    this.sun.target.position.set(p.x, 0, p.z - 15);
    this.sun.target.updateMatrixWorld();
    this.iona.position.set(p.x, p.y + 0.05, p.z);
    this.iona.rotation.y = p.angle;
    this.heroContact.position.set(p.x, 0.095, p.z);
    this.heroContact.visible = p.y < 4;
    const attack =
      sim.time - sim.lastAttack < 0.32
        ? 1 - (sim.time - sim.lastAttack) / 0.32
        : 0;
    animateHero(this.iona, now, sim.moving || 0, attack, p.dash > 0);
    this.iona.visible = !(
      p.inv > 0 &&
      Math.floor(now * 16) % 2 === 0 &&
      p.dash <= 0
    );
    this.drone.position.set(
      sim.kest.x,
      2.5 + Math.sin(now * 2) * 0.15,
      sim.kest.z,
    );
    this.drone.rotation.y = Math.atan2(p.x - sim.kest.x, p.z - sim.kest.z);
    this.drone.userData.wingL.rotation.z = Math.sin(now * 12) * 0.17;
    this.drone.userData.wingR.rotation.z = -Math.sin(now * 12) * 0.17;
    for (const e of sim.enemies) {
      const g = this.enemies.get(e.id);
      g.visible = !e.dead && Math.hypot(e.x - p.x, e.z - p.z) < 32;
      g.position.set(e.x, 0, e.z);
      g.rotation.y = e.angle;
      g.userData.contact.position.set(e.x, 0.095, e.z);
      g.userData.contact.visible = g.visible;
      const w = g.userData.warning;
      w.visible = g.visible && e.mode === "wind";
      w.position.x = e.x;
      w.position.z = e.z;
      w.scale.setScalar(e.type === "boss" || e.type === "warden" ? 5 : 2.5);
      animateHero(
        g,
        now,
        e.mode === "idle" ? 0.4 : 0,
        e.mode === "recover" ? 0.5 : 0,
      );
      g.scale.y =
        (e.type === "boss" ? 2.3 : e.type === "warden" ? 1.6 : 1) *
        (e.flash > 0 ? 0.9 : 1);
    }
    for (const o of sim.objects) {
      const g = this.objects.get(o.id);
      g.visible =
        o.type === "node" || o.type === "camp" || o.type === "gate" || !o.done;
      if (o.type === "node") g.scale.setScalar(o.done ? 0.7 : 1);
      if (o.type === "gate") {
        g.visible = sim.ready;
        g.rotation.y = Math.sin(now) * 0.1;
      }
      const gem = g.userData.gem;
      if (gem && o.type !== "gate" && o.type !== "camp") {
        gem.rotation.y = now * 0.8;
        gem.position.y = 1.85 + Math.sin(now * 2 + o.x) * 0.12;
      }
    }
    while (this.bulletMeshes.length < sim.bullets.length)
      this.bulletMeshes.push(orb(this.world, 0, 0, 0, 0.2, ember));
    this.bulletMeshes.forEach((g, i) => {
      const b = sim.bullets[i];
      g.visible = !!b;
      if (b) g.position.set(b.x, b.y, b.z);
    });
    for (const e of this.effects) {
      e.t -= dt;
      e.g.position.x += e.dx * dt;
      e.g.position.y += e.dy * dt;
      e.g.position.z += e.dz * dt;
      e.dy -= 8 * dt;
      e.g.scale.multiplyScalar(0.96);
      if (e.t <= 0) {
        this.world.remove(e.g);
        if (e.g.userData.disposable) {
          e.g.geometry.dispose();
          e.g.material.dispose();
        }
      }
    }
    this.effects = this.effects.filter((e) => e.t > 0);
    if (p.dash > 0 && Math.random() < 0.6) this.burst(p.x, p.z, 0x66dedc, 1);
    for (const a of sim.pulses) {
      if (!a.mesh) {
        a.mesh = new T.Mesh(
          new T.RingGeometry(0.94, 1, 48),
          new T.MeshBasicMaterial({
            color: 0xa8fff0,
            transparent: true,
            opacity: 0.6,
            side: T.DoubleSide,
          }),
        );
        a.mesh.userData.disposable = true;
        a.mesh.rotation.x = -Math.PI / 2;
        a.mesh.position.set(a.x, 0.2, a.z);
        this.world.add(a.mesh);
        this.effects.push({ g: a.mesh, t: 0.7, dx: 0, dy: 0, dz: 0 });
      }
      a.mesh.scale.setScalar(Math.max(0.1, (a.t / 0.65) * 8));
    }
    this.rotor.rotation.y = now * 0.18;
    this.rotor.rotation.z = Math.sin(now * 0.2) * 0.15;
    this.motes.rotation.y = Math.sin(now * 0.05) * 0.03;
    this.renderer.render(this.scene, this.camera);
  }
}
