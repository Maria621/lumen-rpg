export const catalog = {
  tide: { name: "Sabre da maré", slot: "weapon", price: 35, attack: 4 },
  solar: { name: "Lança solar", slot: "weapon", price: 115, attack: 9 },
  shell: { name: "Colete de conchas", slot: "armor", price: 45, defense: 3 },
  ice: { name: "Cota de gelo", slot: "armor", price: 110, defense: 6 },
  potion: { name: "Poção de vida", price: 10 },
};
export function buy(s, id) {
  const item = catalog[id];
  if (
    !item ||
    s.gold < item.price ||
    s.owned.includes(id) ||
    (!item.slot && s.potions >= 30)
  )
    return false;
  s.gold -= item.price;
  if (item.slot) {
    s.owned.push(id);
    s[item.slot] = id;
  } else s.potions++;
  return true;
}
export function equip(s, id) {
  if (!s.owned.includes(id)) return;
  const key = catalog[id].slot;
  s[key] = s[key] === id ? null : id;
}
export const defense = (s) => catalog[s.armor]?.defense ?? 0;
export const bonus = (s) => catalog[s.weapon]?.attack ?? 0;
export function validGear(s) {
  return (
    Number.isSafeInteger(s.gold) &&
    s.gold >= 0 &&
    s.gold <= 10000 &&
    Array.isArray(s.owned) &&
    s.owned.length <= 4 &&
    new Set(s.owned).size === s.owned.length &&
    s.owned.every((id) => typeof id === "string" && catalog[id]?.slot) &&
    ["weapon", "armor"].every(
      (slot) =>
        s[slot] === null ||
        (s.owned.includes(s[slot]) && catalog[s[slot]].slot === slot),
    )
  );
}
