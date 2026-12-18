// ============================================
// СПОСОБНОСТИ БОЛЬШОГО МИРА
// ============================================
// Способности находятся в уровнях (кристаллы 1–4) и остаются
// в профиле навсегда. Символ — буква-клетка в карте уровня.

export const ABILITIES = {
  push: {
    id: "push",
    name: "Толчок",
    symbol: "1",
    description: "Толкает тяжёлые блоки и поднимается по ним."
  },
  swim: {
    id: "swim",
    name: "Плавание",
    symbol: "2",
    description: "Позволяет плыть в воде и дышать под ней."
  },
  hook: {
    id: "hook",
    name: "Крюк",
    symbol: "3",
    description: "Цепляется за якоря и подтягивается к ним."
  },
  glide: {
    id: "glide",
    name: "Планер",
    symbol: "4",
    description: "Плавно планирует вниз, если держать прыжок."
  }
};

export const ABILITY_IDS = ["push", "swim", "hook", "glide"];

export const ABILITY_BY_SYMBOL = {
  "1": "push",
  "2": "swim",
  "3": "hook",
  "4": "glide"
};

// Новый объект флагов: его можно менять, не задевая других.
export function createAbilityFlags(value = false) {
  const flag = Boolean(value);

  return {
    push: flag,
    swim: flag,
    hook: flag,
    glide: flag
  };
}

// Флаги способностей из JSON уровня: старые уровни без поля
// получают fallback, мусорные значения игнорируются.
export function normalizeAbilityFlags(value, fallback = true) {
  const flags = createAbilityFlags(fallback);

  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return flags;
  }

  for (const id of ABILITY_IDS) {
    if (typeof value[id] === "boolean") {
      flags[id] = value[id];
    }
  }

  return flags;
}
