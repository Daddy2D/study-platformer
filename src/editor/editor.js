import { LEVELS, LEVEL_NAMES, LEVEL_BIOMES as CLASSIC_LEVEL_BIOMES } from "../data/levels/index.js";
import { PALETTE_ICONS } from "./palette-icons.js";
import {
  LEVEL_BIOMES,
  countTiles as countLevelTiles,
  hasWaterRows,
  normalizeLevelData,
  normalizeLevelRows,
  validateLevelRows
} from "../core/level-format.js";
import { buildPack, parsePack, sortLevelsByPack } from "../core/level-pack.js";
import { sanitizeSettingsOverrides } from "../core/settings.js";
import {
  ABILITY_IDS,
  createAbilityFlags,
  normalizeAbilityFlags
} from "../data/abilities.js";
import { analyzeReachability } from "../core/level-reach.js";
import { buildLightPreview } from "../core/light-preview.js";
import {
  analyzeLevelDesign,
  planRouteAssist
} from "../core/design-assistant.js";
import {
  DEMO_LABYRINTH_SEED,
  LABYRINTH_COMPLEXITY_LABELS,
  LABYRINTH_SIZES,
  LABYRINTH_STYLE_LABELS,
  describeLabyrinthMetrics,
  generateLabyrinthLevel
} from "../core/labyrinth-generator.js";
import { ensureAccountSession } from "../core/account-session.js";
import {
  sanitizeLevel,
  getCustomLevels,
  getCustomLevel,
  saveCustomLevel,
  deleteCustomLevel,
  saveEditorDraft,
  getEditorDraft,
  clearEditorDraft,
  saveTestLevel,
  getLevelSettings,
  saveLevelSettings
} from "../core/storage.js";

// ============================================
// РЕДАКТОР УРОВНЕЙ
// ============================================
// Карта хранится как массив строк, как в файлах levels/*.js.
// Внутри редактора удобнее массив массивов символов.

const CELL_SIZE = 30;
const MIN_WIDTH = 10;
const MAX_WIDTH = 120;
const MIN_HEIGHT = 8;
const MAX_HEIGHT = 40;
const MAX_UNDO = 80;

// Описание всех клеток: цвет, буква и название для палитры
const TILES = {
  ".": {
    name: "Пусто",
    color: "#ffffff",
    letter: "",
    textColor: "#94a3b8",
    hint: "Свободное место: здесь можно ходить, прыгать и падать."
  },
  "G": {
    name: "Земля",
    color: "#a06a3b",
    letter: "G",
    textColor: "#ffffff",
    hint: "Твёрдая опора: на ней стоят и по ней ходят."
  },
  "P": {
    name: "Старт",
    color: "#2f80ed",
    letter: "P",
    textColor: "#ffffff",
    hint: "Откуда начинает игрок. Нужен ровно один."
  },
  "X": {
    name: "Финиш",
    color: "#27ae60",
    letter: "X",
    textColor: "#ffffff",
    hint: "Флаг, к которому нужно добраться. Без него уровень не пройти."
  },
  "C": {
    name: "Монета",
    color: "#ffd23d",
    letter: "C",
    textColor: "#7a5a00",
    hint: "Собирается по пути и даёт очки."
  },
  "E": {
    name: "Враг",
    color: "#e74c3c",
    letter: "E",
    textColor: "#ffffff",
    hint: "Ходит по платформе и ранит при касании."
  },
  "T": {
    name: "Стрелок",
    color: "#e67e22",
    letter: "T",
    textColor: "#ffffff",
    hint: "Стоит на месте и стреляет, когда видит игрока."
  },
  "S": {
    name: "Шипы",
    color: "#c0392b",
    letter: "S",
    textColor: "#ffffff",
    hint: "Ранит при касании. Ставь на землю."
  },
  "F": {
    name: "Чекпоинт",
    color: "#16a085",
    letter: "F",
    textColor: "#ffffff",
    hint: "Сюда игрок вернётся после урона."
  },
  "M": {
    name: "Платформа →",
    color: "#8e44ad",
    letter: "M",
    textColor: "#ffffff",
    hint: "Ездит влево и вправо и везёт игрока."
  },
  "V": {
    name: "Платформа ↑",
    color: "#6c5ce7",
    letter: "V",
    textColor: "#ffffff",
    hint: "Ездит вверх и вниз и поднимает игрока."
  },
  "K": {
    name: "Ключ",
    color: "#f1c40f",
    letter: "K",
    textColor: "#6b5200",
    hint: "Открывает одну дверь."
  },
  "D": {
    name: "Дверь",
    color: "#8b5a2b",
    letter: "D",
    textColor: "#ffffff",
    hint: "Занимает две клетки вверх, открывается ключом."
  },
  "B": {
    name: "Батут",
    color: "#e74c3c",
    letter: "B",
    textColor: "#ffffff",
    hint: "Высоко подбрасывает игрока. Ставь на землю."
  },
  "L": {
    name: "Падающая",
    color: "#c08a4a",
    letter: "L",
    textColor: "#3f2a14",
    hint: "Дрожит, исчезает и появляется снова."
  },
  "O": {
    name: "В одну сторону",
    color: "#d9a441",
    letter: "O",
    textColor: "#4b2e12",
    hint: "Сверху стоит, снизу и сбоку проходит насквозь."
  },
  "R": {
    name: "Хрупкий",
    color: "#b8793f",
    letter: "R",
    textColor: "#ffffff",
    hint: "Ломается от удара головой снизу."
  },
  "H": {
    name: "Лестница",
    color: "#a06a3b",
    letter: "H",
    textColor: "#ffffff",
    hint: "По ней лазают вверх и вниз стрелками."
  },
  "W": {
    name: "Пила",
    color: "#95a5a6",
    letter: "W",
    textColor: "#1f2937",
    hint: "Ездит и ранит при касании."
  },
  "N": {
    name: "Пушка",
    color: "#6b7280",
    letter: "N",
    textColor: "#ffffff",
    hint: "Стреляет в игрока, когда он близко."
  },
  "Z": {
    name: "Босс",
    color: "#7b2ff7",
    letter: "Z",
    textColor: "#ffffff",
    hint: "Побеждай прыжком на голову. На уровне только один."
  },
  "U": {
    name: "Кнопка (золотая)",
    color: "#f1c40f",
    letter: "U",
    textColor: "#5b4300",
    hint: "По E рядом переключает золотые решётки J."
  },
  "J": {
    name: "Решётка (золотая)",
    color: "#d99a2b",
    letter: "J",
    textColor: "#3f2a06",
    hint: "Твёрдая, пока золотая кнопка U не включит её."
  },
  "Q": {
    name: "Кнопка (синяя)",
    color: "#3b82f6",
    letter: "Q",
    textColor: "#ffffff",
    hint: "По E рядом переключает синие решётки I."
  },
  "I": {
    name: "Решётка (синяя)",
    color: "#5a9de0",
    letter: "I",
    textColor: "#10304f",
    hint: "Твёрдая, пока синяя кнопка Q не включит её."
  },
  "Y": {
    name: "Толкаемый блок",
    color: "#9a9284",
    letter: "Y",
    textColor: "#2f2a22",
    hint: "Твёрдый и падает. Толкается со способностью «Толчок» (1)."
  },
  "^": {
    name: "Летун",
    color: "#f2b64a",
    letter: "^",
    textColor: "#4a3410",
    hint: "Летает синусоидой вокруг своего места. Топтать можно."
  },
  "*": {
    name: "Реликвия",
    color: "#ffd75e",
    letter: "*",
    textColor: "#6b4a00",
    hint: "Подбери, чтобы открыть секретный уровень мира."
  },
  "1": {
    name: "Кристалл: толчок",
    color: "#5fc7e8",
    letter: "1",
    textColor: "#0f3445",
    hint: "Даёт способность «Толчок» — толкать блоки Y."
  },
  "2": {
    name: "Кристалл: плавание",
    color: "#3fc8e8",
    letter: "2",
    textColor: "#0f3445",
    hint: "Даёт способность «Плавание» — плыть в воде ~."
  },
  "3": {
    name: "Кристалл: крюк",
    color: "#7fd8ff",
    letter: "3",
    textColor: "#0f3445",
    hint: "Даёт способность «Крюк» — тянуться к якорям A по E."
  },
  "4": {
    name: "Кристалл: планер",
    color: "#ffd27f",
    letter: "4",
    textColor: "#4a2c00",
    hint: "Даёт способность «Планер» — удерживай прыжок при падении, чтобы планировать."
  },
  "A": {
    name: "Якорь крюка",
    color: "#8be9ff",
    letter: "A",
    textColor: "#0b3b4a",
    hint: "С «Крюком» по E ближе 6 клеток тянет к себе и подбрасывает вверх; без способности инертен."
  },
  "%": {
    name: "Прыгун",
    color: "#5fd0c0",
    letter: "%",
    textColor: "#0f3d3a",
    hint: "Прыгает в сторону игрока; топтать можно."
  },
  "&": {
    name: "Поток ветра",
    color: "#b8efff",
    letter: "&",
    textColor: "#12495e",
    hint: "Поднимает игрока вверх, пока он внутри клетки."
  },
  "=": {
    name: "Лёд",
    color: "#8fd4ef",
    letter: "=",
    textColor: "#0d3c52",
    hint: "Твёрдая опора, но игрок скользит и долго тормозит."
  },
  "+": {
    name: "Хрупкий мост",
    color: "#d9b078",
    letter: "+",
    textColor: "#4d3519",
    hint: "Дрожит под игроком, быстро ломается и долго не возвращается."
  },
  "?": {
    name: "Таймерная кнопка",
    color: "#ffd27f",
    letter: "?",
    textColor: "#5a3a12",
    hint: "По E открывает все таймерные решётки ! на несколько секунд."
  },
  "!": {
    name: "Таймерная решётка",
    color: "#e0a44a",
    letter: "!",
    textColor: "#4d2e0c",
    hint: "Открыта, пока идёт таймер после нажатия кнопки ?."
  },
  ">": {
    name: "Движущиеся шипы",
    color: "#aab2c0",
    letter: ">",
    textColor: "#1f2937",
    hint: "Ездят туда-сюда по горизонтали и ранят при касании."
  },
  "t": {
    name: "Факел",
    color: "#ffbe6b",
    letter: "t",
    textColor: "#5a3200",
    hint: "Светит, пока горит. Подойди и нажми E, чтобы зажечь или погасить."
  },
  "~": {
    name: "Вода (слой)",
    color: "#2fb7d9",
    letter: "~",
    textColor: "#06364a",
    hint: "Отдельный слой воды: клик — налить под клетки и объекты, правый клик или ластик — убрать; земля G перекрывает воду."
  }
};

const PALETTE_ORDER = [
  ".",
  "G",
  "P",
  "X",
  "C",
  "E",
  "T",
  "S",
  "F",
  "M",
  "V",
  "K",
  "D",
  "B",
  "L",
  "O",
  "R",
  "H",
  "W",
  "N",
  "Z",
  "U",
  "J",
  "Q",
  "I",
  "Y",
  "^",
  "%",
  "~",
  "*",
  "1",
  "2",
  "3",
  "4",
  "A",
  "&",
  "=",
  "+",
  "?",
  "!",
  ">",
  "t"
];

// ---------- Ссылки на элементы страницы ----------

const mapCanvas = document.getElementById("mapCanvas");
const ctx = mapCanvas.getContext("2d");
const mapScroll = document.getElementById("mapScroll");

const levelNameInput = document.getElementById("levelName");
const levelWidthInput = document.getElementById("levelWidth");
const levelHeightInput = document.getElementById("levelHeight");
const biomeSelect = document.getElementById("biomeSelect");
const levelAuthorInput = document.getElementById("levelAuthor");
const levelNoteInput = document.getElementById("levelNote");
const levelPackInput = document.getElementById("levelPack");
const darkToggle = document.getElementById("darkToggle");
const abilityInputs = {
  push: document.getElementById("abilityPush"),
  swim: document.getElementById("abilitySwim"),
  hook: document.getElementById("abilityHook"),
  glide: document.getElementById("abilityGlide")
};
const tileHintElement = document.getElementById("tileHint");

const paletteElement = document.getElementById("palette");
const paintTool = document.getElementById("paintTool");
const eraseTool = document.getElementById("eraseTool");
const rectTool = document.getElementById("rectTool");
const selectTool = document.getElementById("selectTool");
const copyBtn = document.getElementById("copyBtn");
const pasteBtn = document.getElementById("pasteBtn");
const reachBtn = document.getElementById("reachBtn");
const reachInfo = document.getElementById("reachInfo");
const lightBtn = document.getElementById("lightBtn");
const lightInfo = document.getElementById("lightInfo");
const undoBtn = document.getElementById("undoBtn");
const redoBtn = document.getElementById("redoBtn");

const templateSelect = document.getElementById("templateSelect");
const templateBtn = document.getElementById("templateBtn");
const labyrinthSeedInput = document.getElementById("labyrinthSeed");
const labyrinthSizeSelect = document.getElementById("labyrinthSize");
const labyrinthComplexitySelect = document.getElementById("labyrinthComplexity");
const labyrinthStyleSelect = document.getElementById("labyrinthStyle");
const labyrinthBtn = document.getElementById("labyrinthBtn");
const labyrinthRandomBtn = document.getElementById("labyrinthRandomBtn");
const labyrinthInfo = document.getElementById("labyrinthInfo");
const designInfo = document.getElementById("designInfo");
const routeCheckpointsBtn = document.getElementById("routeCheckpointsBtn");
const routeTorchesBtn = document.getElementById("routeTorchesBtn");
const miniMap = document.getElementById("miniMap");
const miniCtx = miniMap.getContext("2d");
const jumpStartBtn = document.getElementById("jumpStartBtn");
const jumpFinishBtn = document.getElementById("jumpFinishBtn");

const loadSelect = document.getElementById("loadSelect");
const deleteBtn = document.getElementById("deleteBtn");
const positionElement = document.getElementById("position");
const selectionInfoElement = document.getElementById("selectionInfo");
const statsElement = document.getElementById("stats");
const validationElement = document.getElementById("validation");

const toastElement = document.getElementById("toast");
const importInput = document.getElementById("importInput");
const shortcutsDialog = document.getElementById("shortcutsDialog");
const shortcutsBtn = document.getElementById("shortcutsBtn");
const shortcutsClose = document.getElementById("shortcutsClose");

// ---------- Состояние редактора ----------

let grid = [];
let waterGrid = [];
let levelId = null;
let levelBiome = "grass";
let levelAuthor = "";
let levelNote = "";
let levelPack = "";
let levelAbilities = createAbilityFlags(true);
let levelDark = false;
let currentTool = "paint";
let selectedTile = "G";

let undoStack = [];
let redoStack = [];
let strokeStart = null;
let painting = false;
let lastCell = null;
let strokeChar = null;
let strokeLayer = "map";
let hoverCell = null;
let dirty = false;
let importedSettings = null;
let toastTimer = null;
let draftTimer = null;
let validationTimer = null;

let selection = null;
let selecting = false;
let rectStart = null;
let rectEnd = null;
let rectErase = false;
let clipboard = null;
let showReach = false;
let reachCache = { key: "", cells: null, unreachable: [] };
let showLight = false;
let lightCache = { key: "", data: null };
let designCache = { key: "", data: null };

// ============================================
// СОЗДАНИЕ И ГЕОМЕТРИЯ КАРТЫ
// ============================================

function createTemplateGrid(width, height) {
  const nextGrid = [];

  for (let y = 0; y < height; y++) {
    nextGrid.push(new Array(width).fill("."));
  }

  // Нижние две строки — земля, чтобы новый уровень сразу можно было играть
  for (let x = 0; x < width; x++) {
    nextGrid[height - 2][x] = "G";
    nextGrid[height - 1][x] = "G";
  }

  nextGrid[height - 3][2] = "P";
  nextGrid[height - 3][width - 3] = "X";

  return nextGrid;
}

function rowsToStrings(source) {
  return source.map(row => row.join(""));
}

function snapshotKey(snapshot) {
  return `${snapshot.rows.join("\n")}\n---\n${snapshot.water.join("\n")}`;
}

function snapshotGrid() {
  return {
    rows: rowsToStrings(grid),
    water: rowsToStrings(waterGrid)
  };
}

function resizeCanvasToGrid() {
  mapCanvas.width = grid[0].length * CELL_SIZE;
  mapCanvas.height = grid.length * CELL_SIZE;
}

function normalizeRect(first, second) {
  return {
    x1: Math.min(first.x, second.x),
    y1: Math.min(first.y, second.y),
    x2: Math.max(first.x, second.x),
    y2: Math.max(first.y, second.y)
  };
}

function fillGridRect(target, x1, y1, x2, y2, char) {
  for (let y = y1; y <= y2; y++) {
    for (let x = x1; x <= x2; x++) {
      if (target[y] && target[y][x] !== undefined) {
        target[y][x] = char;
      }
    }
  }
}

function readAbilityInputs() {
  const flags = {};

  for (const id of ABILITY_IDS) {
    flags[id] = abilityInputs[id] ? abilityInputs[id].checked : true;
  }

  return normalizeAbilityFlags(flags, true);
}

function syncAbilityInputs(abilities) {
  levelAbilities = normalizeAbilityFlags(abilities, true);

  for (const id of ABILITY_IDS) {
    if (abilityInputs[id]) {
      abilityInputs[id].checked = levelAbilities[id] === true;
    }
  }
}

function scheduleDraftSave() {
  clearTimeout(draftTimer);

  draftTimer = setTimeout(() => {
    saveEditorDraft({
      name: levelNameInput.value,
      rows: rowsToStrings(grid),
      water: rowsToStrings(waterGrid),
      biome: levelBiome,
      author: levelAuthor,
      note: levelNote,
      pack: levelPack,
      abilities: levelAbilities,
      dark: levelDark,
      levelId: levelId
    });
  }, 500);
}

// ============================================
// ШАБЛОНЫ УРОВНЕЙ
// ============================================

function createPlatformsTemplate() {
  const template = createTemplateGrid(32, 12);

  fillGridRect(template, 8, 8, 12, 8, "G");
  fillGridRect(template, 18, 7, 22, 7, "G");
  fillGridRect(template, 25, 9, 28, 9, "G");

  for (let x = 8; x <= 12; x++) {
    template[7][x] = "C";
  }

  template[6][20] = "C";
  template[6][21] = "C";
  template[9][26] = "C";
  template[9][27] = "C";

  template[9][15] = "E";
  template[9][24] = "S";

  return template;
}

function createSnowTemplate() {
  const template = createTemplateGrid(32, 14);

  fillGridRect(template, 5, 10, 8, 10, "G");
  fillGridRect(template, 12, 8, 15, 8, "G");
  fillGridRect(template, 19, 6, 22, 6, "G");
  fillGridRect(template, 25, 9, 28, 9, "G");

  template[9][6] = "C";
  template[9][7] = "C";
  template[7][13] = "C";
  template[7][14] = "C";
  template[5][20] = "C";
  template[5][21] = "C";
  template[8][26] = "C";
  template[8][27] = "C";

  template[12][9] = "S";
  template[12][18] = "S";
  template[10][23] = "O";
  template[9][24] = "C";

  return template;
}

function createCastleTemplate() {
  const template = createTemplateGrid(32, 14);

  fillGridRect(template, 5, 10, 8, 10, "G");
  fillGridRect(template, 12, 8, 15, 8, "G");
  fillGridRect(template, 19, 6, 22, 6, "G");
  fillGridRect(template, 24, 10, 28, 10, "G");

  template[9][6] = "C";
  template[9][7] = "C";
  template[7][13] = "C";
  template[7][14] = "C";
  template[5][20] = "C";
  template[5][21] = "C";
  template[9][25] = "C";
  template[9][26] = "C";

  template[12][10] = "S";
  template[12][18] = "S";
  template[9][23] = "R";
  template[8][24] = "C";

  return template;
}

function createMechanicsTemplate() {
  const template = createTemplateGrid(40, 16);

  fillGridRect(template, 7, 10, 10, 10, "O");
  fillGridRect(template, 14, 9, 16, 9, "R");
  fillGridRect(template, 15, 8, 15, 8, "R");

  fillGridRect(template, 22, 7, 22, 13, "H");
  fillGridRect(template, 20, 6, 24, 6, "G");
  template[5][21] = "C";
  template[5][22] = "C";
  template[5][23] = "C";

  template[8][28] = "W";
  fillGridRect(template, 31, 12, 34, 12, "G");
  template[11][32] = "N";

  template[13][18] = "F";
  template[12][8] = "C";
  template[12][9] = "C";
  template[11][15] = "C";
  template[7][26] = "C";

  return template;
}

function createTowerTemplate() {
  const template = createTemplateGrid(32, 24);

  // Убираем стандартный финиш и поднимаем его наверх.
  template[21][29] = ".";

  fillGridRect(template, 5, 18, 8, 18, "G");
  fillGridRect(template, 11, 15, 14, 15, "G");
  fillGridRect(template, 18, 12, 21, 12, "G");
  fillGridRect(template, 24, 9, 27, 9, "G");
  fillGridRect(template, 19, 6, 22, 6, "G");
  fillGridRect(template, 26, 3, 30, 3, "G");

  template[2][29] = "X";
  template[11][19] = "F";
  template[5][21] = "C";
  template[5][20] = "C";
  template[8][25] = "C";
  template[8][26] = "C";
  template[17][6] = "E";
  template[14][12] = "E";
  template[21][16] = "S";

  return template;
}

function createCaveTemplate() {
  const template = createTemplateGrid(40, 18);

  fillGridRect(template, 5, 14, 9, 14, "G");
  fillGridRect(template, 13, 11, 17, 11, "G");
  fillGridRect(template, 21, 8, 25, 8, "G");
  fillGridRect(template, 29, 5, 34, 5, "G");
  fillGridRect(template, 34, 12, 37, 12, "G");

  template[13][8] = "T";
  template[10][15] = "T";
  template[7][23] = "T";
  template[4][32] = "E";
  template[15][7] = "S";
  template[15][12] = "S";
  template[15][22] = "S";
  template[13][9] = "C";
  template[10][16] = "C";
  template[7][24] = "C";
  template[4][31] = "C";

  return template;
}

function createBossTemplate() {
  const template = createTemplateGrid(32, 14);

  fillGridRect(template, 7, 9, 10, 9, "G");
  fillGridRect(template, 21, 9, 24, 9, "G");
  fillGridRect(template, 13, 7, 16, 7, "G");

  template[11][16] = "Z";
  template[8][9] = "C";
  template[8][10] = "C";
  template[8][22] = "C";
  template[8][23] = "C";
  template[10][3] = "F";

  return template;
}

function createLabyrinthTemplate() {
  const template = createTemplateGrid(64, 18);

  // Верхние ярусы и лестницы-связки.
  fillGridRect(template, 8, 12, 16, 12, "G");
  fillGridRect(template, 22, 10, 30, 10, "G");
  fillGridRect(template, 34, 8, 46, 8, "G");
  fillGridRect(template, 48, 10, 58, 10, "G");
  fillGridRect(template, 50, 5, 60, 5, "G");

  for (let y = 11; y <= 15; y++) template[y][7] = "H";
  for (let y = 9; y <= 15; y++) template[y][21] = "H";
  for (let y = 7; y <= 15; y++) template[y][33] = "H";
  for (let y = 9; y <= 15; y++) template[y][47] = "H";
  for (let y = 4; y <= 9; y++) template[y][49] = "H";

  // Лёд на нижней земле, ветер, хрупкий мост, таймерная решётка и шипы.
  for (let x = 24; x <= 27; x++) template[16][x] = "=";
  for (let y = 11; y <= 15; y++) template[y][18] = "&";
  template[14][24] = "+";
  template[14][25] = "+";
  template[15][43] = "?";
  fillGridRect(template, 46, 11, 46, 14, "G");
  template[15][46] = "!";
  template[15][54] = ">";

  template[15][3] = "P";
  template[15][58] = "X";
  template[15][12] = "F";
  template[15][38] = "F";

  template[11][10] = "C";
  template[11][14] = "C";
  template[9][25] = "C";
  template[9][29] = "C";
  template[7][38] = "C";
  template[7][43] = "C";
  template[9][51] = "C";
  template[9][55] = "C";
  template[4][53] = "C";
  template[4][57] = "C";
  template[14][6] = "C";
  template[14][30] = "C";

  template[11][12] = "E";
  template[7][40] = "E";
  template[9][27] = "E";
  return template;
}

function createDemoLabyrinthTemplate() {
  const generated = generateLabyrinthLevel({
    seed: DEMO_LABYRINTH_SEED,
    name: "Демо-лабиринт 64×40"
  });

  return {
    rows: generated.rows.map(row => row.split("")),
    water: generated.water,
    abilities: generated.abilities
  };
}

const TEMPLATES = {
  empty: {
    label: "Пустой уровень",
    build: () => createTemplateGrid(24, 12)
  },
  platforms: {
    label: "Платформы и монеты",
    build: createPlatformsTemplate
  },
  snow: {
    label: "Снежные вершины",
    biome: "snow",
    build: createSnowTemplate
  },
  castle: {
    label: "Каменный замок",
    biome: "castle",
    build: createCastleTemplate
  },
  mechanics: {
    label: "Новые механики",
    build: createMechanicsTemplate
  },
  tower: {
    label: "Высокая башня",
    build: createTowerTemplate
  },
  cave: {
    label: "Пещера со стрелками",
    build: createCaveTemplate
  },
  boss: {
    label: "Арена босса",
    build: createBossTemplate
  },
  labyrinth: {
    label: "Лабиринт-развилка",
    build: createLabyrinthTemplate
  },
  labyrinth64: {
    label: "Демо-лабиринт 64×40",
    build: createDemoLabyrinthTemplate
  }
};

function buildTemplateOptions() {
  templateSelect.innerHTML = "";

  for (const [id, template] of Object.entries(TEMPLATES)) {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = template.label;
    templateSelect.appendChild(option);
  }

  templateSelect.value = "empty";
}

function generateLabyrinthFromEditor() {
  const rawSeed = Number(labyrinthSeedInput.value);
  const seed =
    Number.isFinite(rawSeed) && rawSeed >= 1
      ? Math.min(999999999, Math.trunc(rawSeed))
      : DEMO_LABYRINTH_SEED;
  const size =
    LABYRINTH_SIZES.find(
      item => `${item.width}x${item.height}` === labyrinthSizeSelect.value
    ) || LABYRINTH_SIZES[1];
  const complexity = labyrinthComplexitySelect.value;
  const styleValue = labyrinthStyleSelect.value;

  if (
    dirty &&
    !confirm(
      "Сгенерировать новый лабиринт? Несохранённые изменения будут потеряны."
    )
  ) {
    return;
  }

  let generated;

  try {
    generated = generateLabyrinthLevel({
      seed,
      width: size.width,
      height: size.height,
      biome: levelBiome,
      complexity,
      style: styleValue === "auto" ? undefined : styleValue,
      name: `Лабиринт ${size.width}×${size.height} (сид ${seed})`
    });
  } catch (error) {
    showToast(`Не удалось сгенерировать: ${error.message}`, "error");
    return;
  }

  undoStack = [];
  redoStack = [];
  levelId = null;

  const ok = applyGrid(
    generated.rows,
    generated.name,
    null,
    true,
    levelBiome,
    levelAuthor,
    levelNote,
    levelPack,
    generated.water,
    generated.abilities,
    false
  );

  if (!ok) {
    return;
  }

  labyrinthSeedInput.value = seed;
  loadSelect.value = "";
  updateUndoButtons();
  updateDeleteButton();

  const summary = describeLabyrinthMetrics(generated.metrics);
  const styleLabel = LABYRINTH_STYLE_LABELS[generated.style] || generated.style;
  const complexityLabel =
    LABYRINTH_COMPLEXITY_LABELS[generated.complexity] || generated.complexity;
  const gateNames = generated.metrics.abilityGates.map(gate => {
    switch (gate.ability) {
      case "push":
        return "Толчок";
      case "swim":
        return "Плавание";
      case "hook":
        return "Крюк";
      case "glide":
        return "Планер";
      default:
        return gate.ability;
    }
  });
  const gateNote = gateNames.length > 0
    ? ` Замки: ${gateNames.join(", ")}.`
    : "";

  labyrinthInfo.textContent =
    `Готово: ${summary}. Стиль: ${styleLabel}, сложность: ${complexityLabel}.${gateNote}`;
  showToast(
    `Лабиринт ${generated.width}×${generated.height} готов. ${summary}.`,
    "success"
  );
}

function rerollLabyrinthSeed() {
  const seed = Math.floor(Math.random() * 999999998) + 1;
  labyrinthSeedInput.value = String(seed);
  generateLabyrinthFromEditor();
}

function applyTemplate() {
  const template = TEMPLATES[templateSelect.value];

  if (!template) {
    return;
  }

  if (
    dirty &&
    !confirm("Текущая карта будет заменена шаблоном. Продолжить?")
  ) {
    return;
  }

  undoStack = [];
  redoStack = [];
  levelId = null;

  const built = template.build();
  const isFull = built && !Array.isArray(built);
  const builtGrid = isFull ? built.rows : built;

  applyGrid(
    rowsToStrings(builtGrid),
    template.label,
    null,
    true,
    template.biome || "grass",
    levelAuthor,
    levelNote,
    levelPack,
    isFull ? built.water || null : null,
    isFull ? built.abilities || null : null,
    false
  );

  loadSelect.value = "";
  updateUndoButtons();
  updateDeleteButton();
  showToast(`Шаблон «${template.label}» создан.`, "success");
}

// ============================================
// МИНИ-КАРТА
// ============================================

function scrollToCell(x, y) {
  const scrollX = x * CELL_SIZE - mapScroll.clientWidth / 2;
  const scrollY = y * CELL_SIZE - mapScroll.clientHeight / 2;

  mapScroll.scrollLeft = Math.max(0, scrollX);
  mapScroll.scrollTop = Math.max(0, scrollY);
  drawMiniMap();
}

function drawMiniMap() {
  if (!grid.length || !grid[0]) {
    return;
  }

  const width = miniMap.width;
  const height = miniMap.height;
  const columns = grid[0].length;
  const rows = grid.length;
  const scaleX = width / columns;
  const scaleY = height / rows;

  miniCtx.clearRect(0, 0, width, height);
  miniCtx.fillStyle = "#ffffff";
  miniCtx.fillRect(0, 0, width, height);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const char = grid[y][x];

      if (char === ".") {
        continue;
      }

      const info = TILES[char] || TILES["."];
      miniCtx.fillStyle = info.color;
      miniCtx.fillRect(
        Math.floor(x * scaleX),
        Math.floor(y * scaleY),
        Math.ceil(scaleX),
        Math.ceil(scaleY)
      );
    }
  }

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      if (waterGrid[y]?.[x] !== "~" || grid[y][x] === "G") {
        continue;
      }

      miniCtx.fillStyle = "rgba(47, 183, 217, 0.55)";
      miniCtx.fillRect(
        Math.floor(x * scaleX),
        Math.floor(y * scaleY),
        Math.ceil(scaleX),
        Math.ceil(scaleY)
      );
    }
  }

  const viewX = (mapScroll.scrollLeft / CELL_SIZE) * scaleX;
  const viewY = (mapScroll.scrollTop / CELL_SIZE) * scaleY;
  const viewW = (mapScroll.clientWidth / CELL_SIZE) * scaleX;
  const viewH = (mapScroll.clientHeight / CELL_SIZE) * scaleY;

  miniCtx.strokeStyle = "#2f80ed";
  miniCtx.lineWidth = 2;
  miniCtx.strokeRect(
    Math.max(1, viewX),
    Math.max(1, viewY),
    Math.max(4, Math.min(width - viewX - 2, viewW)),
    Math.max(4, Math.min(height - viewY - 2, viewH))
  );
}

// ============================================
// РИСОВАНИЕ КАРТЫ
// ============================================

function getReachInfo() {
  const key = snapshotKey(snapshotGrid());
  if (reachCache.key === key) {
    return reachCache;
  }

  const analysis = analyzeReachability(rowsToStrings(grid), {
    full: true,
    jumpRise: 4
  });
  const visited = analysis.visited || [];
  const unreachable = [];

  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      if (!"CK*1234Ft".includes(grid[y][x])) continue;
      const near = visited.some(
        cell => Math.abs(cell.x - x) <= 2 && Math.abs(cell.y - y) <= 2
      );
      if (!near) unreachable.push({ x, y, char: grid[y][x] });
    }
  }

  reachCache = { key, cells: visited, unreachable, reachable: analysis.reachable };
  return reachCache;
}

function updateReachInfo() {
  if (!reachInfo) return;
  if (!showReach) {
    reachInfo.textContent = "";
    return;
  }
  const info = getReachInfo();
  reachInfo.textContent = info.reachable
    ? info.unreachable.length > 0
      ? ` · недостижимых объектов: ${info.unreachable.length}`
      : " · все объекты достижимы"
    : " · финиш недостижим";
}

function getLightInfo() {
  const key = snapshotKey(snapshotGrid());
  if (lightCache.key === key) {
    return lightCache.data;
  }

  const preview = buildLightPreview(rowsToStrings(grid));
  lightCache = { key, data: preview };
  return preview;
}

function updateLightInfo() {
  if (!lightInfo) return;
  if (!showLight) {
    lightInfo.textContent = "";
    return;
  }

  const preview = getLightInfo();
  const percent = Math.round(preview.litRatio * 100);
  const torches = preview.sources.filter(
    source => source.kind === "torch"
  ).length;

  lightInfo.textContent =
    ` · свет: ${percent}% · факелов: ${torches}` +
    (levelDark ? "" : " · не тёмный");
}

function drawMap() {
  const width = mapCanvas.width;
  const height = mapCanvas.height;

  ctx.clearRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      const char = grid[y][x];
      const info = TILES[char] || TILES["."];
      const px = x * CELL_SIZE;
      const py = y * CELL_SIZE;

      ctx.fillStyle = info.color;
      ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);

      // Лёгкая фактура земли
      if (char === "G") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
        ctx.fillRect(px, py, CELL_SIZE, 5);
      }

      // Слой воды: полупрозрачная вода под клеткой и объектом;
      // земля G перекрывает воду.
      const hasWater = waterGrid[y]?.[x] === "~" && char !== "G";

      if (hasWater) {
        ctx.fillStyle = "rgba(47, 183, 217, 0.45)";
        ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
        ctx.strokeStyle = "rgba(234, 252, 255, 0.85)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + 2, py + 5);
        ctx.quadraticCurveTo(
          px + CELL_SIZE * 0.25,
          py + 2,
          px + CELL_SIZE * 0.5,
          py + 5
        );
        ctx.quadraticCurveTo(
          px + CELL_SIZE * 0.75,
          py + 8,
          px + CELL_SIZE - 2,
          py + 5
        );
        ctx.stroke();
      }

      ctx.strokeStyle = "rgba(31, 41, 55, 0.15)";
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, CELL_SIZE - 1, CELL_SIZE - 1);

      if (info.letter) {
        ctx.fillStyle = info.textColor;
        ctx.font = "bold 14px Arial";
        ctx.fillText(info.letter, px + CELL_SIZE / 2, py + CELL_SIZE / 2 + 1);
      } else if (hasWater) {
        ctx.fillStyle = "#eafcff";
        ctx.font = "bold 14px Arial";
        ctx.fillText("~", px + CELL_SIZE / 2, py + CELL_SIZE / 2 + 1);
      }
    }
  }

  if (selection) {
    ctx.fillStyle = "rgba(47, 128, 237, 0.16)";
    ctx.fillRect(
      selection.x1 * CELL_SIZE,
      selection.y1 * CELL_SIZE,
      (selection.x2 - selection.x1 + 1) * CELL_SIZE,
      (selection.y2 - selection.y1 + 1) * CELL_SIZE
    );

    ctx.strokeStyle = "#2f80ed";
    ctx.lineWidth = 3;
    ctx.strokeRect(
      selection.x1 * CELL_SIZE + 1.5,
      selection.y1 * CELL_SIZE + 1.5,
      (selection.x2 - selection.x1 + 1) * CELL_SIZE - 3,
      (selection.y2 - selection.y1 + 1) * CELL_SIZE - 3
    );
  }

  if (painting && currentTool === "rect" && rectStart && rectEnd) {
    const preview = normalizeRect(rectStart, rectEnd);

    ctx.fillStyle = "rgba(47, 128, 237, 0.22)";
    ctx.fillRect(
      preview.x1 * CELL_SIZE,
      preview.y1 * CELL_SIZE,
      (preview.x2 - preview.x1 + 1) * CELL_SIZE,
      (preview.y2 - preview.y1 + 1) * CELL_SIZE
    );

    ctx.strokeStyle = "#1c5fc0";
    ctx.lineWidth = 2;
    ctx.strokeRect(
      preview.x1 * CELL_SIZE + 1,
      preview.y1 * CELL_SIZE + 1,
      (preview.x2 - preview.x1 + 1) * CELL_SIZE - 2,
      (preview.y2 - preview.y1 + 1) * CELL_SIZE - 2
    );
  }

  if (currentTool === "paste" && clipboard && hoverCell) {
    ctx.globalAlpha = 0.55;

    for (let y = 0; y < clipboard.h; y++) {
      for (let x = 0; x < clipboard.w; x++) {
        const targetX = hoverCell.x + x;
        const targetY = hoverCell.y + y;

        if (
          targetY < 0 ||
          targetY >= grid.length ||
          targetX < 0 ||
          targetX >= grid[0].length
        ) {
          continue;
        }

        const char = clipboard.rows[y][x];
        const info = TILES[char] || TILES["."];
        const px = targetX * CELL_SIZE;
        const py = targetY * CELL_SIZE;

        ctx.fillStyle = info.color;
        ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);

        if (clipboard.water?.[y]?.[x] === "~" && char !== "G") {
          ctx.fillStyle = "rgba(47, 183, 217, 0.45)";
          ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
        }
      }
    }

    ctx.globalAlpha = 1;

    ctx.strokeStyle = "#2f80ed";
    ctx.lineWidth = 2;
    ctx.strokeRect(
      hoverCell.x * CELL_SIZE + 1,
      hoverCell.y * CELL_SIZE + 1,
      clipboard.w * CELL_SIZE - 2,
      clipboard.h * CELL_SIZE - 2
    );
  }

  if (showLight) {
    const preview = getLightInfo();
    const shadowAlpha = levelDark ? 0.62 : 0.22;

    ctx.save();
    for (let y = 0; y < preview.height; y++) {
      for (let x = 0; x < preview.width; x++) {
        const brightness = preview.brightness[y][x];
        const darkness = Math.max(0, 1 - brightness);
        const px = x * CELL_SIZE;
        const py = y * CELL_SIZE;

        if (darkness > 0.01) {
          ctx.fillStyle = `rgba(7, 14, 26, ${(shadowAlpha * darkness).toFixed(3)})`;
          ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
        }

        if (brightness > 0.15) {
          ctx.fillStyle = `rgba(255, 196, 107, ${(0.14 * brightness).toFixed(3)})`;
          ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
        }
      }
    }

    // Радиусы источников в клетках карты (30 px), мир — 48 px на клетку.
    for (const source of preview.sources) {
      const cx = (source.cellX + 0.5) * CELL_SIZE;
      const cy = (source.cellY + 0.5) * CELL_SIZE;
      const radius =
        (source.radius / preview.tileSize) * CELL_SIZE;

      ctx.strokeStyle =
        source.kind === "hero"
          ? "rgba(47, 128, 237, 0.85)"
          : "rgba(245, 158, 11, 0.9)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash(source.kind === "hero" ? [6, 3] : [4, 3]);
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    updateLightInfo();
  }

  if (showReach) {
    const info = getReachInfo();
    ctx.save();
    for (const cell of info.unreachable) {
      const px = cell.x * CELL_SIZE;
      const py = cell.y * CELL_SIZE;
      ctx.fillStyle = "rgba(229, 72, 77, 0.3)";
      ctx.fillRect(px + 1, py + 1, CELL_SIZE - 2, CELL_SIZE - 2);
      ctx.strokeStyle = "#e5484d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 6, py + 6);
      ctx.lineTo(px + CELL_SIZE - 6, py + CELL_SIZE - 6);
      ctx.moveTo(px + CELL_SIZE - 6, py + 6);
      ctx.lineTo(px + 6, py + CELL_SIZE - 6);
      ctx.stroke();
    }
    ctx.restore();
    updateReachInfo();
  }

  if (hoverCell) {
    ctx.strokeStyle = "#2f80ed";
    ctx.lineWidth = 3;
    ctx.strokeRect(
      hoverCell.x * CELL_SIZE + 1.5,
      hoverCell.y * CELL_SIZE + 1.5,
      CELL_SIZE - 3,
      CELL_SIZE - 3
    );
  }
}

// ============================================
// КЛЕТКИ И РИСОВАНИЕ МЫШЬЮ
// ============================================

function clearTile(char) {
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      if (grid[y][x] === char) {
        grid[y][x] = ".";
      }
    }
  }
}

// Старт и финиш должны быть в единственном экземпляре.
// layer === "water" правит водный слой, не трогая клетки и объекты.
function paintCell(x, y, char, layer = "map") {
  if (layer === "water") {
    if (!waterGrid[y]) {
      return false;
    }

    const value = char === "~" ? "~" : ".";

    if (waterGrid[y][x] === value) {
      return false;
    }

    waterGrid[y][x] = value;
    return true;
  }

  if (grid[y][x] === char) {
    return false;
  }

  if (char === "P" || char === "X") {
    clearTile(char);
  }

  grid[y][x] = char;
  return true;
}

function cellFromEvent(event) {
  const rect = mapCanvas.getBoundingClientRect();

  if (rect.width === 0 || rect.height === 0) {
    return null;
  }

  const scaleX = mapCanvas.width / rect.width;
  const scaleY = mapCanvas.height / rect.height;

  const x = Math.floor(((event.clientX - rect.left) * scaleX) / CELL_SIZE);
  const y = Math.floor(((event.clientY - rect.top) * scaleY) / CELL_SIZE);

  if (x < 0 || y < 0 || x >= grid[0].length || y >= grid.length) {
    return null;
  }

  return { x: x, y: y };
}

function plotLine(x0, y0, x1, y1, callback) {
  let x = x0;
  let y = y0;

  const dx = Math.abs(x1 - x0);
  const sx = x0 < x1 ? 1 : -1;
  const dy = -Math.abs(y1 - y0);
  const sy = y0 < y1 ? 1 : -1;

  let error = dx + dy;

  while (true) {
    callback(x, y);

    if (x === x1 && y === y1) {
      break;
    }

    const doubleError = 2 * error;

    if (doubleError >= dy) {
      error += dy;
      x += sx;
    }

    if (doubleError <= dx) {
      error += dx;
      y += sy;
    }
  }
}

function paintAt(cell, char, layer = "map") {
  let changed = false;

  if (lastCell) {
    plotLine(lastCell.x, lastCell.y, cell.x, cell.y, (x, y) => {
      if (paintCell(x, y, char, layer)) {
        changed = true;
      }
    });
  } else if (paintCell(cell.x, cell.y, char, layer)) {
    changed = true;
  }

  lastCell = cell;

  if (changed) {
    drawMap();
    updateStats();
    scheduleValidation();
  }
}

function beginStroke() {
  strokeStart = snapshotGrid();
  painting = true;
  lastCell = null;
}

function endStroke() {
  if (!painting) {
    return;
  }

  painting = false;
  lastCell = null;
  strokeChar = null;
  strokeLayer = "map";

  if (
    strokeStart &&
    snapshotKey(strokeStart) !== snapshotKey(snapshotGrid())
  ) {
    undoStack.push(strokeStart);

    if (undoStack.length > MAX_UNDO) {
      undoStack.shift();
    }

    redoStack = [];
    dirty = true;
    updateUndoButtons();
    scheduleDraftSave();
    updateValidation();
    drawMiniMap();
  }

  strokeStart = null;
}

function updateSelectionInfo() {
  if (!selection) {
    selectionInfoElement.textContent = "";
    return;
  }

  const width = selection.x2 - selection.x1 + 1;
  const height = selection.y2 - selection.y1 + 1;

  selectionInfoElement.textContent = `Выделение: ${width} × ${height}`;
}

function updateSelectionButtons() {
  copyBtn.disabled = !selection;
  pasteBtn.disabled = !clipboard;
}

function clearSelectionState() {
  selection = null;
  selecting = false;
  rectStart = null;
  rectEnd = null;
  updateSelectionInfo();
  updateSelectionButtons();
}

function copySelection() {
  if (!selection) {
    return;
  }

  const width = selection.x2 - selection.x1 + 1;
  const height = selection.y2 - selection.y1 + 1;
  const rows = [];
  const water = [];

  for (let y = selection.y1; y <= selection.y2; y++) {
    rows.push(grid[y].slice(selection.x1, selection.x2 + 1));
    water.push(waterGrid[y].slice(selection.x1, selection.x2 + 1));
  }

  clipboard = { w: width, h: height, rows: rows, water: water };
  updateSelectionButtons();
  showToast(`Скопировано: ${width} × ${height}.`, "success");
  drawMap();
}

function deleteSelection() {
  if (!selection) {
    return;
  }

  beginStroke();

  for (let y = selection.y1; y <= selection.y2; y++) {
    for (let x = selection.x1; x <= selection.x2; x++) {
      paintCell(x, y, ".", "map");
      paintCell(x, y, ".", "water");
    }
  }

  endStroke();
  selection = null;
  updateSelectionInfo();
  updateSelectionButtons();
  drawMap();
  updateStats();
  updateValidation();
}

function cutSelection() {
  if (!selection) {
    return;
  }

  copySelection();
  deleteSelection();
}

function enterPasteMode() {
  if (!clipboard) {
    return;
  }

  setTool("paste");
  showToast("Кликни по карте, чтобы вставить. Esc — выйти.", "success");
  drawMap();
}

function pasteClipboard(anchor) {
  if (!clipboard) {
    return;
  }

  let changed = false;

  for (let y = 0; y < clipboard.h; y++) {
    for (let x = 0; x < clipboard.w; x++) {
      const targetX = anchor.x + x;
      const targetY = anchor.y + y;

      if (
        targetY < 0 ||
        targetY >= grid.length ||
        targetX < 0 ||
        targetX >= grid[0].length
      ) {
        continue;
      }

      if (paintCell(targetX, targetY, clipboard.rows[y][x], "map")) {
        changed = true;
      }

      const waterChar =
        clipboard.water?.[y]?.[x] === "~" ? "~" : ".";

      if (paintCell(targetX, targetY, waterChar, "water")) {
        changed = true;
      }
    }
  }

  if (changed) {
    drawMap();
    updateStats();
    updateValidation();
  }
}

function applyRectFill() {
  if (!rectStart || !rectEnd) {
    return;
  }

  const rect = normalizeRect(rectStart, rectEnd);
  const layer = selectedTile === "~" ? "water" : "map";
  const char = rectErase ? "." : selectedTile;
  let changed = false;

  for (let y = rect.y1; y <= rect.y2; y++) {
    for (let x = rect.x1; x <= rect.x2; x++) {
      if (paintCell(x, y, char, layer)) {
        changed = true;
      }
    }
  }

  rectStart = null;
  rectEnd = null;

  if (changed) {
    drawMap();
    updateStats();
    scheduleValidation();
  }
}

mapCanvas.addEventListener("pointerdown", event => {
  if (event.button !== 0 && event.button !== 2) {
    return;
  }

  event.preventDefault();

  const cell = cellFromEvent(event);

  if (!cell) {
    return;
  }

  mapCanvas.setPointerCapture(event.pointerId);

  if (currentTool === "select") {
    if (event.button === 2) {
      selection = null;
      updateSelectionInfo();
      updateSelectionButtons();
      drawMap();
      return;
    }

    selecting = true;
    selection = {
      x1: cell.x,
      y1: cell.y,
      x2: cell.x,
      y2: cell.y
    };
    updateSelectionInfo();
    updateSelectionButtons();
    drawMap();
    return;
  }

  if (currentTool === "paste" && clipboard) {
    if (event.button === 2) {
      setTool("paint");
      return;
    }

    beginStroke();
    pasteClipboard(cell);
    endStroke();
    return;
  }

  if (currentTool === "rect") {
    beginStroke();
    rectStart = { x: cell.x, y: cell.y };
    rectEnd = { x: cell.x, y: cell.y };
    rectErase = event.button === 2;
    drawMap();
    return;
  }

  beginStroke();

  strokeLayer = selectedTile === "~" ? "water" : "map";
  strokeChar =
    event.button === 2 || currentTool === "erase" ? "." : selectedTile;

  paintAt(cell, strokeChar, strokeLayer);
});

mapCanvas.addEventListener("pointermove", event => {
  const cell = cellFromEvent(event);

  hoverCell = cell;
  updatePosition(cell);

  if (selecting && cell) {
    selection.x2 = cell.x;
    selection.y2 = cell.y;
    updateSelectionInfo();
  } else if (painting && currentTool === "rect" && cell) {
    rectEnd = { x: cell.x, y: cell.y };
  } else if (
    painting &&
    (currentTool === "paint" || currentTool === "erase")
  ) {
    if (!cell) {
      lastCell = null;
    } else {
      paintAt(
        cell,
        strokeChar ??
          (currentTool === "erase" ? "." : selectedTile),
        strokeLayer
      );
    }
  }

  drawMap();
});

mapCanvas.addEventListener("pointerup", () => {
  if (selecting) {
    selecting = false;
    updateSelectionButtons();
    drawMap();
    return;
  }

  if (painting && currentTool === "rect") {
    applyRectFill();
    endStroke();
    drawMap();
    return;
  }

  endStroke();
});

mapCanvas.addEventListener("pointercancel", () => {
  if (selecting) {
    selecting = false;
    updateSelectionButtons();
  }

  if (painting && currentTool === "rect") {
    rectStart = null;
    rectEnd = null;
  }

  endStroke();
  drawMap();
});

mapCanvas.addEventListener("pointerleave", () => {
  if (!painting && !selecting) {
    hoverCell = null;
    updatePosition(null);
    drawMap();
  }
});

mapCanvas.addEventListener("contextmenu", event => {
  event.preventDefault();
});

// ============================================
// ПАЛИТРА И ИНСТРУМЕНТЫ
// ============================================

function buildPalette() {
  paletteElement.innerHTML = "";

  for (const char of PALETTE_ORDER) {
    const info = TILES[char];

    const button = document.createElement("button");
    button.type = "button";
    button.className = "palette-item";
    button.dataset.tile = char;
    button.title = info.name;

    const swatch = document.createElement("span");
    swatch.className = "swatch";
    const icon = PALETTE_ICONS[char];

    if (icon) {
      if (icon.swatchClass) {
        swatch.classList.add(icon.swatchClass);
      }

      const image = document.createElement("img");
      image.className = "swatch-icon" + (icon.iconClass ? ` ${icon.iconClass}` : "");
      image.src = icon.src;
      image.alt = "";
      image.draggable = false;
      swatch.appendChild(image);

      const letter = document.createElement("span");
      letter.className = "swatch-letter";
      letter.textContent = info.letter;
      swatch.appendChild(letter);
    } else {
      swatch.classList.add("empty");
    }

    const name = document.createElement("span");
    name.className = "palette-name";
    name.textContent = info.name;

    button.appendChild(swatch);
    button.appendChild(name);

    button.addEventListener("click", () => {
      selectedTile = char;
      setTool("paint");
      updateTileHint();
    });

    paletteElement.appendChild(button);
  }

  updatePaletteActive();
  updateTileHint();
}

// Подсказка про выбранную клетку: название и что она делает.
function updateTileHint() {
  const info = TILES[selectedTile] || TILES["."];

  if (!tileHintElement) {
    return;
  }

  tileHintElement.textContent =
    `${info.letter || "·"} — ${info.name}. ${info.hint}`;
}

function updatePaletteActive() {
  const items = paletteElement.querySelectorAll(".palette-item");

  for (const item of items) {
    const active =
      (currentTool === "paint" || currentTool === "rect") &&
      item.dataset.tile === selectedTile;

    item.classList.toggle("active", active);
  }
}

function setTool(tool) {
  currentTool = tool;

  if (tool !== "select") {
    selection = null;
    selecting = false;
    updateSelectionInfo();
    updateSelectionButtons();
  }

  paintTool.classList.toggle("active", tool === "paint");
  eraseTool.classList.toggle("active", tool === "erase");
  rectTool.classList.toggle("active", tool === "rect");
  selectTool.classList.toggle("active", tool === "select");
  pasteBtn.classList.toggle("active", tool === "paste");

  updatePaletteActive();
  updatePosition(hoverCell);
  drawMap();
}

function updatePosition(cell) {
  if (!cell) {
    positionElement.textContent = "Клетка: —";
    return;
  }

  const char = grid[cell.y] ? grid[cell.y][cell.x] : ".";
  const info = TILES[char] || TILES["."];
  const wet =
    waterGrid[cell.y]?.[cell.x] === "~" && char !== "G";
  const label =
    wet && char === "."
      ? "Вода (слой)"
      : info.name + (wet ? " (под водой)" : "");

  positionElement.textContent =
    `Клетка: ${cell.x + 1}, ${cell.y + 1} — ${label}`;
}

paintTool.addEventListener("click", () => setTool("paint"));
eraseTool.addEventListener("click", () => setTool("erase"));
rectTool.addEventListener("click", () => setTool("rect"));
selectTool.addEventListener("click", () => setTool("select"));

reachBtn?.addEventListener("click", () => {
  showReach = !showReach;
  reachBtn.classList.toggle("active", showReach);
  if (!showReach && reachInfo) reachInfo.textContent = "";
  drawMap();
});

lightBtn?.addEventListener("click", () => {
  showLight = !showLight;
  lightBtn.classList.toggle("active", showLight);
  if (!showLight && lightInfo) lightInfo.textContent = "";
  drawMap();
});

copyBtn.addEventListener("click", copySelection);
pasteBtn.addEventListener("click", enterPasteMode);
templateBtn.addEventListener("click", applyTemplate);
labyrinthBtn.addEventListener("click", generateLabyrinthFromEditor);
labyrinthRandomBtn.addEventListener("click", rerollLabyrinthSeed);
routeCheckpointsBtn?.addEventListener("click", () =>
  applyRouteAssistant("checkpoints")
);
routeTorchesBtn?.addEventListener("click", () =>
  applyRouteAssistant("torches")
);

miniMap.addEventListener("pointerdown", event => {
  if (!grid.length || !grid[0]) {
    return;
  }

  const rect = miniMap.getBoundingClientRect();

  if (rect.width === 0 || rect.height === 0) {
    return;
  }

  const x = Math.floor(
    ((event.clientX - rect.left) / rect.width) * grid[0].length
  );

  const y = Math.floor(
    ((event.clientY - rect.top) / rect.height) * grid.length
  );

  scrollToCell(
    Math.max(0, Math.min(grid[0].length - 1, x)),
    Math.max(0, Math.min(grid.length - 1, y))
  );
});

jumpStartBtn.addEventListener("click", () => {
  const start = findTile("P");

  if (start) {
    scrollToCell(start.x, start.y);
  }
});

jumpFinishBtn.addEventListener("click", () => {
  const finish = findTile("X");

  if (finish) {
    scrollToCell(finish.x, finish.y);
  }
});

mapScroll.addEventListener("scroll", drawMiniMap);
window.addEventListener("resize", drawMiniMap);

// ============================================
// ПРОВЕРКА УРОВНЯ
// ============================================

function findTile(char) {
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      if (grid[y][x] === char) {
        return { x: x, y: y };
      }
    }
  }

  return null;
}

function gridRows() {
  return rowsToStrings(grid);
}

function validateLevel() {
  const result = validateLevelRows(gridRows(), rowsToStrings(waterGrid));

  if (levelDark && !gridRows().some(row => row.includes("t"))) {
    result.warnings.push(
      "тёмный уровень без факелов — видно только вокруг героя"
    );
  }

  return result;
}

function updateStats() {
  const counts = countLevelTiles(gridRows());
  const width = grid[0] ? grid[0].length : 0;

  statsElement.textContent =
    `${width} × ${grid.length}` +
    ` · монет: ${counts.C || 0}` +
    ` · врагов: ${(counts.E || 0) + (counts.T || 0)}`;
}

// При рисовании проверяем с задержкой: полная проверка
// с достижимостью на каждую клетку тормозит большие карты.
function scheduleValidation() {
  clearTimeout(validationTimer);

  validationTimer = setTimeout(updateValidation, 150);
}

function getDesignInfo() {
  const key = `${snapshotKey(snapshotGrid())}|dark:${levelDark ? 1 : 0}`;

  if (designCache.key === key) {
    return designCache.data;
  }

  const info = analyzeLevelDesign(rowsToStrings(grid), {
    dark: levelDark,
    water: rowsToStrings(waterGrid)
  });
  designCache = { key, data: info };
  return info;
}

function updateDesignInfo() {
  if (!designInfo) {
    return;
  }

  const info = getDesignInfo();

  if (info.warnings.length > 0) {
    designInfo.textContent = `Подсказки: ${info.warnings.join(" · ")}`;
    designInfo.classList.add("warn");
  } else {
    designInfo.textContent =
      `Подсказки: замечаний нет · маршрут ${Math.round(info.routeLength)} клеток` +
      ` · чекпоинтов на маршруте: ${info.checkpointsOnRoute}`;
    designInfo.classList.remove("warn");
  }
}

function applyRouteAssistant(mode) {
  const plan = planRouteAssist(rowsToStrings(grid), {
    dark: levelDark,
    water: rowsToStrings(waterGrid),
    checkpoints: mode === "checkpoints",
    torches: mode === "torches"
  });
  const cells = mode === "checkpoints" ? plan.checkpoints : plan.torches;

  if (cells.length === 0) {
    const message =
      mode === "checkpoints"
        ? "Чекпоинты уже стоят по маршруту."
        : levelDark
          ? "У старта, чекпоинтов и финиша уже есть факелы."
          : "Факелы нужны только в тёмном уровне — включи «Тёмный уровень».";
    showToast(message, "warn");
    return;
  }

  const before = snapshotGrid();

  for (const cell of cells) {
    grid[cell.y][cell.x] = mode === "checkpoints" ? "F" : "t";
  }

  undoStack.push(before);

  if (undoStack.length > MAX_UNDO) {
    undoStack.shift();
  }

  redoStack = [];
  dirty = true;

  drawMap();
  updateStats();
  updateValidation();
  updateUndoButtons();
  updatePosition(null);
  clearSelectionState();
  drawMiniMap();
  scheduleDraftSave();

  showToast(
    mode === "checkpoints"
      ? `Добавлено чекпоинтов: ${cells.length}.`
      : `Добавлено факелов: ${cells.length}.`,
    "success"
  );
}

function updateValidation() {
  const result = validateLevel();

  updateDesignInfo();
  validationElement.classList.remove("ok", "warn", "error");

  if (result.errors.length > 0) {
    validationElement.classList.add("error");
    validationElement.textContent = "Проверка: " + result.errors.join("; ");
    return;
  }

  if (result.warnings.length > 0) {
    validationElement.classList.add("warn");
    validationElement.textContent = "Проверка: " + result.warnings.join("; ");
    return;
  }

  validationElement.classList.add("ok");
  validationElement.textContent = "Проверка: всё хорошо";
}

// ============================================
// ЗАГРУЗКА, СОХРАНЕНИЕ, ТЕСТ
// ============================================

function applyGrid(rows, name, id, markDirty, biome, author, note, pack, water = null, abilities = null, dark = false) {
  const data = normalizeLevelData(rows, water);

  if (!data.rows || !data.water) {
    showToast("Карта не подходит: нужны строки одной длины (от 8 до 120 клеток).", "error");
    return false;
  }

  grid = data.rows.map(row => row.split(""));
  waterGrid = data.water.map(row => row.split(""));

  levelId = id || null;
  levelBiome = LEVEL_BIOMES.includes(biome) ? biome : "grass";
  levelAuthor = typeof author === "string" ? author : "";
  levelNote = typeof note === "string" ? note : "";
  levelPack = typeof pack === "string" ? pack : "";
  syncAbilityInputs(abilities);
  levelDark = dark === true;
  if (darkToggle) {
    darkToggle.checked = levelDark;
  }

  levelAuthorInput.value = levelAuthor;
  levelNoteInput.value = levelNote;
  levelPackInput.value = levelPack;
  biomeSelect.value = levelBiome;
  importedSettings = null;
  levelNameInput.value = name || "Мой уровень";

  levelWidthInput.value = grid[0].length;
  levelHeightInput.value = grid.length;

  resizeCanvasToGrid();
  drawMap();
  updateStats();
  updateValidation();
  updateUndoButtons();
  updateDeleteButton();
  updatePosition(null);
  clearSelectionState();
  drawMiniMap();
  scheduleDraftSave();

  dirty = Boolean(markDirty);

  return true;
}

function resetToNewLevel(askFirst, quiet) {
  if (
    askFirst &&
    dirty &&
    !confirm("Несохранённые изменения будут потеряны. Создать новый уровень?")
  ) {
    return;
  }

  const template = createTemplateGrid(24, 12);

  undoStack = [];
  redoStack = [];
  levelId = null;
  clearEditorDraft();

  applyGrid(rowsToStrings(template), "Мой уровень", null, false, "grass", "", "", "");

  loadSelect.value = "";
  updateUndoButtons();

  if (!quiet) {
    showToast("Новый уровень создан");
  }
}

function refreshLoadOptions(selectedValue) {
  const previous = selectedValue === undefined ? loadSelect.value : selectedValue;

  loadSelect.innerHTML = "";

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "— выбери уровень —";
  loadSelect.appendChild(placeholder);

  const builtinGroup = document.createElement("optgroup");
  builtinGroup.label = "Готовые уровни";

  LEVELS.forEach((rows, index) => {
    const option = document.createElement("option");
    option.value = `builtin:${index}`;
    option.textContent = `${index + 1}. ${LEVEL_NAMES[index]}`;
    builtinGroup.appendChild(option);
  });

  loadSelect.appendChild(builtinGroup);

  const customLevels = getCustomLevels();
  const customGroup = document.createElement("optgroup");
  customGroup.label = "Мои уровни";

  if (customLevels.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Пока нет сохранённых уровней";
    option.disabled = true;
    customGroup.appendChild(option);
  } else {
    for (const level of customLevels) {
      const option = document.createElement("option");
      option.value = `custom:${level.id}`;
      option.textContent = level.pack ? `${level.pack} — ${level.name}` : level.name;
      customGroup.appendChild(option);
    }
  }

  loadSelect.appendChild(customGroup);

  const hasPrevious = Array.from(loadSelect.options).some(
    option => option.value === previous
  );

  loadSelect.value = hasPrevious ? previous : "";
}

function loadSelectedLevel() {
  const value = loadSelect.value;

  if (!value) {
    showToast("Сначала выбери уровень в списке.", "error");
    return;
  }

  if (value.startsWith("builtin:")) {
    const index = Number(value.split(":")[1]);
    const rows = normalizeLevelRows(LEVELS[index]);

    if (!rows) {
      showToast("Не удалось прочитать готовый уровень.", "error");
      return;
    }

    if (dirty && !confirm("Несохранённые изменения будут потеряны. Загрузить уровень?")) {
      return;
    }

    undoStack = [];
    redoStack = [];
    updateUndoButtons();

    const name = `${LEVEL_NAMES[index]} (копия)`;

    applyGrid(
      rows,
      name,
      null,
      true,
      CLASSIC_LEVEL_BIOMES[index] || "grass",
      "",
      "",
      ""
    );
    showToast("Готовый уровень загружен. «Сохранить» создаст твою копию.");
    return;
  }

  if (value.startsWith("custom:")) {
    const id = value.slice("custom:".length);
    const level = getCustomLevel(id);

    if (!level) {
      showToast("Уровень не найден. Обнови список.", "error");
      refreshLoadOptions("");
      return;
    }

    if (dirty && !confirm("Несохранённые изменения будут потеряны. Загрузить уровень?")) {
      return;
    }

    undoStack = [];
    redoStack = [];
    updateUndoButtons();

    applyGrid(
      level.rows,
      level.name,
      level.id,
      false,
      level.biome || "grass",
      level.author,
      level.note,
      level.pack,
      level.water,
      level.abilities,
      level.dark === true
    );
    showToast(`Загружен уровень «${level.name}».`);
  }
}

function saveCurrentLevel() {
  const result = validateLevel();

  if (result.errors.length > 0) {
    updateValidation();
    showToast("Нельзя сохранить: " + result.errors.join("; "), "error");
    return;
  }

  const name = levelNameInput.value.trim() || "Мой уровень";
  const rows = rowsToStrings(grid);

  const saved = saveCustomLevel({
    id: levelId,
    name: name,
    rows: rows,
    water: rowsToStrings(waterGrid),
    biome: levelBiome,
    author: levelAuthor,
    note: levelNote,
    pack: levelPack,
    abilities: readAbilityInputs(),
    dark: levelDark
  });

  if (!saved) {
    showToast("Не удалось сохранить уровень в браузере. Проверь настройки.", "error");
    return;
  }

  levelId = saved.id;
  levelNameInput.value = saved.name;
  levelAuthor = saved.author;
  levelNote = saved.note;
  levelPack = saved.pack;
  syncAbilityInputs(saved.abilities);
  levelDark = saved.dark === true;
  if (darkToggle) {
    darkToggle.checked = levelDark;
  }
  levelAuthorInput.value = saved.author;
  levelNoteInput.value = saved.note;
  levelPackInput.value = saved.pack;
  dirty = false;

  if (draftTimer) {
    clearTimeout(draftTimer);
    draftTimer = null;
  }

  clearEditorDraft();
  updateSelectionButtons();

  // Настройки, пришедшие вместе с импортированным JSON,
  // привязываем к новому id уровня.
  if (importedSettings) {
    saveLevelSettings(`custom:${saved.id}`, importedSettings);
    importedSettings = null;
  }

  refreshLoadOptions(`custom:${saved.id}`);
  updateDeleteButton();

  if (result.warnings.length > 0) {
    showToast("Сохранено, но есть замечания: " + result.warnings.join("; "), "warn");
  } else if (!saved.author) {
    showToast(
      `Уровень «${saved.name}» сохранён без автора: впиши ник, чтобы его увидели в списке.`,
      "warn"
    );
  } else {
    showToast(`Уровень «${saved.name}» сохранён.`, "success");
  }
}

function testCurrentLevel() {
  const result = validateLevel();

  if (result.errors.length > 0) {
    updateValidation();
    showToast("Перед проверкой исправь: " + result.errors.join("; "), "error");
    return;
  }

  const name = levelNameInput.value.trim() || "Проверка уровня";
  const rows = rowsToStrings(grid);

  if (!saveTestLevel({ name: name, rows: rows, water: rowsToStrings(waterGrid), biome: levelBiome, author: levelAuthor, note: levelNote, pack: levelPack, abilities: readAbilityInputs(), dark: levelDark })) {
    showToast("Не удалось подготовить уровень к проверке.", "error");
    return;
  }

  const testWindow = window.open("index.html?test=1", "_blank");

  if (!testWindow) {
    // Некоторые браузеры не открывают файл из файла в новой вкладке:
    // тогда проверяем здесь же (черновик уже сохранён).
    showToast("Открываю проверку в этой вкладке.", "warn");
    window.location.href = "index.html?test=1";
    return;
  }

  showToast("Проверка открыта в новой вкладке.", "success");
}

// ============================================
// ОТМЕНА И ВОЗВРАТ
// ============================================

function updateUndoButtons() {
  undoBtn.disabled = undoStack.length === 0;
  redoBtn.disabled = redoStack.length === 0;
}

function undo() {
  if (undoStack.length === 0) {
    return;
  }

  redoStack.push(snapshotGrid());

  const previous = undoStack.pop();

  applyGrid(
    previous.rows,
    levelNameInput.value,
    levelId,
    true,
    levelBiome,
    levelAuthor,
    levelNote,
    levelPack,
    previous.water,
    levelAbilities,
    levelDark
  );
  showToast("Действие отменено");
}

function redo() {
  if (redoStack.length === 0) {
    return;
  }

  undoStack.push(snapshotGrid());

  const next = redoStack.pop();

  applyGrid(
    next.rows,
    levelNameInput.value,
    levelId,
    true,
    levelBiome,
    levelAuthor,
    levelNote,
    levelPack,
    next.water,
    levelAbilities,
    levelDark
  );
  showToast("Действие возвращено");
}

undoBtn.addEventListener("click", undo);
redoBtn.addEventListener("click", redo);

// ============================================
// РАЗМЕР, НОВЫЙ, УДАЛЕНИЕ
// ============================================

function applyResize() {
  const width = Math.round(
    Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Number(levelWidthInput.value) || 24))
  );

  const height = Math.round(
    Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, Number(levelHeightInput.value) || 12))
  );

  const oldWidth = grid[0].length;
  const oldHeight = grid.length;

  if (width === oldWidth && height === oldHeight) {
    showToast("Размер не изменился.");
    return;
  }

  const before = snapshotGrid();
  const nextGrid = [];
  const nextWaterGrid = [];

  for (let y = 0; y < height; y++) {
    const row = new Array(width).fill(".");
    const waterRow = new Array(width).fill(".");

    for (let x = 0; x < width; x++) {
      if (y < oldHeight && x < oldWidth) {
        row[x] = grid[y][x];

        if (waterGrid[y]?.[x] === "~") {
          waterRow[x] = "~";
        }
      }
    }

    nextGrid.push(row);
    nextWaterGrid.push(waterRow);
  }

  grid = nextGrid;
  waterGrid = nextWaterGrid;

  undoStack.push(before);
  redoStack = [];

  levelWidthInput.value = width;
  levelHeightInput.value = height;

  resizeCanvasToGrid();
  drawMap();
  updateStats();
  updateValidation();
  updateUndoButtons();
  updatePosition(null);
  clearSelectionState();
  drawMiniMap();
  scheduleDraftSave();

  dirty = true;

  showToast(`Новый размер: ${width} × ${height}`);
}

function updateDeleteButton() {
  deleteBtn.disabled = !(levelId && getCustomLevel(levelId));
}

function deleteCurrentLevel() {
  if (!levelId) {
    return;
  }

  const level = getCustomLevel(levelId);

  if (!level) {
    updateDeleteButton();
    return;
  }

  if (!confirm(`Удалить уровень «${level.name}» из браузера?`)) {
    return;
  }

  if (!deleteCustomLevel(levelId)) {
    showToast("Не удалось удалить уровень.", "error");
    return;
  }

  levelId = null;
  dirty = true;

  refreshLoadOptions("");
  updateDeleteButton();

  showToast("Уровень удалён. Нажми «Сохранить», если хочешь вернуть его.", "success");
}

// ============================================
// ЭКСПОРТ И ИМПОРТ JSON
// ============================================

function safeFileName(name) {
  const cleaned = name
    .trim()
    .replace(/[^a-zA-Zа-яА-Я0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");

  return cleaned || "level";
}

function exportCurrentLevel() {
  const name = levelNameInput.value.trim() || "Мой уровень";

  const water = rowsToStrings(waterGrid);
  const data = {
    version: 1,
    name: name,
    biome: levelBiome,
    author: levelAuthor,
    note: levelNote,
    pack: levelPack,
    abilities: readAbilityInputs(),
    dark: levelDark,
    rows: rowsToStrings(grid),
    ...(hasWaterRows(water) ? { water } : {}),
    updatedAt: Date.now()
  };

  if (levelId) {
    const settings = getLevelSettings(`custom:${levelId}`);

    if (settings) {
      data.settings = settings;
    }
  }

  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `${safeFileName(name)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);

  showToast("Файл JSON скачан.", "success");
}

function exportPack() {
  const levels = sortLevelsByPack(getCustomLevels());

  if (levels.length === 0) {
    showToast("Своих уровней пока нет — пак будет пустым.", "error");
    return;
  }

  if (!confirm(`В пак попадут все свои уровни (${levels.length}). Скачать?`)) {
    return;
  }

  const entries = levels.map(level => ({
    ...level,
    settings: getLevelSettings(`custom:${level.id}`)
  }));

  const pack = buildPack(entries, "Мои уровни", "");
  const blob = new Blob([JSON.stringify(pack, null, 2)], {
    type: "application/json"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `${safeFileName(pack.name)}_pack.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);

  showToast(`Пак из ${entries.length} уровней скачан.`, "success");
}

function importFromFile(file) {
  const reader = new FileReader();

  reader.onload = () => {
    let data;

    try {
      data = JSON.parse(String(reader.result));
    } catch {
      showToast("Это не JSON-файл уровня.", "error");
      return;
    }

    if (dirty && !confirm("Несохранённые изменения будут потеряны. Загрузить файл?")) {
      return;
    }

    // Пак: { type: "pack", levels: [...] } или просто массив уровней
    const isPack =
      Array.isArray(data) ||
      (data && Array.isArray(data.levels));

    if (isPack) {
      const { pack, errors } = parsePack(data);

      if (!pack) {
        showToast(
          "В файле нет подходящих уровней. " + errors.join("; "),
          "error"
        );
        return;
      }

      const existing = getCustomLevels();
      const saved = [];
      let skipped = 0;

      for (const [index, item] of pack.levels.entries()) {
        const duplicate = existing.some(
          level =>
            level.name === item.name &&
            level.rows.join("\n") === item.rows.join("\n") &&
            (level.water || []).join("\n") ===
              (item.water || []).join("\n")
        );

        if (duplicate) {
          skipped += 1;
          continue;
        }

        const level = saveCustomLevel({
          name: item.name,
          rows: item.rows,
          water: item.water,
          biome: item.biome,
          author: item.author,
          note: item.note,
          pack: item.pack || pack.name,
          order: Number.isInteger(item.order) ? item.order : index,
          imported: true,
          abilities: item.abilities,
          dark: item.dark === true
        });

        if (!level) {
          skipped += 1;
          continue;
        }

        if (item.settings) {
          saveLevelSettings(`custom:${level.id}`, item.settings);
        }

        saved.push(level);
      }

      if (saved.length === 0) {
        showToast(
          `Пак «${pack.name}» не добавлен: нет новых уровней. ` +
            `Пропущено: ${skipped + errors.length}.`,
          "warn"
        );
        return;
      }

      undoStack = [];
      redoStack = [];
      refreshLoadOptions(`custom:${saved[0].id}`);

      applyGrid(
        saved[0].rows,
        saved[0].name,
        saved[0].id,
        false,
        saved[0].biome || "grass",
        saved[0].author,
        saved[0].note,
        saved[0].pack,
        saved[0].water,
        saved[0].abilities,
        saved[0].dark === true
      );
      loadSelect.value = `custom:${saved[0].id}`;
      updateUndoButtons();

      const problems = skipped + errors.length;

      showToast(
        `Пак «${pack.name}»: добавлено уровней — ${saved.length}` +
          (problems > 0
            ? `, пропущено ${problems} (уже есть или не читаются).`
            : "."),
        problems > 0 ? "warn" : "success"
      );
      return;
    }

    const clean = sanitizeLevel(data);

    if (!clean) {
      showToast("В файле нет подходящей карты уровня.", "error");
      return;
    }

    undoStack = [];
    redoStack = [];

    applyGrid(
      clean.rows,
      clean.name,
      null,
      true,
      clean.biome || "grass",
      clean.author,
      clean.note,
      clean.pack,
      clean.water,
      clean.abilities,
      clean.dark === true
    );
    importedSettings = sanitizeSettingsOverrides(data && data.settings);
    loadSelect.value = "";

    updateUndoButtons();
    showToast(`Уровень «${clean.name}» загружен из файла.`, "success");
  };

  reader.onerror = () => {
    showToast("Не удалось прочитать файл.", "error");
  };

  reader.readAsText(file);
}

// ============================================
// ВСПЛЫВАЮЩЕЕ СООБЩЕНИЕ
// ============================================

function showToast(message, type) {
  toastElement.textContent = message;
  toastElement.className = "toast visible";

  if (type) {
    toastElement.classList.add(type);
  }

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toastElement.classList.remove("visible");
  }, 3400);
}

// ============================================
// КНОПКИ И ГОРЯЧИЕ КЛАВИШИ
// ============================================

document.getElementById("newBtn").addEventListener("click", () => {
  resetToNewLevel(true);
});

document.getElementById("saveBtn").addEventListener("click", saveCurrentLevel);
shortcutsBtn.addEventListener("click", () => shortcutsDialog.showModal());
shortcutsClose.addEventListener("click", () => shortcutsDialog.close());
shortcutsDialog.addEventListener("click", event => {
  if (event.target === shortcutsDialog) {
    shortcutsDialog.close();
  }
});
document.getElementById("testBtn").addEventListener("click", testCurrentLevel);
document.getElementById("resizeBtn").addEventListener("click", applyResize);
document.getElementById("loadBtn").addEventListener("click", loadSelectedLevel);
document.getElementById("deleteBtn").addEventListener("click", deleteCurrentLevel);
document.getElementById("exportBtn").addEventListener("click", exportCurrentLevel);
document.getElementById("exportPackBtn").addEventListener("click", exportPack);
document.getElementById("importBtn").addEventListener("click", () => importInput.click());

importInput.addEventListener("change", () => {
  const file = importInput.files && importInput.files[0];

  if (file) {
    importFromFile(file);
  }

  importInput.value = "";
});

levelNameInput.addEventListener("input", () => {
  dirty = true;
  scheduleDraftSave();
});

// Автор, описание и пак живут в состоянии редактора и в черновике
function bindMetaField(input, assign) {
  input.addEventListener("input", () => {
    assign(input.value);
    dirty = true;
    scheduleDraftSave();
  });
}

bindMetaField(levelAuthorInput, value => {
  levelAuthor = value;
});

bindMetaField(levelNoteInput, value => {
  levelNote = value;
});

bindMetaField(levelPackInput, value => {
  levelPack = value;
});

biomeSelect.addEventListener("change", () => {
  levelBiome = LEVEL_BIOMES.includes(biomeSelect.value)
    ? biomeSelect.value
    : "grass";

  dirty = true;
  scheduleDraftSave();

  const biomeNames = {
    grass: "Выбран обычный биом.",
    forest: "Выбран лесной биом.",
    caves: "Выбран пещерный биом.",
    snow: "Выбран снежный биом.",
    sky: "Выбран небесный биом.",
    castle: "Выбран биом замка."
  };

  showToast(biomeNames[levelBiome], "success");
});

for (const id of ABILITY_IDS) {
  abilityInputs[id]?.addEventListener("change", () => {
    levelAbilities = readAbilityInputs();
    dirty = true;
    scheduleDraftSave();
  });
}

darkToggle?.addEventListener("change", () => {
  levelDark = darkToggle.checked;
  dirty = true;
  scheduleDraftSave();
  scheduleValidation();
  drawMap();
});

window.addEventListener("keydown", event => {
  if (event.code === "F1") {
    event.preventDefault();

    if (shortcutsDialog.open) {
      shortcutsDialog.close();
    } else {
      shortcutsDialog.showModal();
    }

    return;
  }

  if (shortcutsDialog.open) {
    if (event.code === "Escape") {
      event.preventDefault();
      shortcutsDialog.close();
    }

    return;
  }

  const tag = (event.target.tagName || "").toLowerCase();

  if (tag === "input" || tag === "textarea" || tag === "select") {
    return;
  }

  const ctrl = event.ctrlKey || event.metaKey;

  if (/^Digit[1-9]$/.test(event.code) && !ctrl && !event.altKey) {
    const char = PALETTE_ORDER[Number(event.code.slice(5)) - 1];

    if (char) {
      event.preventDefault();
      selectedTile = char;
      updateTileHint();
      setTool("paint");
    }

    return;
  }

  if (ctrl && event.code === "KeyZ") {
    event.preventDefault();

    if (event.shiftKey) {
      redo();
    } else {
      undo();
    }

    return;
  }

  if (ctrl && event.code === "KeyY") {
    event.preventDefault();
    redo();
    return;
  }

  if (ctrl && event.code === "KeyS") {
    event.preventDefault();
    saveCurrentLevel();
    return;
  }

  if (ctrl && event.code === "KeyC") {
    event.preventDefault();
    copySelection();
    return;
  }

  if (ctrl && event.code === "KeyV") {
    event.preventDefault();
    enterPasteMode();
    return;
  }

  if (ctrl && event.code === "KeyX") {
    event.preventDefault();
    cutSelection();
    return;
  }

  if (event.code === "Escape") {
    setTool("paint");
    showToast("Выделение и режим вставки сброшены.");
    return;
  }

  if (event.code === "Delete" || event.code === "Backspace") {
    if (selection) {
      event.preventDefault();
      deleteSelection();
    }

    return;
  }

  if (event.code === "KeyB") {
    setTool("paint");
  }

  if (event.code === "KeyE") {
    setTool("erase");
  }

  if (event.code === "KeyR") {
    setTool("rect");
  }

  if (event.code === "KeyS") {
    setTool("select");
  }
});

// Предупреждаем, если уходим со страницы с несохранённой картой
window.addEventListener("beforeunload", event => {
  if (!dirty) {
    return;
  }

  event.preventDefault();
  event.returnValue = "";
});

// ============================================
// ЗАПУСК
// ============================================

if (ensureAccountSession()) {
buildPalette();
buildTemplateOptions();
refreshLoadOptions();

const restoredDraft = getEditorDraft();

if (restoredDraft) {
  undoStack = [];
  redoStack = [];
  applyGrid(
    restoredDraft.rows,
    restoredDraft.name,
    restoredDraft.levelId,
    true,
    restoredDraft.biome || "grass",
    restoredDraft.author,
    restoredDraft.note,
    restoredDraft.pack,
    restoredDraft.water,
    restoredDraft.abilities,
    restoredDraft.dark === true
  );
  loadSelect.value = "";
  showToast(
    "Черновик восстановлен. Не забудь сохранить уровень.",
    "warn"
  );
} else {
  resetToNewLevel(false, true);
}

updateUndoButtons();
updateSelectionButtons();
updateSelectionInfo();
drawMiniMap();
}
