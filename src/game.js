export const heroes = [
  {
    name: "Lia",
    role: "Guardiã",
    color: 0xd84637,
    hp: 38,
    power: 7,
    skin: 0x995539,
    hair: 0x3c1d2d,
  },
  {
    name: "Cael",
    role: "Arcanista",
    color: 0x5745ce,
    hp: 28,
    power: 10,
    skin: 0xfac38a,
    hair: 0xe3ddf5,
  },
  {
    name: "Yuri",
    role: "Patrulheiro",
    color: 0x00877c,
    hp: 33,
    power: 9,
    skin: 0xc97a44,
    hair: 0x28213d,
  },
];
export const actors = {
  mira: { name: "Mira", x: -3, z: 1, color: 0xb84885 },
  teo: { name: "Teo", x: 4, z: -1, color: 0x146697 },
  nara: { name: "Nara", x: -2, z: -5, color: 0x1c9275 },
  bloom1: { name: "Flor-lua", x: -5, z: 4 },
  bloom2: { name: "Flor-lua", x: 0, z: 6 },
  bloom3: { name: "Flor-lua", x: 4, z: 4 },
  mist: { name: "Bruma", x: 7, z: 2, enemy: 32 },
  warden: { name: "Guardião", x: 2, z: -6, enemy: 63 },
  light: { name: "Farol", x: 0, z: -7.8 },
  chest: { name: "Baú", x: -7, z: -4 },
  well: { name: "Fonte", x: 0, z: 0 },
};
export const flowers = ["bloom1", "bloom2", "bloom3"];
export const quests = [
  "A cura da ilha",
  "O prisma roubado",
  "A voz do mar",
  "A última vigília",
];
export function fresh(hero = 0) {
  return {
    version: 1,
    hero,
    x: 0,
    z: 2.7,
    stage: 0,
    flowers: [],
    potions: 2,
    chest: false,
    hp: heroes[hero].hp,
  };
}
export const level = (s) =>
  1 + Number(s.stage >= 2) + Number(s.stage >= 5) + Number(s.stage >= 7);
export const maxHp = (s) => heroes[s.hero].hp + (level(s) - 1) * 5;
export const attack = (s) => heroes[s.hero].power + 2 * (level(s) - 1);
export const questIndex = (s) =>
  s.stage < 2 ? 0 : s.stage < 5 ? 1 : s.stage < 6 ? 2 : 3;
export function objective(s) {
  return [
    ["mira", "Converse com Mira"],
    s.flowers.length < 3
      ? [
          flowers.find((id) => !s.flowers.includes(id)),
          "Colha flores-lua · " + s.flowers.length + "/3",
        ]
      : ["mira", "Entregue as flores a Mira"],
    ["teo", "Encontre o artesão Teo"],
    ["mist", "Derrote Bruma"],
    ["teo", "Devolva o prisma a Teo"],
    ["nara", "Decifre o enigma de Nara"],
    ["warden", "Vença o Guardião"],
    ["light", "Acenda o farol"],
    ["well", "Explore a ilha restaurada"],
  ][s.stage];
}
export function visible(s, id) {
  if (flowers.includes(id)) return s.stage === 1 && !s.flowers.includes(id);
  if (id === "mist") return s.stage === 3;
  if (id === "warden") return s.stage === 6;
  return id !== "chest" || !s.chest;
}
export function advance(s, id) {
  if (s.stage === 8 || objective(s)[0] !== id || flowers.includes(id))
    return false;
  s.stage++;
  if ([2, 5, 7].includes(s.stage)) {
    s.hp = maxHp(s);
    s.potions += 2;
  }
  return true;
}
export function gather(s, id) {
  if (!visible(s, id)) return false;
  if (flowers.includes(id)) s.flowers.push(id);
  else if (id === "chest") {
    s.chest = true;
    s.potions += 3;
  } else return false;
  return true;
}
export function drink(s) {
  if (!s.potions || s.hp >= maxHp(s)) return false;
  s.potions--;
  s.hp = Math.min(maxHp(s), s.hp + 20);
  return true;
}
export function battle(id) {
  return { id, hp: actors[id].enemy, round: 0, charged: false };
}
export function intent(b) {
  return b.round % 3 === 1 ? 24 : b.id === "mist" ? 6 : 9;
}
export function turn(s, b, action) {
  if (b.hp <= 0 || s.hp <= 0 || b.id !== objective(s)[0]) return;
  if (action === "heal" && !drink(s)) return "invalid";
  if (action === "attack") {
    b.hp = Math.max(0, b.hp - attack(s) * (b.charged ? 2 : 1));
    b.charged = false;
  }
  if (b.hp === 0) {
    advance(s, b.id);
    return "win";
  }
  if (action === "guard") b.charged = true;
  s.hp = Math.max(0, s.hp - (action === "guard" ? 1 : intent(b)));
  b.round++;
  if (!s.hp) {
    s.hp = maxHp(s);
    s.x = 0;
    s.z = 2.7;
    return "loss";
  }
  return "continue";
}
export function validate(s) {
  const fail = () => {
    throw Error("Arquivo de aventura inválido.");
  };
  if (
    !s ||
    s.version !== 1 ||
    !Number.isInteger(s.hero) ||
    !heroes[s.hero] ||
    !Number.isInteger(s.stage) ||
    s.stage < 0 ||
    s.stage > 8
  )
    fail();
  if (
    !Number.isFinite(s.x) ||
    !Number.isFinite(s.z) ||
    Math.hypot(s.x, s.z) > 9.6 ||
    !Number.isInteger(s.hp) ||
    s.hp < 1 ||
    s.hp > maxHp(s)
  )
    fail();
  if (
    typeof s.chest !== "boolean" ||
    !Number.isInteger(s.potions) ||
    s.potions < 0 ||
    s.potions > 11
  )
    fail();
  if (
    !Array.isArray(s.flowers) ||
    new Set(s.flowers).size !== s.flowers.length ||
    s.flowers.some((id) => !flowers.includes(id)) ||
    (s.stage === 0 && s.flowers.length) ||
    (s.stage > 1 && s.flowers.length !== 3)
  )
    fail();
  return Object.fromEntries(Object.keys(fresh()).map((key) => [key, s[key]]));
}
