import * as T from "three";
import { heroes, actors } from "./game.js";
import { group, gem, cone, box, bake, person } from "./models.js";
import { order } from "./arena.js";
export function arenaView(renderer, prop) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-9, 9, 6, -6, 0.1, 100);
  cam.position.set(0, 22, 14);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  const light = new T.DirectionalLight(0xffe7ce, 2.15);
  light.position.set(-7, 14, 4);
  scene.add(light, new T.HemisphereLight(0xdefaff, 0x9886fa, 1.8));
  scene.background = new T.Color(0x10102d);
  const ground = group(scene);
  box(ground, 0x12112e, 0, -6, 0, 90, 1, 90);
  const gold = 0xf7b853,
    teal = 0x52fff3;
  for (const [i, r] of [
    6, 5.83, 5.73, 5.42, 5.35, 4.6, 4.56, 2.1, 2, 0.88, 0.77,
  ].entries())
    cone(
      ground,
      [
        0x422965,
        gold,
        0x191f45,
        teal,
        0x263867,
        0x57669b,
        0x2c3867,
        gold,
        0x192549,
        teal,
        0x424e86,
      ][i],
      0,
      -0.52 + 0.009 * i,
      0,
      r,
      0.9,
      r,
      32,
    );
  for (let i = 0; i < 24; i++) {
    const u = Math.sin((i * Math.PI) / 12),
      v = Math.cos((i * Math.PI) / 12);
    const pillar = group(ground, 6.36 * u, 0, 6.36 * v);
    const h = i % 3 === 0 ? 1.55 : 0.62;
    cone(pillar, 0x513d76, 0, -1, 0, 0.26, h * 2 + 1, 0.48, 5);
    cone(pillar, gold, 0, h - 0.5, 0, 0.49, 0.11, 0.49, 5);
    gem(pillar, i % 3 ? 0xb374ff : teal, 0, h, 0, 0.26, 1.85);
    box(ground, gold, u * 4.96, 0.01, v * 4.96, 0.11, 0.06, 0.44).rotation.y =
      (i * Math.PI) / 12;
    box(
      ground,
      0x53639e,
      u * 3.33,
      0.006,
      v * 3.33,
      0.036,
      0.036,
      2.4,
    ).rotation.y = (i * Math.PI) / 12;
  }
  for (let i = 0; i < 250; i++)
    gem(
      ground,
      i % 4 ? 0x7855b2 : teal,
      Math.sin(i * 9) * 21,
      -3,
      Math.cos(i * 8) * 16,
      0.025 + (i % 5) * 0.011,
    );
  bake(ground);
  const party = heroes.map((h) => person(scene, h)),
    foes = order.map((id) => prop(scene, id, actors[id]));
  const stone = gem(scene, teal, 0, 0, 0, 0.33, 1.7);
  function ring(color, width = 0.085) {
    const mesh = new T.Mesh(
      new T.RingGeometry(1 - width, 1, 48),
      new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
    );
    mesh.rotation.x = -Math.PI / 2;
    scene.add(mesh);
    return mesh;
  }
  const mark = ring(teal),
    shock = ring(0xffef94, 0.038),
    danger = ring(0xff3162),
    traps = [],
    shots = [];
  function place(m, p, y, r) {
    m.position.set(p.x, y, p.z);
    m.scale.setScalar(r);
  }
  return (a) => {
    const aspect = innerWidth / innerHeight,
      h = Math.max(6.55, 6.27 / aspect);
    Object.assign(cam, {
      left: -h * aspect,
      right: h * aspect,
      top: h,
      bottom: -h,
    });
    cam.updateProjectionMatrix();
    party.forEach(({ g }, i) => (g.visible = i === a.hero));
    foes.forEach((m, i) => (m.visible = i === a.rank));
    const f = a.foe,
      b = foes[a.rank],
      p = party[a.hero];
    place(b, f, 0.16 + Math.sin(a.t * 4) * 0.15, a.hit ? 1.34 : 1.17);
    b.rotation.y = Math.atan2(a.x - f.x, a.z - f.z);
    place(p.g, a, a.dash ? 0.32 : 0, 0.94);
    p.g.rotation.y = Math.atan2(f.x - a.x, f.z - a.z);
    p.legs.forEach(
      (leg, i) =>
        (leg.rotation.x = a.moving
          ? Math.sin(a.t * 18 + i * Math.PI) * 0.58
          : 0),
    );
    place(mark, a, 0.08, a.safe ? 0.94 : 0.58);
    mark.material.color.setHex(a.flash ? 0xff3466 : a.safe ? 0xffff99 : teal);
    place(danger, f, 0.075, 0.93);
    shock.visible = !!a.blast;
    place(shock, a, 0.16, (0.45 - a.blast) * 23);
    stone.visible = !a.collect;
    stone.position.set(
      a.crystal.x,
      0.66 + 0.16 * Math.sin(a.t * 4),
      a.crystal.z,
    );
    stone.rotation.y = a.t * 3;
    for (const m of [...traps, ...shots]) m.visible = false;
    a.traps.forEach((o, i) => {
      const m = (traps[i] ??= ring(0xff2752, 0.32));
      m.visible = true;
      place(m, o, 0.1, 1.32);
      m.material.color.setHex(o.time < 0.27 ? 0xffb134 : 0xff2655);
    });
    a.shots.forEach((o, i) => {
      if (!shots[i]) {
        const g = group(scene);
        gem(g, 0xff294f, 0, 0, 0, 0.26);
        gem(g, 0xffdd83, 0, 0.19, 0.08, 0.12);
        gem(g, teal, 0, 0, 0, 0.18);
        shots.push(g);
      }
      const m = shots[i];
      m.visible = true;
      m.children.forEach((c, j) => (c.visible = (j === 2) === !!o.friend));
      place(m, o, 0.41, 1);
    });
    renderer.render(scene, cam);
  };
}
