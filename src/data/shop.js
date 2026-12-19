// ============================================
// МАГАЗИН БОЛЬШОГО МИРА
// ============================================
// Апгрейды покупаются в лавке Смотрителя за монеты из копилки.
// Цены и эффект заданы данными; логика покупки — в big-world.js.

export const SHOP_UPGRADES = [
  {
    id: "hearts",
    name: "Тёплое сердце",
    description: "+1 жизнь в начале уровня Большого мира.",
    maxLevel: 2,
    costs: [200, 400],
    perLevel: 1
  },
  {
    id: "boots",
    name: "Быстрые лапки",
    description: "+4% скорости бега за уровень.",
    maxLevel: 2,
    costs: [160, 320],
    perLevel: 0.04
  },
  {
    id: "spring",
    name: "Пружинистые пятки",
    description: "+3% силы прыжка за уровень.",
    maxLevel: 2,
    costs: [150, 300],
    perLevel: 0.03
  },
  {
    id: "magnet",
    name: "Магнит",
    description: "Монеты рядом сами летят в руки.",
    maxLevel: 2,
    costs: [120, 240],
    perLevel: 24
  },
  {
    id: "lantern",
    name: "Фонарик",
    description: "+30% радиуса света в тёмных биомах за уровень.",
    maxLevel: 2,
    costs: [90, 180],
    perLevel: 0.3,
    requires: "darkLevel",
    lockedHint: "Откроется, когда дойдёшь до тёмного уровня."
  }
];

export const UPGRADE_IDS = SHOP_UPGRADES.map(upgrade => upgrade.id);

export const UPGRADE_BY_ID = Object.fromEntries(
  SHOP_UPGRADES.map(upgrade => [upgrade.id, upgrade])
);
