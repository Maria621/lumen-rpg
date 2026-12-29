import { attack, maxHp } from "./game.js";
import { defense } from "./economy.js";
export const order = ["mist", "warden", "dryad", "frost", "eclipse"];
const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
export function duel(id, s, perks = null) {
  const rank = order.indexOf(id),
    hp = perks ? 38 + perks.heal * 7 : s.hp;
  const total = perks ? 110 + rank * 34 : 98 + rank * 60;
  return {
    id,
    rank,
    hero: perks ? 0 : s.hero,
    perks,
    hp,
    max: perks ? hp : maxHp(s),
    damage: perks ? 8 + perks.power * 2 : attack(s),
    armor: perks ? 0 : defense(s),
    t: 0,
    x: 0,
    z: 3,
    dx: 1,
    dz: 0,
    foe: { x: 0, z: -3, hp: total, total },
    shots: [],
    traps: [],
    dash: 0,
    safe: 0,
    cool: 0,
    fire: 0,
    wave: 1.2,
    blast: 0,
    charge: 1,
    turn: 0,
    crystal: { x: 3, z: 1 },
    collect: 0,
    flash: 0,
    hit: 0,
  };
}
export function dodge(a) {
  if (a.cool > 0) return;
  a.dash = 0.17;
  a.safe = 0.36;
  a.cool = 1.48 - (a.perks?.wind || 0) * 0.19;
}
export function burst(a) {
  if (!a.charge) return;
  a.charge = 0;
  a.blast = 0.45;
  a.shots = a.shots.filter((o) => o.friend);
  a.traps = [];
  a.foe.hp -= a.damage * 3;
  a.hit = 0.15;
}
function volley(a) {
  const f = a.foe,
    aim = Math.atan2(a.z - f.z, a.x - f.x),
    fury = f.hp < f.total / 2;
  a.wave = (fury ? 1.39 : 1.8) - a.rank * 0.1;
  const fan = (n, spread, speed, angle = aim) => {
    for (let i = 0; i < n; i++) {
      const theta = angle + (i - (n - 1) / 2) * spread;
      a.shots.push({
        x: f.x,
        z: f.z,
        dx: Math.cos(theta) * speed,
        dz: Math.sin(theta) * speed,
      });
    }
  };
  a.turn++;
  switch (a.id) {
    case "mist":
      fan(3, 0.39, 3.6);
      break;
    case "warden":
      fan(11, (Math.PI * 2) / 11, 3.3);
      break;
    case "dryad":
      fan(3, 0.5, 3.8);
      a.traps.push({ x: -a.x, z: a.z, time: 1 });
      break;
    case "frost":
      fan(5, 0.26, 5);
      break;
    case "eclipse":
      fan(12, Math.PI / 6, 3.7, a.t);
      fan(1, 0, 5.7);
      break;
  }
  if (fury || a.rank >= 2 || a.turn % 2 === 0)
    a.traps.push({ x: a.x, z: a.z, time: 1 });
}
export function step(a, dt, x, z) {
  a.t += dt;
  for (const key of [
    "safe",
    "cool",
    "fire",
    "wave",
    "blast",
    "collect",
    "flash",
    "hit",
  ])
    a[key] = Math.max(0, a[key] - dt);
  const len = Math.hypot(x, z),
    f = a.foe;
  if (len && !a.dash) {
    a.dx = x / len;
    a.dz = z / len;
  }
  const speed = a.dash ? 16 : len ? 4.8 : 0;
  a.moving = !!speed;
  a.x += a.dx * speed * dt;
  a.z += a.dz * speed * dt;
  const r = Math.max(1, Math.hypot(a.x, a.z) / 5);
  a.x /= r;
  a.z /= r;
  a.dash = Math.max(0, a.dash - dt);
  f.x = Math.sin(a.t * (0.83 + a.rank * 0.1)) * 2.6;
  f.z = -2.6 + Math.cos(a.t * 1.55) * 0.85;
  if (!a.wave) volley(a);
  if (!a.fire) {
    a.shots.push({ x: a.x, z: a.z, friend: true });
    a.fire = 0.77;
  }
  const hurt = () => {
    if (a.safe) return;
    a.hp -= Math.max(3, 8 + a.rank * 2 - a.armor);
    a.safe = 0.82;
    a.flash = 0.18;
  };
  if (distance(a, f) < 0.9) hurt();
  a.traps = a.traps.filter((o) => {
    o.time -= dt;
    if (o.time <= 0 && distance(a, o) < 1.32) hurt();
    return o.time > 0;
  });
  a.shots = a.shots.filter((o) => {
    const target = o.friend ? f : a,
      d = distance(o, target);
    if (d < (o.friend ? 0.69 : 0.48)) {
      if (o.friend) {
        f.hp -= a.damage * 0.5;
        a.hit = 0.13;
      } else hurt();
      return false;
    }
    if (o.friend) {
      o.dx = ((f.x - o.x) * 12) / d;
      o.dz = ((f.z - o.z) * 12) / d;
    }
    o.x += o.dx * dt;
    o.z += o.dz * dt;
    return Math.hypot(o.x, o.z) < 5.9;
  });
  if (!a.collect && distance(a, a.crystal) < 0.82) {
    a.charge = 1;
    a.hp = Math.min(a.max, a.hp + 5);
    a.collect = 0.85;
    a.crystal = { x: -a.crystal.x, z: Math.sin(a.t * 2) * 2.5 };
  }
  return a.hp <= 0 ? "loss" : f.hp <= 0 ? "win" : null;
}
