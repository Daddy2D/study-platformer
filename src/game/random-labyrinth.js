// ============================================
// СЛУЧАЙНЫЙ ЛАБИРИНТ ДЛЯ БЫСТРОЙ ИГРЫ
// ============================================
// Один сид — один и тот же лабиринт: размер, биом, стиль и
// сложность выбираются детерминированно по сиду, если не заданы явно.

import {
  LABYRINTH_COMPLEXITIES,
  LABYRINTH_STYLE_LABELS,
  createSeededRandom,
  generateLabyrinthLevel
} from "../core/labyrinth-generator.js";

export const RANDOM_LABYRINTH_BIOMES = [
  "grass",
  "forest",
  "caves",
  "snow",
  "sky",
  "castle"
];

export const RANDOM_LABYRINTH_SIZES = [
  { id: "48x32", width: 48, height: 32 },
  { id: "64x40", width: 64, height: 40 },
  { id: "80x40", width: 80, height: 40 }
];

const RANDOM_COMPLEXITIES = ["easy", "normal", "normal", "hard"];
const MAX_RANDOM_SEED = 999999999;
const SEED_SALT = 0x9e3779b9;

export function createRandomSeed() {
  return Math.floor(Math.random() * MAX_RANDOM_SEED) + 1;
}

export function normalizeRandomSeed(value) {
  const seed = Math.trunc(Number(value));

  if (!Number.isFinite(seed) || seed < 1) {
    return createRandomSeed();
  }

  return Math.min(MAX_RANDOM_SEED, seed);
}

export function createRandomLabyrinthLevel(seedValue = createRandomSeed(), options = {}) {
  const seed = normalizeRandomSeed(seedValue);
  const picker = createSeededRandom((seed ^ SEED_SALT) >>> 0);
  const sizePick = picker();
  const complexityPick = picker();
  const biomePick = picker();
  const requestedSize = RANDOM_LABYRINTH_SIZES.find(
    item => item.id === options.size
  );
  const size =
    requestedSize ||
    RANDOM_LABYRINTH_SIZES[
      Math.floor(sizePick * RANDOM_LABYRINTH_SIZES.length)
    ];
  const biome = RANDOM_LABYRINTH_BIOMES.includes(options.biome)
    ? options.biome
    : RANDOM_LABYRINTH_BIOMES[
        Math.floor(biomePick * RANDOM_LABYRINTH_BIOMES.length)
      ];
  const complexity = LABYRINTH_COMPLEXITIES.includes(options.complexity)
    ? options.complexity
    : RANDOM_COMPLEXITIES[Math.floor(complexityPick * RANDOM_COMPLEXITIES.length)];

  if (!LABYRINTH_COMPLEXITIES.includes(complexity)) {
    throw new Error(`Неизвестная сложность случайного лабиринта: ${complexity}`);
  }

  const generated = generateLabyrinthLevel({
    seed,
    width: size.width,
    height: size.height,
    biome,
    complexity,
    name: `Лабиринт · сид ${seed}`
  });

  return {
    id: null,
    name: generated.name,
    rows: generated.rows,
    water: generated.water,
    biome: generated.biome,
    abilities: generated.abilities,
    author: "",
    note:
      `Случайный лабиринт ${generated.width}×${generated.height} · ` +
      `${LABYRINTH_STYLE_LABELS[generated.style] || generated.style} · ` +
      `сид ${seed}`,
    seed,
    width: generated.width,
    height: generated.height,
    size: `${generated.width}x${generated.height}`,
    style: generated.style,
    complexity: generated.complexity
  };
}
