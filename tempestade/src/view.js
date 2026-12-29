import { arenaView } from "./arenaView.js";
import { expand } from "./archipelago.js";
import { softwareRenderer } from "./software.js";
import * as T from "three";
import { actors, heroes, visible, objective } from "./game.js";
import { island, person, group, bake, box, gem, cone } from "./models.js";

function prop(scene, id, a) {
  if (a.color) return person(scene, a, true).g;
  const g = group(scene);
  if (a.enemy) {
    const col =
      { dryad: 0x21844c, frost: 0x1763ce, eclipse: 0x331345, mist: 0x6047c5 }[
        id
      ] ?? 0x341e59;
    if (id === "eclipse" || id === "frost")
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++)
          cone(
            g,
            id === "frost" ? 0xa1f7ff : 0xe02768,
            side * (0.65 + 0.19 * i),
            1.08 + i * 0.18,
            0,
            0.22,
            1,
            0.04,
            5,
          ).rotation.z = -side * 0.8;
      }
    if (id === "dryad")
      for (let i = -1; i < 2; i++) gem(g, 0xf2637e, i * 0.31, 1.63, 0.05, 0.25);

    gem(g, col, 0, 0.79, 0, 0.76, 1.1);
    for (const i of [-1, 1]) {
      cone(g, 0xffab59, i * 0.46, 1.48, 0, 0.2, 0.67).rotation.z = -i * 0.5;
      box(g, 0xff5685, i * 0.24, 0.94, 0.64, 0.24, 0.1, 0.1).rotation.z =
        i * 0.38;
      gem(g, col, i * 0.66, 0.6, 0, 0.23, 1.5);
    }
    if (["warden", "eclipse"].includes(id)) g.scale.setScalar(1.35);
  } else if (id === "chest") {
    box(g, 0x943e25, 0, 0.42, 0, 1.12, 0.8, 0.75);
    for (const i of [-1, 1])
      box(g, 0xffc83c, i * 0.39, 0.43, 0, 0.14, 0.85, 0.78);
    box(g, 0xffc83c, 0, 0.4, 0.41, 0.2, 0.23, 0.1);
  } else if (id !== "light" && id !== "gate") {
    const flower = id.startsWith("bloom");
    if (flower)
      for (let i = 0; i < 6; i++)
        gem(
          g,
          0xf8c5ff,
          0.24 * Math.cos(i * 1.047),
          0.51,
          0.24 * Math.sin(i * 1.047),
          0.21,
          0.58,
        );
    gem(
      g,
      id === "seed" ? 0xffc625 : flower ? 0xa033fc : 0x22bffa,
      0,
      flower ? 0.65 : 1.15,
      0,
      flower ? 0.2 : 0.31,
      1.8,
    );
  } else return g;
  return bake(g);
}

export function makeView(canvas, onAction) {
  const context = canvas.getContext("webgl2", {
    antialias: true,
    alpha: false,
  });
  const renderer = context
    ? new T.WebGLRenderer({ canvas, context })
    : softwareRenderer(canvas);
  canvas.dataset.renderer = context ? "webgl2" : "software";
  if (context) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
  }
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-10, 10, 8, -8, 0.1, 120);
  scene.background = new T.Color(0x69d9e5);
  scene.add(new T.HemisphereLight(0xfff8ec, 0xc5b5ed, 1.77));
  const sun = new T.DirectionalLight(0xffe3b1, 2.05);
  sun.position.set(-9, 17, 7);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -15,
    right: 15,
    top: 15,
    bottom: -15,
    near: 1,
    far: 48,
  });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.028;
  sun.shadow.bias = -0.0005;
  scene.add(sun, sun.target);
  const ocean = new T.Mesh(
    new T.PlaneGeometry(150, 150),
    new T.MeshBasicMaterial({ color: 0x137ea6 }),
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -1.8;
  scene.add(ocean);
  const tide = group(scene);
  for (let i = 0; i < 4; i++)
    cone(
      tide,
      [0x8ff5e6, 0x55e2db, 0x31c6d1, 0x29acca][i],
      0,
      -1.59 - 0.05 * i,
      0,
      11 + i * 1.1,
      0.055,
      11 + i * 1.1,
      64,
    );
  bake(tide);
  const waves = group(scene);
  for (let i = 1; i < 340; i++) {
    const a = i * 4.17,
      r = 11 + (i % 17);
    box(
      waves,
      i % 4 ? 0x70cee2 : 0xb8fff7,
      r * Math.cos(a),
      -1.41,
      r * Math.sin(a),
      0.15 + (i % 6) * 0.13,
      0.028,
      0.06,
    );
  }
  bake(waves);
  const aurora = expand(scene);
  const blades = island(scene);
  const blade = group(scene),
    shield = group(scene);
  cone(blade, 0x9effff, 0, 0.28, 0, 0.099, 1.24, 0.071, 5);
  cone(blade, 0xffda5a, 0, 0.98, 0, 0.12, 0.22);
  box(blade, 0xff9c2f, 0, -0.18, 0, 0.54, 0.09, 0.1);
  bake(blade);
  gem(shield, 0xffb741, 0, 0, 0, 0.33, 1.33);
  gem(shield, 0x319ccc, 0, 0, 0.11, 0.29, 1.29);
  bake(shield);
  const players = heroes.map((h) => person(scene, h));
  const targets = {};
  for (const [id, a] of Object.entries(actors)) {
    const model = prop(scene, id, a);
    model.position.set(a.x, 0, a.z);
    model.rotation.y = 0.51;
    const button = document.createElement("button");
    button.className = "tag";
    button.textContent = a.name;
    button.dataset.id = id;
    button.onclick = () => onAction(id);
    document.querySelector("#labels").append(button);
    targets[id] = { model, button };
  }
  const halo = new T.Mesh(
    new T.RingGeometry(0.51, 0.57, 36),
    new T.MeshBasicMaterial({ color: 0xfffc98, depthTest: false }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.renderOrder = 10;
  scene.add(halo);
  const beacon = new T.Mesh(
    new T.CylinderGeometry(0.05, 0.48, 12, 12),
    new T.MeshBasicMaterial({
      color: 0xfff695,
      transparent: true,
      opacity: 0.66,
    }),
  );
  beacon.position.set(0, 10.6, -7.8);
  scene.add(beacon);
  const motes = group(scene);
  for (let i = 0; i < 78; i++)
    gem(
      motes,
      0xffff76,
      Math.sin(i * 8.7) * (i % 9),
      0.3 + (i % 8) * 0.29,
      Math.cos(i * 8.7) * (i % 9),
      0.033,
    );
  bake(motes);
  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function ground(e) {
    ray.setFromCamera(
      new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      ),
      camera,
    );
    return ray.ray.intersectPlane(plane, new T.Vector3());
  }
  let zoom = 1,
    angle = 0.59;
  function resize() {
    renderer.setPixelRatio(Math.min(1.65, devicePixelRatio));
    renderer.setSize(innerWidth, innerHeight, false);
  }
  resize();
  window.addEventListener("resize", resize);
  const focus = new T.Vector3();
  const projected = new T.Vector3();
  function frame(s, menu, time, walking, yaw) {
    const aspect = innerWidth / innerHeight;
    const half = menu
      ? aspect < 0.9
        ? Math.max(11, 9 / aspect)
        : Math.max(12.4, 17.2 / aspect)
      : Math.max(7.15, 5.5 / aspect) * zoom;
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
    const a = menu ? 0.72 : angle;
    if (menu) {
      const offset = aspect > 1.05 ? -half * aspect * 0.32 : 0;
      focus.set(
        Math.cos(a) * offset,
        aspect > 1.05 ? 0.55 : -half * 0.51,
        -Math.sin(a) * offset,
      );
    } else focus.set(s.x, 0.6, s.z);
    camera.position
      .set(Math.sin(a) * 30, menu ? 21 : 26, Math.cos(a) * 30)
      .add(focus);
    sun.target.position.set(menu ? 0 : s.x, 0, 0);
    sun.position.x = sun.target.position.x - 9;
    camera.lookAt(focus);
    camera.updateMatrixWorld();
    aurora.visible = s.stage < 15;
    aurora.rotation.y = time;
    blade.visible = !!s.weapon;
    shield.visible = !!s.armor;
    blade.position.set(s.x + 0.54, 0.78, s.z + 0.26);
    blade.rotation.z = -0.37;
    shield.position.set(s.x - 0.4, 0.83, s.z + 0.27);
    blades.rotation.z = -time * 0.39;
    waves.position.x = Math.sin(time) * 0.28;
    motes.rotation.y = time * 0.045;
    motes.position.y = Math.sin(time * 1.52) * 0.18;
    halo.position.set(s.x, 0.105, s.z);
    halo.visible = !menu;
    beacon.visible = s.stage >= 8;
    players.forEach(({ g, body, legs }, index) => {
      g.visible = index === s.hero;
      if (!g.visible) return;
      g.position.set(s.x, 0.08, s.z);
      g.rotation.y = yaw;
      body.position.y = walking
        ? Math.abs(Math.sin(time * 11)) * 0.095
        : Math.sin(time * 3) * 0.025;
      legs.forEach(
        (l, j) =>
          (l.rotation.x = walking
            ? Math.sin(time * 11 + j * Math.PI) * 0.64
            : 0),
      );
    });
    const goal = objective(s)[0];
    for (const [id, { model, button }] of Object.entries(targets)) {
      const obj = actors[id];
      model.visible = visible(s, id);
      if (obj.enemy || id.startsWith("bloom") || id === "well")
        model.position.y = 0.1 + 0.1 * Math.sin(time * 3 + obj.x);
      const hide = menu || !model.visible || (id === "light" && s.stage < 7);
      button.hidden = hide;
      if (hide) continue;
      projected
        .set(
          obj.x,
          obj.color ? 2.6 : obj.enemy ? 2.55 : id === "light" ? 2.4 : 1.55,
          obj.z,
        )
        .project(camera);
      const px = ((1 + projected.x) * innerWidth) / 2,
        py = ((1 - projected.y) * innerHeight) / 2;
      const top = innerWidth < 801 && innerHeight > 520 ? 155 : 112;
      if (
        px < 44 ||
        px > innerWidth - 44 ||
        py < 36 ||
        py > innerHeight - 67 ||
        (py < top && Math.abs(px - innerWidth / 2) < 174)
      ) {
        button.hidden = true;
        continue;
      }
      button.classList.toggle("goal", id === goal);
      button.style.transform =
        "translate(-50%,-100%) translate(" +
        Math.round(((1 + projected.x) * innerWidth) / 2) +
        "px," +
        Math.round(((1 - projected.y) * innerHeight) / 2) +
        "px)";
    }
    renderer.render(scene, camera);
  }
  return {
    frame,
    arena: arenaView(renderer, prop),
    ground,
    rotate: () => (angle += Math.PI / 2),
    angle: () => angle,
    zoom: () => (zoom = zoom === 1 ? 1.55 : zoom > 1 ? 0.78 : 1),
  };
}
