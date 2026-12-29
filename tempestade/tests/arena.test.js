import { test } from "node:test";
import assert from "node:assert/strict";
import { duel, dodge, burst, order, step } from "../src/arena.js";
import { fresh } from "../src/game.js";
test("dash gives immunity until recovery", () => {
  const a = duel("mist", fresh());
  dodge(a);
  a.traps.push({ x: 0, z: 3, time: 0 });
  step(a, 0.01, 0, 0);
  assert.equal(a.hp, a.max);
  assert.ok(a.x > 0);
});
test("burst clears the ring once", () => {
  const a = duel("mist", fresh());
  a.shots.push({});
  a.traps.push({});
  burst(a);
  assert.equal(a.shots.length + a.traps.length, 0);
  const before = a.foe.hp;
  burst(a);
  assert.equal(a.foe.hp, before);
});
for (const [power, id] of order.entries())
  test(id + " can be defeated by collecting crystals", () => {
    const a = duel(id, fresh(), { power, wind: 0, heal: 0 });
    let result;
    for (let i = 0; i < 3600 && !result; i++) {
      if (a.charge) burst(a);
      result = step(a, 1 / 90, a.crystal.x - a.x, a.crystal.z - a.z);
    }
    assert.equal(result, "win");
  });
