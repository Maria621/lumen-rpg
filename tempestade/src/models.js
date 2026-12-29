import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { solids } from "./path.js";

const gold = 0xffbc42,
  wood = 0x8f4a32,
  cream = 0xffe0aa,
  dark = 0x352236,
  roof = 0xce4433;
const shared = new T.MeshStandardMaterial({
  vertexColors: true,
  flatShading: true,
  roughness: 0.95,
});
let seed = 713;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function part(g, geo, color, x, y, z) {
  const m = new T.Mesh(geo, shared);
  const rgb = new T.Color(color);
  const a = new Float32Array(geo.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) rgb.toArray(a, i);
  geo.setAttribute("color", new T.BufferAttribute(a, 3));
  m.position.set(x, y, z);
  g.add(m);
  return m;
}
export function box(g, c, x, y, z, w, h, d) {
  return part(g, new T.BoxGeometry(w, h, d), c, x, y, z);
}
export function cone(g, c, x, y, z, r, h, top = 0, n = 10) {
  return part(g, new T.CylinderGeometry(top, r, h, n), c, x, y, z);
}
export function gem(g, c, x, y, z, r, sy = 1) {
  const m = part(g, new T.DodecahedronGeometry(r), c, x, y, z);
  m.scale.y = sy;
  return m;
}
// Bake local transforms and batch static meshes to keep draw calls low.
export function bake(g) {
  g.updateWorldMatrix(true, true);
  const inverse = g.matrixWorld.clone().invert();
  const parts = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
    parts.push(geo);
  });
  g.clear();
  const mesh = new T.Mesh(mergeGeometries(parts), shared);
  mesh.castShadow = mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}
function tree(g, x, z, k) {
  const t = group(g, x, 0, z);
  t.scale.setScalar(k);
  cone(t, wood, 0, 0.75, 0, 0.21, 1.5, 0.14, 7);
  if (rand() < 0.55) {
    for (let j = 0; j < 3; j++)
      cone(
        t,
        [0x145748, 0x18815a, 0x54ac58][j],
        0,
        1.24 + j * 0.68,
        0,
        1.03 - j * 0.16,
        1.64,
        0,
        8,
      );
  } else {
    const tint =
      rand() > 0.4
        ? [0x568d35, 0x83b942, 0xa3ca48]
        : [0xd85921, 0xf48f21, 0xffb53a];
    gem(t, tint[0], 0, 1.65, 0, 1.05);
    gem(t, tint[1], -0.4, 2.18, 0.1, 0.86);
    gem(t, tint[2], 0.42, 2.28, 0, 0.85);
  }
}
function cottage(g) {
  const t = group(g, -6, 0, -1);
  t.rotation.y = 0.72;
  box(t, cream, 0, 1, 0, 3, 2, 2.6);
  for (const side of [-1, 1]) {
    box(t, roof, side * 0.92, 2.6, 0, 2.38, 0.25, 3.25).rotation.z =
      -side * 0.67;
    for (let j = 0; j < 6; j++)
      box(
        t,
        j % 2 ? 0xd94938 : 0xe97436,
        side * (0.15 + j * 0.31),
        3.24 - j * 0.246,
        0,
        0.46,
        0.12,
        3.38,
      ).rotation.z = -side * 0.58;
    box(t, wood, side * 1.43, 1, 1.31, 0.16, 2.2, 0.13);
    box(t, wood, side * 0.98, 1.23, 1.34, 0.63, 0.8, 0.1);
    box(t, gold, side * 0.98, 1.23, 1.41, 0.48, 0.65, 0.06);
    box(t, wood, side * 0.98, 1.23, 1.45, 0.05, 0.65, 0.04);
    box(t, wood, side * 0.98, 1.24, 1.45, 0.5, 0.05, 0.05);
    box(t, wood, side * 1.51, 1, 0, 0.1, 2, 0.14);
  }
  cone(t, cream, 0, 2.22, 0, 1.13, 2.58, 1.13, 3).rotation.x = -Math.PI / 2;
  box(t, wood, 0, 2, 1.32, 3.16, 0.18, 0.18);
  box(t, wood, 0, 0.79, 1.36, 0.92, 1.58, 0.16);
  for (let j = -2; j <= 2; j++)
    box(t, 0x217272, j * 0.14, 0.75, 1.46, 0.125, 1.44, 0.07);
  gem(t, gold, 0.25, 0.7, 1.55, 0.09);
  box(t, 0x97543e, 1, 3, -0.64, 0.46, 1.8, 0.52);
  box(t, cream, 1, 3.94, -0.64, 0.58, 0.22, 0.64);
}
function tower(g, x, z, mill) {
  const t = group(g, x, 0, z);
  cone(t, cream, 0, 2, 0, 1.25, 4, 0.82, 12);
  for (const y of [0.24, 2.2, 3.76]) {
    const r = 1.29 - y * 0.106;
    cone(t, mill ? wood : roof, 0, y, 0, r, mill ? 0.16 : 0.58, r - 0.05, 12);
  }
  cone(t, wood, 0, 4, 0, 1.16, 0.22, 1.16, 12);
  box(t, wood, 0, 0.76, 1.15, 0.75, 1.5, 0.2);
  if (mill) {
    cone(t, 0x186575, 0, 4.76, 0, 1.27, 1.5, 0, 12);
    return;
  }
  cone(t, 0xffbf35, 0, 4.67, 0, 0.72, 1.2, 0.72, 12);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    box(
      t,
      dark,
      0.74 * Math.cos(a),
      4.66,
      0.74 * Math.sin(a),
      0.09,
      1.25,
      0.09,
    );
  }
  cone(t, 0x2e4165, 0, 5.78, 0, 1.16, 1.13, 0, 12);
  gem(t, gold, 0, 6.42, 0, 0.19, 1.6);
}
export function island(scene) {
  const g = group(scene);
  cone(g, 0x62445a, 0, -1.28, 0, 9.9, 1.82, 10.1, 48);
  cone(g, 0x83bd4d, 0, -0.21, 0, 10.24, 0.42, 10, 48);
  for (let i = 0; i < 100; i++) {
    const a = i * 0.06283,
      r = 9.98 + rand() * 0.32;
    const x = r * Math.cos(a),
      z = r * Math.sin(a);
    cone(
      g,
      [0x86615d, 0xaa7960, 0x825768][i % 3],
      x,
      -1.06,
      z,
      0.6,
      1.68,
      0.5,
      7,
    );
    gem(g, 0x74a945, x, -0.24, z, 0.59, 0.53);
    if (i % 3 === 0)
      gem(g, 0x59536b, x * 1.12, -1.62, z * 1.12, 0.4 + rand() * 0.55);
  }
  for (const [x, z] of solids.slice(4)) tree(g, x, z, 0.85 + rand() * 0.45);
  for (let j = 0; j < 20; j++) {
    const a = j * 0.32;
    if (Math.sin(a) < -0.36 && Math.abs(Math.cos(a)) > 0.19)
      tree(g, 9.6 * Math.cos(a), 9.6 * Math.sin(a), 0.75 + rand() * 0.5);
  }
  for (const [x, z] of [
    [-5, 1],
    [4, -1],
    [0, -7],
    [0, 8],
    [7, 2],
    [-5, 4],
  ]) {
    const len = Math.hypot(x, z);
    for (let i = 0; i < len * 2; i++) {
      const t = i / len / 2;
      cone(
        g,
        i % 2 ? 0xe7bc76 : 0xe8c381,
        x * t,
        0.013,
        z * t,
        0.79,
        0.038,
        0.79,
        10,
      );
      for (let j = 0; j < 2; j++)
        gem(
          g,
          0xffdd9d,
          x * t + rand() - 0.5,
          0.053,
          z * t + rand() - 0.5,
          0.11 + rand() * 0.14,
          0.18,
        );
    }
  }
  for (let i = 0; i < 540; i++) {
    const a = rand() * 6.28,
      r = 1 + rand() * 8.8,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r;
    if (Math.abs(x) < 0.88 || Math.abs(z + x * 0.18) < 0.92) continue;
    if (i % 8 === 0) {
      gem(g, 0x579b43, x, 0.16, z, 0.35, 0.81);
      continue;
    }
    const k = 0.13 + rand() * 0.27;
    cone(
      g,
      i % 2 ? 0x4d9c49 : 0xbadb54,
      x,
      k / 2,
      z,
      0.088,
      k,
      0,
      4,
    ).rotation.z = rand() - 0.5;
    if (i % 3 === 0)
      gem(g, [0xffb923, 0xff6692, 0xfffbd1][(i % 5) % 3], x, k, z, 0.095);
  }
  for (const [x, z] of [
    [-6, 5.65],
    [3, 6],
    [-6, -4.7],
    [2.5, -4],
  ]) {
    for (let j = 0; j < 4; j++)
      box(g, wood, x + j * 0.72, 0.42, z, 0.13, 0.84, 0.13);
    for (const y of [0.28, 0.64])
      box(g, 0xbc7b43, x + 1.08, y, z, 2.43, 0.13, 0.1);
  }
  cottage(g);
  tower(g, 0, -7.8, false);
  tower(g, 6, -3, true);
  cone(g, 0x637284, 0, 0.22, 0, 1, 0.41, 1, 10);
  cone(g, 0x69e5ff, 0, 0.46, 0, 0.86, 0.1, 0.86, 10);
  for (let j = 0; j < 10; j++)
    gem(
      g,
      0xc8bfa7,
      Math.sin(j * 0.628) * 0.98,
      0.46,
      Math.cos(j * 0.628) * 0.98,
      0.21,
    );
  bake(g);
  const blades = group(scene, 6, 3.6, -1.67);
  for (let j = 0; j < 4; j++) {
    const arm = group(blades);
    arm.rotation.z = j * 1.571;
    box(arm, wood, 0, 1, 0, 0.12, 2.28, 0.14);
    box(arm, cream, 0.24, 1.38, 0, 0.43, 1.51, 0.08);
    box(arm, roof, 0.24, 1.98, 0.05, 0.43, 0.14, 0.04);
  }
  gem(blades, gold, 0, 0, 0.12, 0.28);
  bake(blades);
  return blades;
}
export function person(parent, style, npc = false) {
  const g = group(parent),
    body = group(g);
  const skin = style.skin ?? 0xf2a56f,
    hair = style.hair ?? 0x542634;
  cone(body, style.color, 0, 0.59, 0, 0.36, 0.66, 0.22, 9);
  cone(body, wood, 0, 0.54, 0, 0.33, 0.1, 0.32);
  box(body, gold, 0, 0.54, 0.31, 0.14, 0.11, 0.06);
  gem(body, skin, 0, 1.18, 0, 0.43, 1.05);
  gem(body, hair, 0, 1.38, -0.07, 0.48, 0.9);
  for (const side of [-1, 1]) {
    gem(body, hair, side * 0.34, 1.26, 0.06, 0.15, 1.6);
    gem(body, dark, side * 0.15, 1.18, 0.382, 0.053, 1.4);
    gem(body, 0xff8664, side * 0.24, 1.08, 0.3, 0.058, 0.6);
    gem(body, style.color, side * 0.315, 0.73, 0, 0.158, 1.3);
    gem(body, skin, side * 0.34, 0.56, 0.07, 0.119);
  }
  cone(body, gold, 0, 0.91, 0, 0.34, 0.12, 0.32);
  if (npc) {
    cone(body, style.color, 0, 1.68, 0, 0.59, 0.14, 0.56);
    cone(body, style.color, 0, 1.92, 0, 0.42, 0.55, 0.07);
    gem(body, gold, 0, 2.22, 0, 0.097);
  } else {
    box(body, wood, 0, 0.72, -0.29, 0.45, 0.48, 0.24);
    cone(body, style.color, 0, 1.55, 0, 0.49, 0.11, 0.48);
    gem(body, gold, 0, 1.56, 0.47, 0.108, 1.25);
    box(body, 0xf7eac2, 0.43, 0.93, 0.1, 0.065, 0.88, 0.065).rotation.z = -0.18;
    gem(body, 0x6cfafa, 0.51, 1.45, 0.1, 0.134, 1.45);
  }
  bake(body);
  const legs = [-1, 1].map((side) => {
    const leg = group(g, side * 0.155, 0.35, 0);
    box(leg, dark, 0, -0.16, 0.035, 0.21, 0.33, 0.28);
    box(leg, wood, 0, -0.24, 0.048, 0.225, 0.14, 0.32);
    return bake(leg);
  });
  return { g, body, legs };
}
