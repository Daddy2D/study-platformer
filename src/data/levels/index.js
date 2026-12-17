// ============================================
// СПИСОК ГОТОВЫХ УРОВНЕЙ И ИХ НАЗВАНИЯ
// ============================================

import { LEVEL_1 } from "./level1.js";
import { LEVEL_2 } from "./level2.js";
import { LEVEL_3 } from "./level3.js";
import { LEVEL_4 } from "./level4.js";
import { LEVEL_5 } from "./level5.js";
import { LEVEL_6 } from "./level6.js";
import { LEVEL_7 } from "./level7.js";
import { LEVEL_8 } from "./level8.js";

export const LEVELS = [
  LEVEL_1,
  LEVEL_2,
  LEVEL_3,
  LEVEL_4,
  LEVEL_5,
  LEVEL_6,
  LEVEL_7,
  LEVEL_8
];

export const LEVEL_NAMES = [
  "Зелёные холмы",
  "Шипастая тропа",
  "Ключ и платформа",
  "Стрелок в пещере",
  "Финальный рывок",
  "Логово босса",
  "Снежные вершины",
  "Каменный замок"
];

// Биом меняет фон, землю и погоду. У своих уровней по умолчанию "grass".
export const LEVEL_BIOMES = [
  "grass",
  "grass",
  "grass",
  "grass",
  "grass",
  "grass",
  "snow",
  "castle"
];

// Тип босса: "default" — фиолетовый, "snow" — ледяной,
// "castle" — каменный страж.
export const LEVEL_BOSS_TYPES = [
  null,
  null,
  null,
  null,
  null,
  "default",
  "snow",
  "castle"
];

// Автор (ник) и одна строка «чем интересен уровень».
// У готовых уровней игры автора нет.
export const LEVEL_META = [
  {
    author: "",
    note: "Лабиринт-знакомство: две тропы, решётка, батут и монеты."
  },
  {
    author: "",
    note: "Шипы, верхние обходы, падающий мост и батут."
  },
  {
    author: "",
    note: "Ключ, дверь, движущаяся платформа и секрет за разрушаемым блоком."
  },
  {
    author: "",
    note: "Стрелки, пушка, подъёмник и тайная полка для двойного прыжка.",
    settings: { maxJumps: 2 }
  },
  {
    author: "",
    note: "Большой лабиринт: пилы, решётки, ключ, платформы и секрет."
  },
  {
    author: "",
    note: "Подход-лабиринт и арена первого босса с двумя фазами."
  },
  {
    author: "",
    note: "Снежный лабиринт, падающие мосты и Ледяной страж.",
    settings: {
      bossPhase2At: 2,
      bossBulletCount2: 5,
      bossBulletSpread2: 12
    }
  },
  {
    author: "",
    note: "Замковый лабиринт с пилами, пушкой и Каменным стражем.",
    settings: {
      bossPhase2At: 3,
      bossBulletCount2: 3,
      bossBulletSpread2: 28
    }
  }
];
