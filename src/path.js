export const solids = [
  [-6, -1, 1.9],
  [6, -3, 1.55],
  [0, -7.8, 1.28],
  [0, 0, 0.92],
  [-8, 1, 0.6],
  [-6, 2, 0.5],
  [8, -1, 0.6],
  [-5, -6, 0.55],
  [4, -6, 0.55],
  [6, 5, 0.5],
  [-3, 7, 0.6],
  [-8, -3, 0.58],
];
export function walkable(x, z) {
  return (
    x * x + z * z <= 9.45 ** 2 &&
    !solids.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r)
  );
}
function clearSegment(p, x, z) {
  const dx = x - p.x,
    dz = z - p.z;
  return solids.every(([a, b, r]) => {
    const t = Math.min(
      1,
      Math.max(0, ((a - p.x) * dx + (b - p.z) * dz) / (dx * dx + dz * dz)),
    );
    return Math.hypot(p.x + dx * t - a, p.z + dz * t - b) > r + 0.00001;
  });
}
// Breadth-first search on a half-unit grid. Stop at the closest reachable cell.
export function path(s, to, range = 0.33) {
  const first = { x: s.x, z: s.z };
  const queue = [first],
    seen = new Set();
  const distance = (p) => Math.hypot(p.x - to.x, p.z - to.z);
  let best = first;
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    if (distance(p) < distance(best)) best = p;
    if (distance(best) <= range) break;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ]) {
      const x = Math.round(p.x * 2 + dx) / 2,
        z = Math.round(p.z * 2 + dz) / 2,
        key = x + "," + z;
      if (seen.has(key) || !walkable(x, z) || !clearSegment(p, x, z)) continue;
      seen.add(key);
      queue.push({ x, z, prev: p });
    }
  }
  const steps = [];
  while (best.prev) {
    steps.push({ x: best.x, z: best.z });
    best = best.prev;
  }
  return steps.reverse();
}
