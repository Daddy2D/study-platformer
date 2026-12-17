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
    costs: [30, 70],
    perLevel: 1
  },
  {
    id: "boots",
    name: "Быстрые лапки",
    description: "+4% скорости бега за уровень.",
    maxLevel: 2,
    costs: [25, 60],
    perLevel: 0.04
  },
  {
    id: "spring",
    name: "Пружинистые пятки",
    description: "+3% силы прыжка за уровень.",
    maxLevel: 2,
    costs: [25, 60],
    perLevel: 0.03
  },
  {
    id: "magnet",
    name: "Магнит",
    description: "Монеты рядом сами летят в руки.",
    maxLevel: 2,
    costs: [20, 45],
    perLevel: 24
  },
  {
    id: "lantern",
    name: "Фонарик",
    description: "+30% радиуса света в тёмных биомах за уровень.",
    maxLevel: 2,
    costs: [25, 55],
    perLevel: 0.3
  }
];

export const UPGRADE_IDS = SHOP_UPGRADES.map(upgrade => upgrade.id);

export const UPGRADE_BY_ID = Object.fromEntries(
  SHOP_UPGRADES.map(upgrade => [upgrade.id, upgrade])
);
