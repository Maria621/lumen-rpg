import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  objective,
  validate,
  actors,
  advance,
  gather,
  drink,
  level,
  maxHp,
  turn,
  intent,
  battle,
  visible,
} from "../src/game.js";
import { path, walkable } from "../src/path.js";
for (const hero of [0, 1, 2, 3, 4]) {
  test("complete adventure with hero " + hero, () => {
    let s = fresh(hero);
    for (const id of [
      "mira",
      "bloom1",
      "bloom2",
      "bloom3",
      "mira",
      "teo",
      "mist",
      "teo",
      "nara",
      "warden",
      "light",
      "olmo",
      "seed",
      "dryad",
      "vera",
      "frost",
      "eclipse",
      "gate",
    ]) {
      assert.equal(objective(s)[0], id);
      const p = actors[id];
      for (const q of path(s, p, 1.65)) {
        for (let i = 0; i <= 12; i++)
          assert.ok(
            walkable(
              s.x + ((q.x - s.x) * i) / 12,
              s.z + ((q.z - s.z) * i) / 12,
            ),
          );
        Object.assign(s, q);
      }
      assert.ok(Math.hypot(p.x - s.x, p.z - s.z) < 2);
      if (id === "dryad") {
        assert.ok(buy(s, "solar"));
        assert.ok(buy(s, "ice"));
      }
      if (p.enemy) {
        const b = battle(id);
        let result;
        for (let i = 0; i < 10 && b.hp; i++)
          result = turn(s, b, intent(b) >= 24 ? "guard" : "attack");
        assert.equal(result, "win");
      } else if (id.startsWith("bloom")) assert.ok(gather(s, id));
      else assert.ok(advance(s, id));
      s = validate(JSON.parse(JSON.stringify(s)));
    }
    assert.equal(s.stage, 15);
    assert.equal(level(s), 7);
  });
}
test("cannot skip quests or collect the same item twice", () => {
  const s = fresh();
  assert.ok(!advance(s, "light"));
  assert.ok(!gather(s, "bloom1"));
  advance(s, "mira");
  assert.ok(gather(s, "bloom1"));
  assert.ok(!gather(s, "bloom1"));
  assert.ok(!advance(s, "mira"));
  assert.ok(gather(s, "chest"));
  assert.ok(!visible(s, "chest"));
  assert.ok(!gather(s, "chest"));
});
test("healing caps at maximum and avoids waste", () => {
  const s = fresh();
  assert.equal(drink(s), false);
  s.hp--;
  assert.ok(drink(s));
  assert.equal(s.hp, maxHp(s));
  assert.equal(s.potions, 1);
});
test("defeat restores health without skipping the fight", () => {
  const s = { ...fresh(), hp: 1, stage: 3 };
  assert.equal(turn(s, battle("mist"), "attack"), "loss");
  assert.equal(s.stage, 3);
  assert.equal(s.hp, maxHp(s));
});
test("invalid imports do not enter the game", () => {
  for (const patch of [
    { hp: 0 },
    { hero: 5 },
    { stage: 12 },
    { stage: 4 },
    { x: 100 },
    { stage: 1, flowers: ["bloom1", "bloom1"] },
    { potions: -1 },
    { hero: null },
  ])
    assert.throws(() => validate({ ...fresh(), ...patch }));
});
test("every interactive location is reachable from the others", () => {
  for (const a of Object.values(actors)) {
    const start = path(fresh(), a, 1.65).at(-1) ?? fresh();
    for (const b of Object.values(actors)) {
      const to = path(start, b, 1.65).at(-1) ?? start;
      assert.ok(Math.hypot(to.x - b.x, to.z - b.z) < 2);
    }
  }
});
import { buy, equip, defense, bonus } from "../src/economy.js";
test("store cannot overspend or duplicate gear", () => {
  const s = fresh();
  assert.ok(!buy(s, "solar"));
  assert.ok(buy(s, "shell"));
  assert.equal(s.gold, 5);
  assert.equal(defense(s), 3);
  assert.ok(!buy(s, "potion"));
  equip(s, "shell");
  assert.equal(defense(s), 0);
  s.gold = 500;
  assert.ok(!buy(s, "shell"));
  assert.ok(buy(s, "tide"));
  assert.ok(buy(s, "solar"));
  assert.equal(bonus(s), 9);
  equip(s, "tide");
  assert.equal(bonus(s), 4);
  assert.ok(buy(s, "potion"));
  assert.equal(s.potions, 3);
});
test("migration preserves v1 endgame and unlocks chapter two", () => {
  const s = validate({
    version: 1,
    hero: 2,
    x: 0,
    z: 2,
    stage: 8,
    chest: true,
    potions: 7,
    hp: 44,
    flowers: ["bloom1", "bloom2", "bloom3"],
  });
  assert.equal(s.hero, 2);
  assert.equal(s.version, 2);
  assert.equal(objective(s)[0], "olmo");
  assert.equal(s.potions, 7);
  assert.equal(s.hp, 44);
  assert.throws(() => validate({ ...s, weapon: "ice" }));
  assert.throws(() => validate({ ...s, x: 12, z: 6 }));
});
