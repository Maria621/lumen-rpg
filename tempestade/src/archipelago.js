import { group, gem, box, cone, bake } from "./models.js";
const tau = Math.PI * 2;
function bridge(g, side) {
  for (let i = 0; i < 17; i++) {
    const x = side * (9.36 + i * 0.33);
    box(g, i % 2 ? 0xbf7740 : 0xbe8552, x, 0.005, 0, 0.31, 0.15, 2.6);
    if (i % 4 === 0)
      for (const z of [-1.25, 1.25]) {
        box(g, 0x82412f, x, 0.39, z, 0.17, 1, 0.17);
        gem(g, 0xffcf57, x, 0.96, z, 0.154, 1.45);
      }
  }
  for (const z of [-1.25, 1.25])
    box(g, 0x93452c, 12 * side, 0.71, z, 5.31, 0.13, 0.12);
}
function blossom(g, x, z, h) {
  const tree = group(g, x, 0, z);
  tree.scale.setScalar(h);
  cone(tree, 0x782e47, 0, 1.1, 0, 0.33, 2.2, 0.19, 7);
  for (let j = -1; j < 2; j++) {
    cone(tree, 0x782e47, j * 0.45, 1.8, 0, 0.16, 1.34, 0.09, 6).rotation.z =
      -j * 0.66;
    gem(
      tree,
      [0xf05578, 0xff86a2, 0xffaa8d][j + 1],
      j * 0.8,
      2.92 - Math.abs(j) * 0.5,
      0.15 * j,
      1.13,
      0.95,
    );
  }
}
function spire(g, x, z, h) {
  for (let i = -1; i <= 1; i++) {
    const y = h * (1 - Math.abs(i) * 0.41);
    const pillar = group(g, x + i * 0.43, 0, z + i * 0.15);
    pillar.rotation.z = -i * 0.24;
    cone(
      pillar,
      i === 0 ? 0x6981fa : 0x25c6ed,
      0,
      y * 0.4,
      0,
      0.36,
      y * 0.8,
      0.41,
      5,
    );
    cone(pillar, 0xc1fbff, 0, y * 0.8 + 0.39, 0, 0.41, 0.78, 0, 5);
  }
}
function portal(g) {
  for (let j = 0; j < 15; j++) {
    const a = (j * Math.PI) / 14;
    const stone = box(
      g,
      j % 2 ? 0x41577e : 0x544596,
      2 + 1.61 * Math.cos(a),
      0.25 + 2.5 * Math.sin(a),
      -5,
      0.51,
      0.52,
      0.8,
    );
    stone.rotation.z = a;
    gem(g, 0xffe398, stone.position.x, stone.position.y, -4.55, 0.095, 1.4);
  }
  gem(g, 0xffc75d, 2, 2.77, -4.47, 0.29, 1.54);
}
function territory(scene, side) {
  const ice = side > 0;
  const t = group(scene, 23 * side, 0, 0);
  cone(t, ice ? 0x486ba5 : 0x81475e, 0, -1, 0, 8.3, 1.8, 8.65, 44);
  cone(t, ice ? 0xb4e4f3 : 0x73bf79, 0, -0.11, 0, 8.65, 0.22, 8.55, 44);
  for (let i = 0; i < 66; i++) {
    const a = (i * tau) / 66,
      x = Math.cos(a) * 8.57,
      z = Math.sin(a) * 8.57;
    if (Math.abs(z) > 1.3)
      gem(t, ice ? 0x6eb9df : 0xc87e7b, x, -0.75, z, 0.68, 1.32);
    if (i % 5 === 0 && Math.abs(z) > 1.65)
      (ice ? spire : blossom)(
        t,
        x * 0.91,
        z * 0.91,
        ice ? 2.4 + Math.cos(i) : 0.74 + 0.22 * Math.sin(i),
      );
  }
  for (let i = 0; i < 150; i++) {
    const a = i * 1.62,
      r = 1 + (i % 68) * 0.1;
    const x = r * Math.cos(a),
      z = r * Math.sin(a);
    if (Math.abs(z) < 1) continue;
    if (!ice && i % 4 === 0) {
      cone(t, 0xffebce, x, 0.16, z, 0.08, 0.33, 0.07, 6);
      gem(t, 0xff4e4b, x, 0.34, z, 0.23, 0.68);
    } else
      gem(
        t,
        ice ? 0xf8ffff : 0xffbcdb,
        x,
        0.039,
        z,
        0.13 + (i % 5) * 0.025,
        0.28,
      );
  }
  for (let i = 0; i < 26; i++)
    cone(
      t,
      ice ? 0xe8ffff : 0xfad2a1,
      i * 0.61 - 7.6,
      0.008,
      Math.sin(i * 0.5) * 0.23,
      0.51,
      0.026,
      0.49,
      8,
    );
  if (ice) {
    portal(t);
    spire(t, 0, -1, 4.34);
  } else {
    blossom(t, 0, -1, 1.48);
    blossom(t, -5, -2, 1.18);
  }
  bake(t);
}
export function expand(scene) {
  for (const side of [-1, 1]) {
    territory(scene, side);
    const g = group(scene);
    bridge(g, side);
    bake(g);
  }
  const stall = group(scene, 3, 0, 0.74);
  for (const i of [-1, 1]) box(stall, 0x7a4224, i, 0.93, 0, 0.1, 1.86, 0.12);
  box(stall, 0x9e5733, 0, 0.39, 0.21, 2.4, 0.77, 0.81);
  for (let i = -3; i <= 3; i++) {
    const color = i % 2 ? 0xff5646 : 0xffebbd;
    box(stall, color, i * 0.36, 1.94, 0, 0.36, 0.14, 1.61).rotation.x = 0.14;
    gem(stall, color, i * 0.36, 1.78, 0.8, 0.2, 0.8);
    gem(stall, i % 2 ? 0x36c8e9 : 0xf0b949, i * 0.27, 0.94, 0.26, 0.145, 1.4);
  }
  bake(stall);
  const aurora = group(scene, 25, 1.36, -5);
  for (let j = 0; j < 3; j++) {
    const ring = group(aurora);
    for (let i = 0; i < 13; i++)
      gem(
        ring,
        j === 1 ? 0x20edf9 : 0x9658fd,
        Math.cos((i * tau) / 13) * 0.98,
        Math.sin((i * tau) / 13) * 0.98,
        0,
        0.15,
      );
    ring.rotation.y = j * 1.05;
  }
  bake(aurora);
  return aurora;
}
