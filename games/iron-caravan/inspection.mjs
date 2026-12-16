import * as T from "three";

// Reuse the live skeleton and clothing. Restore its original transform before play.
export function inspection({ renderer, root, pose, open, menu, overlay }) {
  const studio = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1, 0.02, 24);
  studio.background = new T.Color(0x827467);
  const key = new T.DirectionalLight(0xffe1bd, 3.4);
  const edge = new T.DirectionalLight(0xffd197, 4);
  key.position.set(3, 4, -4);
  edge.position.set(-2, 2, 2);
  studio.add(key, edge, new T.HemisphereLight(0xeaf4ff, 0xebbf9d, 1.82));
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
    [1.636, 1.11],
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
