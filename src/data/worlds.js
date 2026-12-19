// ============================================
// МИРЫ БОЛЬШОГО МИРА
// ============================================
// Шесть миров-порталов и классическое крыло. Готовые миры
// открываются по лучам; ещё не собранные помечены ready: false
// и ждут своей волны.

export const CLASSIC_WORLD = {
  id: "classic",
  name: "Классика",
  biome: "grass"
};

export const KEEPER_LINES = {
  intro:
    "Фонарь Перекрёстка погас, и миры задремали. Принеси по лучу из каждого мира — и он снова загорится.",
  forestDone:
    "Луч в Фонаре! Другие проснувшиеся миры тоже ждут своих лучей.",
  sleeping: "Этот мир ещё спит. Его дорога откроется позже.",
  castleOpen:
    "Четвёртый луч разбудил Замок! Его ворота открыты — там ждёт последний страж.",
  finale:
    "Фонарь горит! Спасибо, странник: все миры проснулись, и дороги снова открыты. Пусть путь домой будет тёплым."
};

export const WORLDS = [
  {
    id: "forest",
    name: "Шёпот леса",
    tagline: "Шёпот листвы и старые тропы",
    biome: "forest",
    requires: [],
    ready: true,
    ability: "push",
    levels: [
      {
        id: "forest-1",
        name: "Тропа светлячков",
        order: 0,
        kind: "main",
        note: "Знакомство с лесом и золотыми кнопками",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: [],
        bossType: null,
        bossName: ""
      },
      {
        id: "forest-2",
        name: "Старые корни",
        order: 1,
        kind: "main",
        note: "Толкаемые блоки и первая способность",
        grantsAbility: "push",
        hasRelic: false,
        requiredAbilities: [],
        bossType: null,
        bossName: ""
      },
      {
        id: "forest-3",
        name: "Развилка ручьёв",
        order: 2,
        kind: "main",
        note: "Синие решётки и тайник с реликвией",
        grantsAbility: null,
        hasRelic: true,
        requiredAbilities: ["push"],
        bossType: null,
        bossName: ""
      },
      {
        id: "forest-4",
        name: "Сердце чащи",
        order: 3,
        kind: "main",
        note: "Финал леса и Лесной страж",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: ["push"],
        bossType: "default",
        bossName: "Лесной страж"
      },
      {
        id: "forest-secret",
        name: "Тайная поляна",
        order: 4,
        kind: "secret",
        note: "Секретный уровень за реликвию",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: ["push"],
        bossType: null,
        bossName: ""
      }
    ]
  },
  {
    id: "caves",
    name: "Хрустальные пещеры",
    tagline: "Кристаллы, темнота и подземные озёра",
    biome: "caves",
    requires: [],
    ready: true,
    ability: "swim",
    levels: [
      {
        id: "caves-1",
        name: "Синие гроты",
        order: 0,
        kind: "main",
        note: "Знакомство с пещерами, водой и кнопками",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: [],
        bossType: null,
        bossName: ""
      },
      {
        id: "caves-2",
        name: "Затонувшие ходы",
        order: 1,
        kind: "main",
        note: "Кристалл плавания и подводная тропа",
        grantsAbility: "swim",
        hasRelic: false,
        requiredAbilities: [],
        bossType: null,
        bossName: ""
      },
      {
        id: "caves-3",
        name: "Хрустальный колодец",
        order: 2,
        kind: "main",
        note: "Вертикальная шахта и тайник с реликвией",
        grantsAbility: null,
        hasRelic: true,
        requiredAbilities: ["swim"],
        bossType: null,
        bossName: ""
      },
      {
        id: "caves-4",
        name: "Сердце пещер",
        order: 3,
        kind: "main",
        note: "Финал пещер и Хранитель глубин",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: ["swim"],
        bossType: "caves",
        bossName: "Хранитель глубин"
      },
      {
        id: "caves-secret",
        name: "Тайный грот",
        order: 4,
        kind: "secret",
        note: "Секретный уровень за реликвию",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: ["swim"],
        bossType: null,
        bossName: ""
      }
    ]
  },
  {
    id: "snow",
    name: "Снежные шпили",
    tagline: "Вьюга, шпили и ледяные качели",
    biome: "snow",
    requires: ["forest"],
    ready: true,
    ability: "hook",
    levels: [
      {
        id: "snow-1",
        name: "Ледяные пороги",
        order: 0,
        kind: "main",
        note: "Знакомство со снежными шпилями и падающими плитами",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: [],
        bossType: null,
        bossName: ""
      },
      {
        id: "snow-2",
        name: "Студёные мосты",
        order: 1,
        kind: "main",
        note: "Кристалл крюка и ледяные якоря",
        grantsAbility: "hook",
        hasRelic: false,
        requiredAbilities: [],
        bossType: null,
        bossName: ""
      },
      {
        id: "snow-3",
        name: "Снежные шпили",
        order: 2,
        kind: "main",
        note: "Вертикальные шпили и тайник с реликвией",
        grantsAbility: null,
        hasRelic: true,
        requiredAbilities: ["hook"],
        bossType: null,
        bossName: ""
      },
      {
        id: "snow-4",
        name: "Ледяная корона",
        order: 3,
        kind: "main",
        note: "Финал снегов и Ледяной страж",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: ["hook"],
        bossType: "snow",
        bossName: "Ледяной страж"
      },
      {
        id: "snow-secret",
        name: "Вьюжный тайник",
        order: 4,
        kind: "secret",
        note: "Секретный уровень за реликвию",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: ["hook"],
        bossType: null,
        bossName: ""
      }
    ]
  },
  {
    id: "sky",
    name: "Небесные сады",
    tagline: "Острова над облаками и тёплый рассвет",
    biome: "sky",
    requires: ["caves"],
    ready: true,
    ability: "glide",
    levels: [
      {
        id: "sky-1",
        name: "Парящие террасы",
        order: 0,
        kind: "main",
        note: "Знакомство с небесными островами и платформами",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: [],
        bossType: null,
        bossName: ""
      },
      {
        id: "sky-2",
        name: "Мосты над бездной",
        order: 1,
        kind: "main",
        note: "Кристалл планера и длинные пролёты",
        grantsAbility: "glide",
        hasRelic: false,
        requiredAbilities: [],
        bossType: null,
        bossName: ""
      },
      {
        id: "sky-3",
        name: "Сады на ветру",
        order: 2,
        kind: "main",
        note: "Планирование, развилка и тайник с реликвией",
        grantsAbility: null,
        hasRelic: true,
        requiredAbilities: ["glide"],
        bossType: null,
        bossName: ""
      },
      {
        id: "sky-4",
        name: "Солнечный шпиль",
        order: 3,
        kind: "main",
        note: "Финал небес и Небесный страж",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: ["glide"],
        bossType: "sky",
        bossName: "Небесный страж"
      },
      {
        id: "sky-secret",
        name: "Заоблачный тайник",
        order: 4,
        kind: "secret",
        note: "Секретный уровень за реликвию",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: ["glide"],
        bossType: null,
        bossName: ""
      }
    ]
  },
  {
    id: "castle",
    name: "Каменный замок",
    tagline: "Последняя дверь и сердце Фонаря",
    biome: "castle",
    requires: ["snow", "sky"],
    ready: true,
    ability: null,
    levels: [
      {
        id: "castle-1",
        name: "Ворота замка",
        order: 0,
        kind: "main",
        note: "Знакомство с Каменным замком: кнопки, блоки и ров",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: ["push", "swim", "hook", "glide"],
        bossType: null,
        bossName: ""
      },
      {
        id: "castle-2",
        name: "Огненные галереи",
        order: 1,
        kind: "main",
        note: "Галереи, подъёмники и все способности разом",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: ["push", "swim", "hook", "glide"],
        bossType: null,
        bossName: ""
      },
      {
        id: "castle-3",
        name: "Часовня теней",
        order: 2,
        kind: "main",
        note: "Тайная часовня с реликвией замка",
        grantsAbility: null,
        hasRelic: true,
        requiredAbilities: ["push", "swim", "hook", "glide"],
        bossType: null,
        bossName: ""
      },
      {
        id: "castle-4",
        name: "Тронный зал",
        order: 3,
        kind: "main",
        note: "Финал Большого мира и Каменный король",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: ["push", "swim", "hook", "glide"],
        bossType: "king",
        bossName: "Каменный король"
      },
      {
        id: "castle-secret",
        name: "Подземелье Фонаря",
        order: 4,
        kind: "secret",
        note: "Секретный уровень за реликвию",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: ["push", "swim", "hook", "glide"],
        bossType: null,
        bossName: ""
      }
    ]
  },
  {
    id: "storm",
    name: "Грозовой край",
    tagline: "Непроглядная тьма, факелы и вспышки молний",
    biome: "storm",
    requires: ["castle"],
    ready: true,
    ability: null,
    levels: [
      {
        id: "storm-1",
        name: "Чёрный порог",
        order: 0,
        kind: "main",
        note: "Тьма и первые факелы: зажигай их клавишей E",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: ["push", "swim", "hook", "glide"],
        bossType: null,
        bossName: ""
      },
      {
        id: "storm-2",
        name: "Тропа огней",
        order: 1,
        kind: "main",
        note: "Цепочка факелов через тьму и пропасти",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: ["push", "swim", "hook", "glide"],
        bossType: null,
        bossName: ""
      },
      {
        id: "storm-3",
        name: "Вспышка в ночи",
        order: 2,
        kind: "main",
        note: "Реликвия на верхнем ярусе под вспышки молний",
        grantsAbility: null,
        hasRelic: true,
        requiredAbilities: ["push", "swim", "hook", "glide"],
        bossType: null,
        bossName: ""
      },
      {
        id: "storm-4",
        name: "Громовой престол",
        order: 3,
        kind: "main",
        note: "Финал Грозового края и Грозовой страж",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: ["push", "swim", "hook", "glide"],
        bossType: "storm",
        bossName: "Грозовой страж"
      },
      {
        id: "storm-secret",
        name: "Тайник во тьме",
        order: 4,
        kind: "secret",
        note: "Секретный уровень за реликвию",
        grantsAbility: null,
        hasRelic: false,
        requiredAbilities: ["push", "swim", "hook", "glide"],
        bossType: null,
        bossName: ""
      }
    ]
  }
];

export function findWorld(worldId) {
  return WORLDS.find(world => world.id === worldId) || null;
}

export function getWorldLevel(worldId, levelId) {
  const world = findWorld(worldId);

  if (!world) {
    return null;
  }

  return world.levels.find(level => level.id === levelId) || null;
}

export function getMainLevels(worldId) {
  const world = findWorld(worldId);

  if (!world) {
    return [];
  }

  return world.levels
    .filter(level => level.kind === "main")
    .sort((a, b) => a.order - b.order);
}
