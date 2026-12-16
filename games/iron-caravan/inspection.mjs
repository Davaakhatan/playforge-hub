import * as T from "three";

// Reuse the live skeleton and clothing. Restore its original transform before play.
export function inspection({ renderer, root, pose, open, menu, overlay }) {
  const studio = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1, 0.02, 24);
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      vertexShader:
        "varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,1.,1.);}",
      fragmentShader: `varying vec2 coord;
      void main(){
        float halo=1.-smoothstep(.02,.78,length((coord-.5)*vec2(1.2,1.)));
        vec3 color=mix(vec3(.23,.178,.147),vec3(.71,.6,.5),halo);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -1;
  studio.add(backdrop);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.45, 0.87),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 coord;void main(){gl_FragColor=vec4(.16,.09,.07,.64*exp(-19.*dot(coord-.5,coord-.5)));}",
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.01;
  studio.add(shadow);
  const key = new T.DirectionalLight(0xfff2e6, 2.5);
  const edge = new T.DirectionalLight(0xffe3c9, 3);
  key.position.set(3, 4, -4);
  edge.position.set(-2, 2, 2);
  studio.add(key, edge, new T.HemisphereLight(0xeaf4ff, 0xffece2, 1.5));
  const home = root.parent,
    position = root.position.clone(),
    rotation = root.rotation.clone();
  const [back, turn, detail] = overlay.querySelectorAll("button");
  let angle = 0,
    zoom = 0,
    frame,
    last = 0;
  const views = [
    [0.86, 4.15],
    [1.645, 0.923],
    [0.98, 1.88],
    [0.36, 1.6],
  ];
  const names = ["Face", "Equipment", "Boots", "Full body"];
  function draw(t) {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    pose(t / 1000, dt, 0, 0, false);
    root.rotation.y = angle;
    const [h, d] = views[zoom];
    cam.aspect = innerWidth / innerHeight;
    cam.position.set(0, h, -d * Math.max(1, 0.68 / cam.aspect));
    cam.lookAt(0, h, 0);
    cam.updateProjectionMatrix();
    renderer.render(studio, cam);
    frame = requestAnimationFrame(draw);
  }
  open.onclick = () => {
    menu.hidden = true;
    overlay.hidden = false;
    studio.add(root);
    root.position.set(0, 0, 0);
    frame = requestAnimationFrame(draw);
  };
  turn.onclick = () => (angle += Math.PI / 2);
  detail.onclick = () => {
    zoom = (zoom + 1) % views.length;
    detail.textContent = names[zoom];
  };
  overlay.onpointerdown = (e) => {
    if (e.target === overlay) overlay.setPointerCapture(e.pointerId);
  };
  overlay.onpointermove = (e) => {
    if (overlay.hasPointerCapture(e.pointerId)) angle += e.movementX * 0.012;
  };
  back.onclick = () => {
    cancelAnimationFrame(frame);
    home.add(root);
    root.position.copy(position);
    root.rotation.copy(rotation);
    overlay.hidden = true;
    menu.hidden = false;
  };
}
