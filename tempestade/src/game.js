import { bonus, defense, validGear } from "./economy.js";
import { walkable } from "./path.js";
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
  {
    name: "Íris",
    role: "Alquimista",
    color: 0xfe8a28,
    hp: 31,
    power: 8,
    skin: 0xbc7249,
    hair: 0x713954,
  },
  {
    name: "Orion",
    role: "Sentinela",
    color: 0x2861a3,
    hp: 42,
    power: 6,
    skin: 0x784332,
    hair: 0x221c39,
  },
];
export const actors = {
  sora: { name: "Sora · Loja", x: 3, z: 2, color: 0xf9a42d },
  olmo: { name: "Olmo", x: -20, z: 2, color: 0x617830 },
  vera: { name: "Vera", x: 19, z: -2, color: 0x226ed5 },
  seed: { name: "Semente do sol", x: -27, z: 4 },
  dryad: { name: "Espinheira", x: -25, z: -4, enemy: 87 },
  frost: { name: "Garra de gelo", x: 24, z: 5, enemy: 105 },
  eclipse: { name: "Eclipse", x: 28, z: -3, enemy: 153 },
  gate: { name: "Portal", x: 25, z: -5 },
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
  "O bosque silencioso",
  "A raiz da sombra",
  "A travessia de gelo",
  "O último eclipse",
];
export function fresh(hero = 0) {
  return {
    version: 2,
    gold: 50,
    owned: [],
    weapon: null,
    armor: null,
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
  1 +
  Number(s.stage >= 2) +
  Number(s.stage >= 5) +
  Number(s.stage >= 7) +
  Number(s.stage >= 11) +
  Number(s.stage >= 13) +
  Number(s.stage >= 14);
export const maxHp = (s) => heroes[s.hero].hp + (level(s) - 1) * 5;
export const attack = (s) =>
  heroes[s.hero].power + 2 * (level(s) - 1) + bonus(s);
export const questIndex = (s) =>
  s.stage < 2
    ? 0
    : s.stage < 5
      ? 1
      : s.stage < 6
        ? 2
        : s.stage < 8
          ? 3
          : s.stage < 10
            ? 4
            : s.stage < 11
              ? 5
              : s.stage < 13
                ? 6
                : 7;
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
    ["olmo", "Procure Olmo no bosque"],
    ["seed", "Encontre a semente do sol"],
    ["dryad", "Enfrente Espinheira"],
    ["vera", "Fale com Vera na geleira"],
    ["frost", "Vença a Garra de gelo"],
    ["eclipse", "Derrote Eclipse"],
    ["gate", "Sele o portal de gelo"],
    ["well", "Explore o arquipélago"],
  ][s.stage];
}
export function visible(s, id) {
  if (flowers.includes(id)) return s.stage === 1 && !s.flowers.includes(id);
  if (["seed", "dryad", "frost", "eclipse"].includes(id))
    return objective(s)[0] === id;
  if (id === "mist") return s.stage === 3;
  if (id === "warden") return s.stage === 6;
  return id !== "chest" || !s.chest;
}
export function advance(s, id) {
  if (s.stage === 15 || objective(s)[0] !== id || flowers.includes(id))
    return false;
  s.stage++;
  s.gold += actors[id].enemy ? 45 : 15;
  if ([2, 5, 7, 11, 13, 14].includes(s.stage)) {
    s.hp = maxHp(s);
    s.potions = Math.min(30, s.potions + 2);
  }
  return true;
}
export function gather(s, id) {
  if (!visible(s, id)) return false;
  if (flowers.includes(id)) s.flowers.push(id);
  else if (id === "chest") {
    s.chest = true;
    s.gold += 30;
    s.potions = Math.min(30, s.potions + 3);
  } else return false;
  return true;
}
export function drink(s) {
  if (!s.potions || s.hp >= maxHp(s)) return false;
  s.potions--;
  s.hp = Math.min(maxHp(s), s.hp + (s.hero === 3 ? 30 : 20));
  return true;
}
export function battle(id) {
  return { id, hp: actors[id].enemy, round: 0, charged: false };
}
export function intent(b) {
  const damage = { mist: 6, warden: 9, dryad: 10, frost: 12, eclipse: 14 }[
    b.id
  ];
  return b.round % 3 === 1 ? Math.max(24, damage * 2) : damage;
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
  s.hp = Math.max(
    0,
    s.hp - (action === "guard" ? 1 : Math.max(1, intent(b) - defense(s))),
  );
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
  if (s?.version === 1 && s.stage <= 8 && s.hero < 3)
    s = {
      ...s,
      version: 2,
      gold: 50 + 15 * s.stage,
      owned: [],
      weapon: null,
      armor: null,
    };
  const fail = () => {
    throw Error("Arquivo de aventura inválido.");
  };
  if (
    !s ||
    s.version !== 2 ||
    !validGear(s) ||
    !Number.isInteger(s.hero) ||
    !heroes[s.hero] ||
    !Number.isInteger(s.stage) ||
    s.stage < 0 ||
    s.stage > 15
  )
    fail();
  if (
    !Number.isFinite(s.x) ||
    !Number.isFinite(s.z) ||
    !walkable(s.x, s.z) ||
    !Number.isInteger(s.hp) ||
    s.hp < 1 ||
    s.hp > maxHp(s)
  )
    fail();
  if (
    typeof s.chest !== "boolean" ||
    !Number.isInteger(s.potions) ||
    s.potions < 0 ||
    s.potions > 30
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
