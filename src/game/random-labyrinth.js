// ============================================
// СЛУЧАЙНЫЙ ЛАБИРИНТ ДЛЯ БЫСТРОЙ ИГРЫ
// ============================================
// Один сид — один и тот же лабиринт 64×40: биом, стиль и
// сложность выбираются детерминированно по сиду.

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

export function createRandomLabyrinthLevel(seedValue = createRandomSeed()) {
  const seed = normalizeRandomSeed(seedValue);
  const picker = createSeededRandom((seed ^ SEED_SALT) >>> 0);
  const biome =
    RANDOM_LABYRINTH_BIOMES[Math.floor(picker() * RANDOM_LABYRINTH_BIOMES.length)];
  const complexity =
    RANDOM_COMPLEXITIES[Math.floor(picker() * RANDOM_COMPLEXITIES.length)];

  if (!LABYRINTH_COMPLEXITIES.includes(complexity)) {
    throw new Error(`Неизвестная сложность случайного лабиринта: ${complexity}`);
  }

  const generated = generateLabyrinthLevel({
    seed,
    width: 64,
    height: 40,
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
      `Случайный лабиринт 64×40 · ` +
      `${LABYRINTH_STYLE_LABELS[generated.style] || generated.style} · ` +
      `сид ${seed}`,
    seed,
    style: generated.style,
    complexity: generated.complexity
  };
}
