import { FRAME_TIME, SETTINGS } from "../core/settings.js";
import { canvas } from "../core/canvas.js";
import { state } from "../core/state.js";
import { isPointInRect, keys } from "../core/input.js";
import {
  playSound,
  onSoundChange
} from "../core/sound.js";
import { openSoundPanel } from "../ui/sound-panel.js";
import { openRandomPanel } from "../ui/random-panel.js";
import {
  spawnAbilityCelebration,
  spawnCoinBurst,
  spawnLevelCompleteBurst,
  spawnStompBurst,
  updateEffects
} from "../core/effects.js";
import {
  getCustomLevels,
  getCustomLevel,
  getTestLevel,
  getCustomResults,
  saveCustomLevel,
  saveCustomResult
} from "../core/storage.js";
import { LEVEL_NAMES, LEVEL_META } from "../data/levels/index.js";
import { findWorld, getWorldLevel } from "../data/worlds.js";
import { getLevelData } from "../data/world-rows.js";
import { paginateLevels, sortLevelsByPack } from "../core/level-pack.js";
import { getTaskProgress } from "./tasks.js";
import { installSeriousPack } from "./serious-pack.js";
import { installTrailsPack } from "./trails-pack.js";
import {
  BUILTIN_LEVELS,
  loadLevel,
  updateMovingPlatforms,
  updateFallingPlatforms,
  updateSaws,
  updateCannons
} from "./world.js";
import {
  player,
  hurtPlayer,
  updatePlayer,
  updateCheckpoints,
  updateKeys,
  updateDoors,
  checkSpikes,
  checkSaws
} from "./player.js";
import { updateEnemy, updateBullets } from "./enemies.js";
import {
  handleInteract,
  pullCoins,
  updateAbilityPickups,
  updatePushBlocks,
  updateRelics,
  updateTimedGates,
  updateMovingSpikes
} from "./mechanics.js";
import { intersects, clamp } from "./collision.js";
import { updateBoss } from "./boss.js";
import {
  calculateLevelStars,
  recordLevelCompletion,
  getProgressOverview,
  getContinueLevelIndex,
  getLevelProgress
} from "./progress.js";
import { drawGame } from "./render.js";
import { getShopLayout } from "./render/shop.js";
import {
  createAbilityFlags,
  normalizeAbilityFlags
} from "../data/abilities.js";
import { loadProfile, saveProfile } from "../core/profile.js";
import {
  applyLevelResult,
  buyUpgrade,
  countBeams,
  getShopView,
  getWorldMapView,
  isLevelUnlocked,
  talkToKeeper,
  unlockShopFeature
} from "./big-world.js";
import { enterHub, updateHub } from "./hub.js";
import { activateHubObject } from "./hub-data.js";
import { advanceDialogue, isDialogueOpen, openDialogue } from "./dialogue.js";
import { getAccount, getActiveAccountId } from "../core/accounts.js";
import { stepLightning } from "./lightning.js";
import {
  ensureAccountSession,
  switchPlayer
} from "../core/account-session.js";
import {
  startAbilityCelebration,
  stepAbilityCelebration
} from "./celebration.js";
import { createRandomLabyrinthLevel } from "./random-labyrinth.js";

// ============================================
// ПРАВИЛА ИГРЫ, ЭКРАНЫ И ГЛАВНЫЙ ЦИКЛ
// ============================================

// "menu" | "levels" | "custom" | "playing"
// Экран, выбранная кнопка и заголовки лежат в state.

// Свои уровни в меню и номер страницы
let customLevelsCache = [];
let randomLabyrinthRun = null;
let customPage = 0;
const CUSTOM_PAGE_SIZE = 4;

// Точки карты кампании. Восемь уровней идут змейкой слева направо.
const LEVEL_MAP_NODES = [
  { x: 120, y: 360 },
  { x: 225, y: 300 },
  { x: 330, y: 350 },
  { x: 435, y: 285 },
  { x: 540, y: 340 },
  { x: 645, y: 275 },
  { x: 750, y: 330 },
  { x: 855, y: 265 }
];

// ============================================
// ЭКРАНЫ
// ============================================

function setState(nextState) {
  state.gameState = nextState;
  state.uiIndex = 0;
  rebuildUi();
}

function rebuildUi() {
  if (state.gameState === "playing") {
    state.uiIndex = 0;
  }

  state.uiButtons = [];
  state.uiTitle = "";
  state.uiSubtitle = "";
  state.uiHint = "";
  state.uiMessage = "";

  // Экранные кнопки нужны в игре и в хабе
  document.body.classList.toggle(
    "touch-game",
    state.gameState === "playing" || state.gameState === "hub"
  );

  if (state.gameState === "hub") {
    state.uiTitle = "";
    state.uiSubtitle = "";
    state.uiHint = "";
    state.uiButtons = [];
    return;
  }

  if (state.gameState === "menu") {
    state.uiTitle = "StudyPlatformer";
    state.uiSubtitle = "Играем и учимся делать уровни";
    state.uiHint = "← → ↑ ↓ — выбор    Enter или клик — ОК    M — звук";

    const overview = getProgressOverview();
    const primaryLabel =
      overview.completed === 0
        ? "Играть"
        : overview.completed >= overview.totalLevels
          ? "Начать заново"
          : "Продолжить";

    const account = getAccount(getActiveAccountId());
    const player = account ? `Игрок: ${account.name} · ` : "";

    state.uiMessage =
      `${player}` +
      `Своих уровней: ${getCustomLevels().length}` +
      ` · готовых: ${overview.completed}/${overview.totalLevels}` +
      ` · ★ ${overview.stars}/${overview.maxStars}`;

    const specs = [
      { action: "bigworld", label: "Большой мир" },
      { action: "randomLabyrinth", label: "Случайный лабиринт" },
      { action: "bossTraining", label: "Тренировка боссов" },
      { action: "play", label: primaryLabel },
      { action: "levels", label: "Уровни" },
      { action: "custom", label: "Мои уровни" },
      { action: "tasks", label: "Задания урока" },
      { action: "stats", label: "Достижения" },
      { action: "settings", label: "Настройки уровней" },
      { action: "editor", label: "Редактор уровней" },
      { action: "skins", label: "Скины героя" },
      { action: "changeAccount", label: "Сменить игрока" },
      { action: "sound", label: "Звук" }
    ];

    state.uiButtons = layoutMenuButtons(specs);
    return;
  }

  if (state.gameState === "levels") {
    if (state.worldMapWorldId) {
      const view = getWorldMapView(state.profile, state.worldMapWorldId);

      if (!view) {
        state.worldMapWorldId = null;
        rebuildUi();
        return;
      }

      state.uiTitle = view.world.name.toUpperCase();
      state.uiSubtitle = `${view.subtitle} · ${view.world.tagline}`;
      state.uiHint = "← → — выбор    Enter — играть    Esc — назад";

      const specs = view.levels.map((level, index) => ({
        action: "startWorldLevel",
        worldId: state.worldMapWorldId,
        levelId: level.id,
        kind: level.kind,
        levelIndex: index,
        label: level.name,
        note: level.note,
        completed: level.cleared,
        unlocked: level.unlocked,
        locked: !level.unlocked,
        stars: level.stars
      }));

      specs.push({ action: "back", label: "Назад" });
      state.uiButtons = layoutLevelMapButtons(specs);
      return;
    }

    state.uiTitle = "КАРТА КАМПАНИИ";

    const overview = getProgressOverview();

    state.uiSubtitle =
      `${LEVEL_NAMES.length} уровней · пройдено ${overview.completed}/${overview.totalLevels} · ★ ${overview.stars}/${overview.maxStars}`;
    state.uiHint = "← → или ↑ ↓ — выбор    Enter — играть    Esc — назад";

    const specs = LEVEL_NAMES.map((name, index) => {
      const record = getLevelProgress(index);
      const completed = Boolean(record && record.completed);
      const previousCompleted =
        index === 0 || Boolean(getLevelProgress(index - 1)?.completed);
      const unlocked = completed || previousCompleted;
      const meta = LEVEL_META[index] || { author: "", note: "" };

      return {
        action: "startLevel",
        levelIndex: index,
        label: name,
        completed,
        unlocked,
        locked: !unlocked,
        stars: record ? record.stars : 0,
        bestTimeFrames: record ? record.bestTimeFrames : null,
        bestLives: record ? record.bestLives : 0,
        author: meta.author,
        note: meta.note
      };
    });

    specs.push({ action: "back", label: "Назад" });

    state.uiButtons = layoutLevelMapButtons(specs);
    return;
  }

  if (state.gameState === "tasks") {
    const levels = sortLevelsByPack(getCustomLevels());
    const tasks = getTaskProgress(levels, getCustomResults());
    const done = tasks.filter(task => task.done).length;

    state.uiTitle = "ЗАДАНИЯ УРОКА";
    state.uiSubtitle = `Выполнено: ${done} из ${tasks.length}`;
    state.uiHint = "↑ ↓ ← → — выбор    Esc — назад";

    const specs = tasks.map(task => ({
      action: "taskInfo",
      label: `${task.done ? "✓" : "○"} ${task.title}`,
      sub: task.done
        ? `Готово: «${task.level.name}»` +
          (task.level.author ? ` · ${task.level.author}` : "")
        : task.hint
    }));

    specs.push({ action: "back", label: "Назад" });

    state.uiButtons = layoutLevelButtons(specs);
    return;
  }

  if (state.gameState === "stats") {
    state.uiTitle = "ДОСТИЖЕНИЯ";
    state.uiSubtitle = "Прогресс, рекорды и коллекция";
    state.uiHint = "Esc — назад";
    state.uiButtons = layoutButtons(
      [{ action: "back", label: "Назад" }],
      468,
      220,
      40,
      0
    );
    return;
  }

  if (state.gameState === "custom") {
    state.uiTitle = "МОИ УРОВНИ";
    state.uiSubtitle = "Сохранены в этом браузере";
    state.uiHint = "↑ ↓ — выбор    Enter — играть    Esc — назад";

    const pages = paginateLevels(customLevelsCache, CUSTOM_PAGE_SIZE);
    const totalPages = pages.length;

    customPage = clamp(customPage, 0, totalPages - 1);

    const pageLevels = pages[customPage] || [];

    const specs = pageLevels.map(level => ({
      action: "playCustom",
      levelId: level.id,
      label: level.name,
      sub: `${level.pack ? level.pack + " · " : ""}${level.rows[0].length} × ${level.rows.length}`,
      author: level.author || "",
      note: level.note || ""
    }));

    if (customLevelsCache.length === 0) {
      state.uiMessage = "Пока пусто. Создай уровень в редакторе и сохрани его.";
    }

    if (totalPages > 1) {
      const pageLabel =
        customPage + 1 < totalPages
          ? `Страница ${customPage + 1} из ${totalPages}  →`
          : `←  Страница ${customPage + 1} из ${totalPages}`;

      specs.push({
        action: "customPage",
        label: pageLabel
      });
    }

    specs.push({ action: "back", label: "Назад" });

    const top = customLevelsCache.length === 0 ? 255 : 155;

    state.uiButtons = layoutButtons(specs, top, 390, 44, 9);
    return;
  }

  if (state.gameState === "playing") {
    if (state.paused) {
      state.uiTitle = "ПАУЗА";
      state.uiSubtitle =
        state.levelSource === "random" ? state.currentLevelNote : "";
      state.uiHint = "P или Esc — продолжить    Q — в меню    R — заново";

      const pauseSpecs = [
        { action: "resume", label: "Продолжить" },
        { action: "restart", label: "Начать уровень заново" }
      ];

      if (state.levelSource === "bigworld") {
        pauseSpecs.push({ action: "toHub", label: "Вернуться в хаб" });
      }

      pauseSpecs.push({ action: "menu", label: "В главное меню" });

      state.uiButtons = layoutButtons(pauseSpecs, 285, 360, 48, 12);
    }

    if (state.gameOver) {
      state.uiTitle = "ИГРА ОКОНЧЕНА";
      state.uiSubtitle = "Жизни закончились. Попробуй ещё раз!";
      state.uiHint = "R — заново    Esc — в меню";

      const specs = [
        { action: "restart", label: "Начать заново" },
        { action: "menu", label: "В главное меню" }
      ];

      if (state.levelSource === "test") {
        specs.push({ action: "backToEditor", label: "Вернуться в редактор" });
      }

      state.uiButtons = layoutButtons(specs, 300, 360, 48, 12);
    }

    if (state.gameFinished) {
      const isRandom = state.levelSource === "random";
      state.uiTitle =
        state.levelSource === "test"
          ? "ПРОВЕРКА ПРОЙДЕНА!"
          : isRandom
            ? "ЛАБИРИНТ ПРОЙДЕН!"
            : "ИГРА ПРОЙДЕНА!";
      state.uiSubtitle = `Итоговые очки: ${state.score}`;
      state.uiHint = "Enter — выбранная кнопка    Esc — в меню";

      const specs = isRandom
        ? [
            { action: "newRandom", label: "Ещё лабиринт" },
            randomLabyrinthRun?.savedId
              ? { action: "savedRandom", label: "Сохранено в Мои уровни" }
              : { action: "saveRandom", label: "Сохранить в Мои уровни" },
            { action: "menu", label: "В главное меню" }
          ]
        : [
            { action: "menu", label: "В главное меню" },
            { action: "playAgain", label: "Играть снова" }
          ];

      if (state.levelSource === "test") {
        specs.push({ action: "backToEditor", label: "Вернуться в редактор" });
      }

      state.uiButtons = layoutButtons(specs, 300, 360, 48, 12);
    }
  }
}

function layoutMenuButtons(specs) {
  const columns = 2;
  const width = 330;
  const dense = specs.length > 12;
  const height = dense ? 36 : 40;
  const gapX = 16;
  const gapY = dense ? 6 : 8;
  const top = 184;
  const left = (canvas.width - width * columns - gapX) / 2;

  return specs.map((spec, index) => ({
    action: spec.action,
    label: spec.label,
    sub: spec.sub || "",
    levelIndex: spec.levelIndex,
    levelId: spec.levelId,
    author: spec.author || "",
    note: spec.note || "",
    rect: {
      x: left + (index % columns) * (width + gapX),
      y: top + Math.floor(index / columns) * (height + gapY),
      w: width,
      h: height
    }
  }));
}

function layoutButtons(specs, top, width, height, gap) {
  const buttonWidth = width || 380;
  const buttonHeight = height || 46;
  const buttonGap = gap === undefined ? 10 : gap;
  const left = (canvas.width - buttonWidth) / 2;

  return specs.map((spec, index) => ({
    action: spec.action,
    label: spec.label,
    sub: spec.sub || "",
    levelIndex: spec.levelIndex,
    levelId: spec.levelId,
    author: spec.author || "",
    note: spec.note || "",
    rect: {
      x: left,
      y: top + index * (buttonHeight + buttonGap),
      w: buttonWidth,
      h: buttonHeight
    }
  }));
}

function layoutLevelButtons(specs) {
  const columns = 2;
  const width = 430;
  const height = 54;
  const gapX = 20;
  const gapY = 6;
  const top = 150;
  const left =
    (canvas.width - width * columns - gapX) / 2;

  return specs.map((spec, index) => ({
    action: spec.action,
    label: spec.label,
    sub: spec.sub || "",
    levelIndex: spec.levelIndex,
    levelId: spec.levelId,
    author: spec.author || "",
    note: spec.note || "",
    rect: {
      x: left + (index % columns) * (width + gapX),
      y: top + Math.floor(index / columns) * (height + gapY),
      w: width,
      h: height
    }
  }));
}

function layoutLevelMapButtons(specs) {
  const levels = specs.filter(
    spec => spec.action === "startLevel" || spec.action === "startWorldLevel"
  );
  const back = specs.find(spec => spec.action === "back");

  const buttons = levels.map((spec, index) => {
    const node = LEVEL_MAP_NODES[index] || LEVEL_MAP_NODES[0];

    return {
      action: spec.action,
      worldId: spec.worldId || null,
      kind: spec.kind || "main",
      label: spec.label,
      sub: spec.sub || "",
      levelIndex: spec.levelIndex,
      levelId: spec.levelId,
      author: spec.author || "",
      note: spec.note || "",
      completed: Boolean(spec.completed),
      unlocked: Boolean(spec.unlocked),
      locked: Boolean(spec.locked),
      stars: spec.stars || 0,
      bestTimeFrames: spec.bestTimeFrames ?? null,
      bestLives: spec.bestLives || 0,
      nodeX: node.x,
      nodeY: node.y,
      rect: {
        x: node.x - 34,
        y: node.y - 34,
        w: 68,
        h: 68
      }
    };
  });

  if (back) {
    buttons.push({
      ...back,
      rect: { x: 790, y: 420, w: 140, h: 36 }
    });
  }

  return buttons;
}

function openCustomScreen() {
  customLevelsCache = sortLevelsByPack(getCustomLevels());
  customPage = 0;
  setState("custom");
}

// ============================================
// ЗАПУСК ИГРЫ
// ============================================

function resetBigWorldState() {
  state.abilityCelebration = null;
  state.bigWorld = null;
  state.tuning = null;
  state.worldMapWorldId = null;
  state.dialogue = null;
  state.shopOpen = false;
  state.shopIndex = 0;
  state.hubNearby = null;
  state.lastBigWorldReward = null;
}


const BOSS_TRAINING_TYPES = [
  { type: "default", name: "БОСС", biome: "grass" },
  { type: "snow", name: "ЛЕДЯНОЙ СТРАЖ", biome: "snow" },
  { type: "caves", name: "ХРАНИТЕЛЬ ГЛУБИН", biome: "caves" },
  { type: "sky", name: "НЕБЕСНЫЙ СТРАЖ", biome: "sky" },
  { type: "castle", name: "КАМЕННЫЙ СТРАЖ", biome: "castle" },
  { type: "king", name: "КАМЕННЫЙ КОРОЛЬ", biome: "castle" },
  { type: "storm", name: "ГРОЗОВОЙ СТРАЖ", biome: "storm" }
];

function trainingRows() {
  const rows = Array.from({ length: 14 }, () => ".".repeat(40).split(""));
  for (let y = 11; y < 14; y++) {
    for (let x = 0; x < 40; x++) rows[y][x] = "G";
  }
  rows[10][8] = "P";
  rows[10][10] = "F";
  rows[10][21] = "Z";
  rows[10][37] = "X";
  return rows.map(row => row.join(""));
}

function startRandomLabyrinth(options = {}) {
  const level = createRandomLabyrinthLevel(options.seed, options);

  randomLabyrinthRun = {
    level,
    options: {
      size: options.size || "auto",
      complexity: options.complexity || "auto",
      biome: options.biome || "auto"
    },
    savedId: null
  };
  clearOneShotInput();
  startSingleLevel(level, "random", null);
}

function startBossTraining(index = 0) {
  const entry = BOSS_TRAINING_TYPES[index] || BOSS_TRAINING_TYPES[0];
  resetBigWorldState();
  state.abilities = createAbilityFlags(true);
  state.gameLevels = [{
    id: null,
    name: `Тренировка: ${entry.name}`,
    rows: trainingRows(),
    water: null,
    settingsKey: null,
    biome: entry.biome,
    bossType: entry.type,
    bossName: entry.name,
    author: "",
    note: `1–${BOSS_TRAINING_TYPES.length} — сменить босса, Esc — меню`,
    trainingIndex: index
  }];
  state.levelSource = "training";
  state.score = 0;
  state.gameState = "playing";
  state.paused = false;
  state.gameOver = false;
  state.gameFinished = false;
  loadLevel(0);
  rebuildUi();
}

function startBuiltinGame(levelIndex) {
  resetBigWorldState();
  state.abilities = createAbilityFlags(false);
  state.gameLevels = BUILTIN_LEVELS;
  state.levelSource = "builtin";
  state.score = 0;
  state.gameState = "playing";
  state.paused = false;
  state.gameOver = false;
  state.gameFinished = false;
  loadLevel(levelIndex);
  rebuildUi();
}

function startCustomGame(levelId) {
  const level = getCustomLevel(levelId);

  if (!level) {
    rebuildUi();
    state.uiMessage = "Не удалось найти уровень. Открой редактор и сохрани его снова.";
    return;
  }

  startSingleLevel(level, "custom", `custom:${levelId}`);
}

function startTestGame() {
  const level = getTestLevel();

  if (!level) {
    setState("menu");
    return;
  }

  startSingleLevel(level, "test", null);
}

function startSingleLevel(level, source, settingsKey) {
  resetBigWorldState();
  state.abilities = normalizeAbilityFlags(level.abilities, true);
  state.gameLevels = [{
    id: level.id || null,
    name: level.name,
    rows: level.rows,
    water: level.water || null,
    settingsKey: settingsKey || null,
    biome: level.biome || "grass",
    bossType: level.bossType || "default",
    author: level.author || "",
    note: level.note || "",
    dark: level.dark === true
  }];
  state.levelSource = source;
  state.score = 0;
  state.gameState = "playing";
  state.paused = false;
  state.gameOver = false;
  state.gameFinished = false;
  loadLevel(0);
  rebuildUi();
}

function startBigWorldLevel(worldId, levelId) {
  const world = findWorld(worldId);
  const levelMeta = getWorldLevel(worldId, levelId);
  const levelData = levelMeta ? getLevelData(levelId) : null;
  const rows = levelData ? levelData.rows : null;
  const profile = loadProfile();

  if (
    !world ||
    !levelMeta ||
    !levelData ||
    !rows ||
    !isLevelUnlocked(profile, worldId, levelId)
  ) {
    playSound("deny");
    rebuildUi();
    return;
  }

  resetBigWorldState();

  const unlocked = world.biome === "storm"
    ? unlockShopFeature(profile, "darkLevel")
    : { profile, gained: false };

  if (unlocked.gained) {
    saveProfile(unlocked.profile);
  }

  state.profile = unlocked.profile;
  state.abilities = { ...unlocked.profile.abilities };
  state.gameLevels = [{
    id: levelId,
    name: levelMeta.name,
    rows,
    water: levelData.water || null,
    settingsKey: null,
    biome: world.biome,
    bossType: levelMeta.bossType || "default",
    bossName: levelMeta.bossName || "",
    author: "",
    note: levelMeta.note || ""
  }];
  state.levelSource = "bigworld";
  state.bigWorld = { worldId, levelId };
  state.worldMapWorldId = worldId;
  state.score = 0;
  state.gameState = "playing";
  state.paused = false;
  state.gameOver = false;
  state.gameFinished = false;
  loadLevel(0);
  rebuildUi();
}

function openWorldMap(worldId) {
  resetBigWorldState();
  state.abilities = createAbilityFlags(false);
  state.worldMapWorldId = worldId;
  setState("levels");
}

function restartCurrentLevel() {
  state.score = state.scoreAtLevelStart;
  state.paused = false;
  state.gameOver = false;
  state.gameFinished = false;
  state.gameState = "playing";
  loadLevel(state.currentLevelIndex);
  rebuildUi();
}

function goToMenu() {
  state.paused = false;
  state.gameOver = false;
  state.gameFinished = false;
  state.levelComplete = false;
  state.jumpPressed = false;
  state.currentBiome = "grass";
  resetBigWorldState();
  state.abilities = createAbilityFlags(false);
  setState("menu");
}

// ============================================
// КНОПКИ И КЛАВИАТУРА В МЕНЮ
// ============================================

function activateButton(button) {
  if (!button) {
    return;
  }

  playSound("click");

  if (button.action === "bigworld") {
    enterHub();
    rebuildUi();
    return;
  }

  if (button.action === "randomLabyrinth") {
    openRandomPanel(options => startRandomLabyrinth(options));
    return;
  }

  if (button.action === "newRandom") {
    startRandomLabyrinth({
      ...(randomLabyrinthRun?.options || {}),
      seed: undefined
    });
    return;
  }

  if (button.action === "saveRandom") {
    if (!randomLabyrinthRun || randomLabyrinthRun.savedId) {
      playSound("deny");
      return;
    }

    const level = randomLabyrinthRun.level;
    const saved = saveCustomLevel({
      name: level.name,
      rows: level.rows,
      water: level.water,
      biome: level.biome,
      author: "Генератор",
      note: level.note,
      abilities: level.abilities,
      dark: false
    });

    if (!saved) {
      playSound("deny");
      return;
    }

    randomLabyrinthRun.savedId = saved.id;
    customLevelsCache = sortLevelsByPack(getCustomLevels());
    playSound("buy");
    rebuildUi();
    return;
  }

  if (button.action === "savedRandom") {
    playSound("click");
    return;
  }

  if (button.action === "bossTraining") {
    startBossTraining(0);
    return;
  }

  if (button.action === "play") {
    startBuiltinGame(getContinueLevelIndex());
    return;
  }

  if (button.action === "levels") {
    setState("levels");
    return;
  }

  if (button.action === "custom") {
    openCustomScreen();
    return;
  }

  if (button.action === "stats") {
    setState("stats");
    return;
  }

  if (button.action === "tasks") {
    setState("tasks");
    return;
  }

  if (button.action === "editor") {
    window.location.href = "editor.html";
    return;
  }

  if (button.action === "skins") {
    window.location.href = "skin.html";
    return;
  }

  if (button.action === "changeAccount") {
    switchPlayer("index.html");
    return;
  }

  if (button.action === "settings") {
    window.location.href = "settings.html";
    return;
  }

  if (button.action === "backToEditor") {
    // Вкладку проверки открыл редактор — просто закрываем её.
    if (window.opener && !window.opener.closed) {
      window.close();
      return;
    }

    window.location.href = "editor.html";
    return;
  }

  if (button.action === "sound") {
    openSoundPanel();
    return;
  }

  if (button.action === "startLevel") {
    if (button.locked) {
      return;
    }

    startBuiltinGame(button.levelIndex);
    return;
  }

  if (button.action === "startWorldLevel") {
    if (button.locked) {
      return;
    }

    startBigWorldLevel(button.worldId, button.levelId);
    return;
  }

  if (button.action === "playCustom") {
    startCustomGame(button.levelId);
    return;
  }

  if (button.action === "customPage") {
    const pages = paginateLevels(customLevelsCache, CUSTOM_PAGE_SIZE).length;

    customPage = customPage + 1 < pages ? customPage + 1 : 0;
    state.uiIndex = 0;
    rebuildUi();
    return;
  }

  if (button.action === "back") {
    if (state.worldMapWorldId) {
      enterHub();
      rebuildUi();
      return;
    }

    setState("menu");
    return;
  }

  if (button.action === "toHub") {
    state.paused = false;
    enterHub();
    rebuildUi();
    return;
  }

  if (button.action === "resume") {
    state.paused = false;
    rebuildUi();
    return;
  }

  if (button.action === "restart") {
    restartCurrentLevel();
    return;
  }

  if (button.action === "menu") {
    goToMenu();
    return;
  }

  if (button.action === "playAgain") {
    if (state.levelSource === "builtin") {
      startBuiltinGame(0);
    } else if (state.levelSource === "custom") {
      restartCurrentLevel();
    } else if (state.levelSource === "random") {
      startRandomLabyrinth();
    } else {
      startTestGame();
    }

    return;
  }
}

function updateUiInput() {
  const count = state.uiButtons.length;

  if (count === 0) {
    return;
  }

  let hovered = -1;

  if (state.mouseMoved && state.mouseOnCanvas) {
    for (let i = 0; i < count; i++) {
      if (isPointInRect(state.mouseX, state.mouseY, state.uiButtons[i].rect)) {
        hovered = i;
        break;
      }
    }

    if (hovered >= 0) {
      state.uiIndex = hovered;
    }
  }

  if (state.gameState === "levels") {
    if (state.leftPressed || state.upPressed) {
      state.uiIndex = (state.uiIndex - 1 + count) % count;
    }

    if (state.rightPressed || state.downPressed) {
      state.uiIndex = (state.uiIndex + 1) % count;
    }
  } else if (state.gameState === "menu") {
    const columns = 2;
    const row = Math.floor(state.uiIndex / columns);
    const column = state.uiIndex % columns;

    if (state.leftPressed && column > 0) {
      state.uiIndex -= 1;
    }

    if (
      state.rightPressed &&
      column < columns - 1 &&
      state.uiIndex + 1 < count
    ) {
      state.uiIndex += 1;
    }

    if (state.upPressed && row > 0) {
      state.uiIndex -= columns;
    }

    if (state.downPressed) {
      const next = state.uiIndex + columns;

      if (next < count) {
        state.uiIndex = next;
      }
    }
  } else if (state.gameState === "tasks") {
    const columns = 2;

    if (state.leftPressed && state.uiIndex % columns > 0) {
      state.uiIndex -= 1;
    }

    if (
      state.rightPressed &&
      state.uiIndex % columns < columns - 1 &&
      state.uiIndex + 1 < count
    ) {
      state.uiIndex += 1;
    }

    if (state.upPressed && state.uiIndex - columns >= 0) {
      state.uiIndex -= columns;
    }

    if (state.downPressed) {
      const next = state.uiIndex + columns;

      if (next < count) {
        state.uiIndex = next;
      } else if (count % columns === 1 && state.uiIndex === count - 2) {
        state.uiIndex = count - 1;
      }
    }
  } else {
    if (state.upPressed) {
      state.uiIndex = (state.uiIndex - 1 + count) % count;
    }

    if (state.downPressed) {
      state.uiIndex = (state.uiIndex + 1) % count;
    }
  }

  state.uiIndex = clamp(state.uiIndex, 0, count - 1);

  if (state.confirmPressed) {
    activateButton(state.uiButtons[state.uiIndex]);
    state.confirmPressed = false;
    return;
  }

  if (state.clickPressed) {
    state.clickPressed = false;

    if (hovered >= 0) {
      activateButton(state.uiButtons[hovered]);
    }
  }
}

// Сбрасываем нажатия, которые уже обработаны в этом кадре.
function clearOneShotInput() {
  state.confirmPressed = false;
  state.backPressed = false;
  state.pausePressed = false;
  state.restartPressed = false;
  state.menuPressed = false;
  state.clickPressed = false;
  state.upPressed = false;
  state.downPressed = false;
  state.leftPressed = false;
  state.rightPressed = false;
  state.interactPressed = false;
  state.mouseMoved = false;
}

// ============================================
// ГЛАВНЫЙ ШАГ ИГРЫ
// ============================================

function completeLevel() {
  if (state.levelComplete) {
    return;
  }

  const result = {
    frames: state.levelTimerFrames,
    lives: state.lives,
    coins: state.coinsTaken,
    coinsTotal: state.coinsTotal,
    startLives: SETTINGS.startLives
  };

  const stars = calculateLevelStars(result);

  if (state.levelSource === "builtin") {
    state.lastLevelResult = recordLevelCompletion(state.currentLevelIndex, result);
  }

  if (state.levelSource === "bigworld" && state.bigWorld) {
    const { profile, gains } = applyLevelResult(
      state.profile,
      state.bigWorld.worldId,
      state.bigWorld.levelId,
      { coins: state.coinsTaken, stars }
    );

    state.profile = profile;
    saveProfile(profile);
    state.lastBigWorldReward = gains;
    state.lastLevelResult = {
      saved: false,
      stars: stars,
      newBestTime: false,
      bestTimeFrames: null,
      bestLives: state.lives,
      bestCoins: state.coinsTaken,
      startLives: SETTINGS.startLives
    };
  }

  // Свой уровень: запоминаем прохождение для заданий урока
  if (state.levelSource === "custom" && state.currentLevelId) {
    saveCustomResult(state.currentLevelId, {
      frames: state.levelTimerFrames,
      bossDefeated: state.bossDefeated
    });
  }

  if (!state.lastLevelResult) {
    state.lastLevelResult = {
      saved: false,
      stars: stars,
      newBestTime: false,
      bestTimeFrames: null,
      bestLives: state.lives,
      bestCoins: state.coinsTaken,
      startLives: SETTINGS.startLives
    };
  }

  state.levelComplete = true;
  state.levelCompleteTimer = SETTINGS.levelTransitionDelay;
  playSound("win");
  spawnLevelCompleteBurst(
    player.x + player.w / 2,
    player.y + player.h / 2,
    canvas.width,
    canvas.height
  );
}

function updateShopInput() {
  const view = getShopView(state.profile);
  const count = view.length;

  if (count === 0) {
    state.shopOpen = false;
    return;
  }

  state.shopIndex = Math.max(0, Math.min(count - 1, state.shopIndex));

  if (state.pausePressed || state.backPressed) {
    state.shopOpen = false;
    return;
  }

  if (state.upPressed) {
    state.shopIndex = (state.shopIndex - 1 + count) % count;
  }

  if (state.downPressed) {
    state.shopIndex = (state.shopIndex + 1) % count;
  }

  // Мышь и тап: выбор строки по координатам; «Назад» и клик
  // мимо панели закрывают лавку.
  let clickedRow = -1;

  if (state.clickPressed && state.mouseOnCanvas) {
    const layout = getShopLayout(canvas.width, canvas.height, count);

    for (const rect of layout.rows) {
      if (isPointInRect(state.mouseX, state.mouseY, rect)) {
        clickedRow = rect.index;
        break;
      }
    }

    if (clickedRow >= 0) {
      if (clickedRow !== state.shopIndex) {
        // Первый клик/тап выбирает строку, повторный по ней — покупает.
        state.shopIndex = clickedRow;
        clickedRow = -1;
      }
    } else if (
      isPointInRect(state.mouseX, state.mouseY, layout.close) ||
      !isPointInRect(state.mouseX, state.mouseY, layout.panel)
    ) {
      state.shopOpen = false;
      return;
    }
  }

  if (state.confirmPressed || state.interactPressed || clickedRow >= 0) {
    const row = view[state.shopIndex];

    if (row) {
      const result = buyUpgrade(state.profile, row.id);

      if (result.ok) {
        state.profile = result.profile;
        saveProfile(state.profile);
        playSound("buy");
      } else {
        playSound("deny");
      }
    }
  }
}

function updateHubFlow() {
  if (isDialogueOpen()) {
    if (state.pausePressed) {
      state.dialogue = null;
      clearOneShotInput();
      return;
    }

    if (state.confirmPressed || state.interactPressed || state.clickPressed) {
      const result = advanceDialogue();

      if (result && result.after === "shop") {
        state.shopOpen = true;
        state.shopIndex = 0;
      }
    }

    clearOneShotInput();
    return;
  }

  if (state.shopOpen) {
    updateShopInput();
    clearOneShotInput();
    return;
  }

  if (state.backPressed || state.menuPressed || state.pausePressed) {
    clearOneShotInput();
    goToMenu();
    return;
  }

  const { activated } = updateHub();

  // Финальная сцена: с пятью лучами Смотритель благодарит игрока один раз.
  if (
    countBeams(state.profile) >= 5 &&
    !(state.profile.story?.seen || []).includes("finale")
  ) {
    const { profile, line } = talkToKeeper(state.profile);
    state.profile = profile;
    saveProfile(profile);
    openDialogue("Смотритель", [line.text]);
    clearOneShotInput();
    return;
  }

  if (activated) {
    const action = activateHubObject(activated, state.profile);

    if (action?.kind === "world") {
      state.worldMapWorldId = action.worldId;
      clearOneShotInput();
      setState("levels");
      return;
    }

    if (action?.kind === "classic") {
      state.worldMapWorldId = null;
      clearOneShotInput();
      setState("levels");
      return;
    }

    if (action?.kind === "keeper") {
      const { profile, line } = talkToKeeper(state.profile);
      state.profile = profile;
      saveProfile(profile);
      openDialogue("Смотритель", [line.text]);
    } else if (action?.kind === "shop") {
      state.shopOpen = true;
      state.shopIndex = 0;
    } else if (action?.kind === "message") {
      openDialogue(action.speaker || "Смотритель", action.lines);
    }
  }

  clearOneShotInput();
}

function updateGame() {
  if (state.gameState === "playing" && state.levelSource === "training") {
    for (let index = 0; index < BOSS_TRAINING_TYPES.length; index++) {
      if (keys[`Digit${index + 1}`]) {
        startBossTraining(index);
        return;
      }
    }
  }

  // ------ ХАБ «ПЕРЕКРЁСТОК» ------
  if (state.gameState === "hub") {
    updateHubFlow();
    return;
  }

  // ------ ЭКРАНЫ МЕНЮ ------
  if (state.gameState !== "playing") {
    updateUiInput();

    if (state.backPressed) {
      state.backPressed = false;

      if (state.gameState === "levels" && state.worldMapWorldId) {
        enterHub();
        rebuildUi();
      } else if (
        state.gameState === "levels" ||
        state.gameState === "custom" ||
        state.gameState === "tasks" ||
        state.gameState === "stats"
      ) {
        setState("menu");
      }
    }

    state.jumpPressed = false;
    clearOneShotInput();
    return;
  }

  // ------ ПРАЗДНИК СПОСОБНОСТИ ------
  if (state.abilityCelebration) {
    stepAbilityCelebration();
    updateEffects();
    state.jumpPressed = false;
    clearOneShotInput();
    return;
  }

  // ------ ПАУЗА ------
  if (
    (state.pausePressed || state.backPressed) &&
    !state.gameOver &&
    !state.gameFinished &&
    !state.levelComplete
  ) {
    state.paused = !state.paused;
    state.jumpPressed = false;
    state.pausePressed = false;
    state.backPressed = false;
    rebuildUi();
  } else {
    state.pausePressed = false;

    if (!state.gameOver && !state.gameFinished) {
      state.backPressed = false;
    }
  }

  if (state.paused) {
    if (state.uiButtons.length === 0) {
      rebuildUi();
    }

    updateUiInput();

    if (state.restartPressed) {
      state.restartPressed = false;
      restartCurrentLevel();
      clearOneShotInput();
      return;
    }

    if (state.menuPressed) {
      clearOneShotInput();
      goToMenu();
      return;
    }

    state.jumpPressed = false;
    clearOneShotInput();
    return;
  }

  // ------ ПРОИГРЫШ ------
  if (state.gameOver) {
    if (state.uiButtons.length === 0) {
      rebuildUi();
    }

    if (state.backPressed) {
      clearOneShotInput();
      goToMenu();
      return;
    }

    updateUiInput();

    if (state.restartPressed) {
      state.restartPressed = false;
      restartCurrentLevel();
      clearOneShotInput();
      return;
    }

    if (state.menuPressed) {
      clearOneShotInput();
      goToMenu();
      return;
    }

    state.jumpPressed = false;
    clearOneShotInput();
    return;
  }

  // ------ ФИНАЛ ------
  if (state.gameFinished) {
    if (state.uiButtons.length === 0) {
      rebuildUi();
    }

    if (state.backPressed) {
      clearOneShotInput();
      goToMenu();
      return;
    }

    updateUiInput();

    if (state.menuPressed) {
      clearOneShotInput();
      goToMenu();
      return;
    }

    state.jumpPressed = false;
    clearOneShotInput();
    return;
  }

  // ------ ВЫХОД В МЕНЮ ВО ВРЕМЯ ИГРЫ ------
  if (state.menuPressed) {
    clearOneShotInput();
    goToMenu();
    return;
  }

  // ------ ПЕРЕЗАПУСК УРОВНЯ ------
  if (state.restartPressed) {
    state.restartPressed = false;
    restartCurrentLevel();
    clearOneShotInput();
    return;
  }

  // ------ ПРОХОЖДЕНИЕ УРОВНЯ ------
  if (state.levelComplete) {
    state.levelCompleteTimer -= 1;

    if (state.levelCompleteTimer <= 0) {
      if (state.levelSource === "bigworld" && state.bigWorld) {
        openWorldMap(state.bigWorld.worldId);
      } else if (state.currentLevelIndex + 1 < state.gameLevels.length) {
        loadLevel(state.currentLevelIndex + 1);
      } else {
        state.gameFinished = true;
        rebuildUi();
      }
    }

    clearOneShotInput();
    return;
  }

  // ------ ОБЫЧНАЯ ИГРА ------
  state.hurtThisFrame = false;
  state.levelTimerFrames += 1;

  if (state.currentBiome === "storm") {
    const nextLightning = stepLightning(
      {
        timer: state.lightningTimer,
        flash: state.lightningFlash,
        seed: state.lightningSeed
      },
      true
    );
    state.lightningTimer = nextLightning.timer;
    state.lightningFlash = nextLightning.flash;
    state.lightningSeed = nextLightning.seed;

    if (nextLightning.struck) {
      playSound("thunder");
    }
  } else if (state.lightningFlash || state.lightningTimer) {
    state.lightningTimer = 0;
    state.lightningFlash = 0;
  }

  if (state.bossMessageTimer > 0) {
    state.bossMessageTimer -= 1;
  }

  updateMovingPlatforms();
  updateSaws();
  updateTimedGates();
  updateMovingSpikes();
  handleInteract(player);
  updatePlayer();
  updatePushBlocks(player);

  const pickupEvents = updateAbilityPickups(player);

  if (pickupEvents.length > 0) {
    const event = pickupEvents[0];
    startAbilityCelebration(event.ability);
    spawnAbilityCelebration(event.x, event.y, canvas.width, canvas.height);
  }

  updateRelics(player);
  updateFallingPlatforms();
  updateEffects();

  if (updateBoss()) {
    rebuildUi();
    clearOneShotInput();
    return;
  }

  if (state.hurtThisFrame || state.gameOver) {
    rebuildUi();
    clearOneShotInput();
    return;
  }

  updateCheckpoints();
  updateKeys();
  updateDoors();

  // Крюк проносит игрока над шипами и пилами — не наказываем за них,
  // пока идёт подтягивание к якорю.
  if (!state.hookPull && checkSpikes()) {
    rebuildUi();
    clearOneShotInput();
    return;
  }

  if (!state.hookPull && checkSaws()) {
    rebuildUi();
    clearOneShotInput();
    return;
  }

  for (const enemy of state.enemies) {
    updateEnemy(enemy);

    if (!enemy.dead && intersects(player, enemy)) {
      if (player.vy > 0 && player.y + player.h - enemy.y < 26) {
        enemy.dead = true;
        player.vy = SETTINGS.stompBounce;
        player.jumpsLeft = 1;
        state.score += 5;
        playSound("stomp");
        spawnStompBurst(
          enemy.x + enemy.w / 2,
          enemy.y + enemy.h / 2
        );
      } else if (hurtPlayer()) {
        rebuildUi();
        clearOneShotInput();
        return;
      }
    }
  }

  state.enemies = state.enemies.filter(enemy => !enemy.dead);

  updateCannons();

  if (updateBullets()) {
    rebuildUi();
    clearOneShotInput();
    return;
  }

  if (state.tuning?.magnetRadius > 0) {
    pullCoins(
      state.coins,
      { x: player.x + player.w / 2, y: player.y + player.h / 2 },
      state.tuning.magnetRadius,
      SETTINGS.coinMagnetSpeed
    );
  }

  for (const coin of state.coins) {
    if (!coin.taken && intersects(player, coin)) {
      coin.taken = true;
      state.coinsTaken += 1;
      state.score += 1;
      playSound("coin");
      spawnCoinBurst(
        coin.x + coin.w / 2,
        coin.y + coin.h / 2
      );
    }
  }

  state.coins = state.coins.filter(coin => !coin.taken);

  // Уровень завершается, когда игрок дотронулся до финишного флага.
  // На уровне с боссом финиш открывается только после победы.
  const exitLocked = state.boss && !state.bossDefeated;

  if (!exitLocked) {
    for (const exit of state.exits) {
      if (intersects(player, exit)) {
        completeLevel();
        break;
      }
    }
  }

  clearOneShotInput();
}

// ============================================
// ГЛАВНЫЙ ЦИКЛ
// ============================================

// Пак «Серьёзные» и «Затерянные тропы» ставятся при первом запуске.
if (ensureAccountSession()) {
installSeriousPack();
installTrailsPack();

state.profile = loadProfile();

const urlParams = new URLSearchParams(window.location.search);

if (urlParams.get("hub") === "1") {
  enterHub();
  rebuildUi();
} else if (urlParams.get("test") === "1") {
  startTestGame();
} else if (urlParams.has("play")) {
  const customLevelId = urlParams.get("play");
  const customLevel = getCustomLevel(customLevelId);

  if (customLevel) {
    startSingleLevel(customLevel, "custom", `custom:${customLevelId}`);
  } else {
    setState("menu");
  }
} else if (urlParams.has("level")) {
  const levelIndex = Number(urlParams.get("level"));

  if (
    Number.isInteger(levelIndex) &&
    levelIndex >= 0 &&
    levelIndex < BUILTIN_LEVELS.length
  ) {
    startBuiltinGame(levelIndex);
  } else {
    setState("menu");
  }
} else {
  setState("menu");
}

// При смене звука обновляем надпись в меню
onSoundChange(() => {
  rebuildUi();
});

let lastTime = null;
let accumulator = 0;

function gameLoop(now) {
  if (lastTime === null) {
    lastTime = now;
  }

  let delta = now - lastTime;
  lastTime = now;

  // Если вкладка была скрыта, не пытаемся догнать всё время сразу
  if (delta > 100) {
    delta = 100;
  }

  accumulator += delta;

  let steps = 0;

  // Физика всегда обсчитывается фиксированными шагами:
  // игра идёт одинаково на 60, 120 и 144 Гц.
  while (accumulator >= FRAME_TIME && steps < 5) {
    updateGame();
    accumulator -= FRAME_TIME;
    steps += 1;
  }

  drawGame();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
}
