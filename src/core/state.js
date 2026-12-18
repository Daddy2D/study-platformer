// ============================================
// СОСТОЯНИЕ ИГРЫ
// ============================================
// Один изменяемый объект на всю игру: объекты уровня, счётчики,
// текущий экран, кнопки меню и флаги ввода. Модули меняют его поля
// через state.*, поэтому состояние живёт в одном месте, а не
// в глобальной области.

import { SETTINGS } from "./settings.js";

export const state = {
  // Экран и меню
  gameState: "menu",
  uiIndex: 0,
  uiButtons: [],
  uiTitle: "",
  uiSubtitle: "",
  uiHint: "",
  uiMessage: "",
  modalOpen: false,

  // Объекты текущего уровня
  solids: [],
  spikes: [],
  checkpoints: [],
  movingPlatforms: [],
  coins: [],
  enemies: [],
  keyItems: [],
  doors: [],
  bullets: [],
  exits: [],
  springs: [],
  fallingPlatforms: [],
  oneWayPlatforms: [],
  breakableBlocks: [],
  ladders: [],
  saws: [],
  cannons: [],
  gates: [],
  switches: [],
  gateOpen: { gold: false, blue: false },
  pushBlocks: [],
  abilityPickups: [],
  relics: [],
  waters: [],
  anchors: [],
  hookPull: null,
  gliding: false,
  oxygen: SETTINGS.oxygenMax,
  winds: [],
  movingSpikes: [],
  timedGateTimer: 0,
  torches: [],
  levelDark: false,
  lightningTimer: 0,
  lightningFlash: 0,
  lightningSeed: 1,

  keyCount: 0,
  coinsTaken: 0,
  coinsTotal: 0,

  playerStart: { x: 100, y: 100 },
  currentCheckpoint: { x: 100, y: 100 },

  // Счёт и уровень
  score: 0,
  scoreAtLevelStart: 0,
  currentLevelIndex: 0,
  currentBiome: "grass",
  currentBossType: "default",
  currentLevelId: null,
  currentLevelAuthor: "",
  currentLevelNote: "",
  gameLevels: [],
  levelSource: "builtin",
  currentLevelName: "",

  // Жизни и защита после respawn
  lives: SETTINGS.startLives,
  maxLives: SETTINGS.startLives,
  invulnerableTimer: 0,
  gameOver: false,
  hurtThisFrame: false,

  levelWidth: 1,
  levelHeight: 1,

  levelComplete: false,
  levelCompleteTimer: 0,
  levelTimerFrames: 0,
  lastLevelResult: null,
  gameFinished: false,
  paused: false,
  abilityCelebration: null,

  // Большой мир
  profile: null,
  bigWorld: null,
  tuning: null,
  worldMapWorldId: null,
  dialogue: null,
  hubNearby: null,
  shopOpen: false,
  shopIndex: 0,
  lastBigWorldReward: null,

  // Босс
  boss: null,
  bossDefeated: false,
  bossMessageTimer: 0,
  bossMessageText: "",

  // Эффекты
  screenShake: 0,

  // Клавиатура: одноразовые нажатия
  jumpPressed: false,
  pausePressed: false,
  restartPressed: false,
  confirmPressed: false,
  backPressed: false,
  menuPressed: false,
  upPressed: false,
  downPressed: false,
  leftPressed: false,
  rightPressed: false,
  interactPressed: false,
  abilities: { push: false, swim: false, hook: false, glide: false },

  // Мышь в координатах игрового холста
  mouseX: -1000,
  mouseY: -1000,
  mouseOnCanvas: false,
  clickPressed: false,
  mouseMoved: false
};
