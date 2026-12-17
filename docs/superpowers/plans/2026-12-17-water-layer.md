# Слой воды в уровнях: план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Вода перестаёт быть клеткой карты и становится отдельным необязательным слоем `water` в JSON уровня. В обычных клетках `rows` можно свободно класть монеты, ключи, реликвии, кристаллы, врагов, решётки и лестницы — в том числе прямо под водой. Старые карты с `~` в `rows` читаются и мигрируют автоматически; редактор умеет рисовать водный слой, не стирая объекты; пещеры используют слой воды и содержат подводные монеты и реликвию.

**Architecture:** `src/core/level-format.js` владеет форматом: `normalizeWaterRows`, `normalizeLevelData` (миграция легаси `~` из `rows` в `water`), `validateLevelRows(rows, water)`, `parseLevel` с полем `water`. `src/game/water.js` строит объём воды из слоя (`buildWaterRectsFromLevel`), игнорируя клетки `G`. `world.js`/`game.js`/`world-rows.js` передают `water` из пака, своих уровней и теста в загрузчик. Генератор пещер строит карту и водный слой отдельно и кладёт объекты под воду. Редактор хранит `grid` и `waterGrid` рядом, рисует воду полупрозрачным слоем поверх клеток (но не над `G`), а инструмент `~` (и ластик при выбранной воде) правит только водный слой. Формат аддитивный: старые JSON без `water` валидны.

**Tech Stack:** Vite, ES-модули, Canvas 2D, Vitest, ESLint, без новых зависимостей.

**Spec:** `docs/superpowers/specs/2026-12-17-big-world-design.md` (раздел 6.6 «Новые клетки» — расширение формата) и одобренное решение в диалоге: вода — отдельный слой, а не клетка.

## Global Constraints

- Сетка 48×48, `LEVEL_LIMITS.maxWidth = 120`, `maxHeight = 40`; формат меняется только аддитивно.
- Старые карты с `~` в `rows` (уровни 1–8, паки, свои уровни, черновики) остаются читаемыми и мигрируют в `water` при разборе/загрузке; старые JSON без `water` валидны.
- Уровни 1–8 не менять; классика, паки «Испытания»/«Серьёзные», свои уровни, тест редактора работают.
- Слои: `rows` — обычная карта (клетки, объекты, враги); `water` — только `.` и `~` (вода). В `rows` нового формата `~` не пишется (остаётся в `TILE_CHARS` для легаси).
- Вода в слое на клетке с `G` (землёй) не считается водой и не рисуется: земля перекрывает воду. На клетках с объектами/лестницами/решётками/платформами вода остаётся.
- Профиль, награды, способности, Большой мир и физика плавания не меняются; `state.abilities.swim`/опасность без `swim` работают как раньше.
- `prefers-reduced-motion`, лимиты частиц/света, компактный HUD — сохранить.
- Комментарии и UI по-русски, имена в коде по-английски. Коммиты `тип: что сделал`.
- Перед коммитом: `npm run lint`, `npm test`, `npm run build`, `npm run build:offline` зелёные. Тесты (`node`) не импортируют DOM-модули (`editor.js`, `game.js`, `render.js`, `world.js`, `player.js`).

## Review Focus

1. **Совместимость и миграция:** старый JSON/черновик/пак с `~` в `rows` читается; `parseLevel` переносит `~` в `water`, чистит `rows`; старые сохранения в localStorage не теряются и не падают; JSON без `water` валиден.
2. **Вода как объём, а не клетка:** монета/ключ/реликвия/кристалл/враг/решётка/лестница в той же клетке, что и `water: "~"`, не создают «сухую дыру»: `isInWater` истинно, плавание/опасность работают, `G` перекрывает воду (вода под землёй игнорируется), вода рисуется под тайлами и объектами, объекты под водой видны.
3. **Редактор:** инструмент `~` рисует только водный слой (не стирает монету/ключ/землю в `rows`); правый клик и ластик при выбранной воде убирают воду; прямоугольник, отмена/возврат, изменение размера, черновик, сохранение, загрузка, тест, копирование/вставка и импорт/экспорт сохраняют оба слоя; старый уровень с `~` в `rows` открывается с водой и без `~` в клетках.
4. **Пещеры и пак:** `worlds-pack.json` хранит `{ rows, water }` для всех уровней; вода в пещерах считается по слою; под водой есть монеты (и реликвия в caves-3), а не только на суше; контракты размеров/ярусов/V/решёток/босса по-прежнему проходят.
5. **Регрессии:** классика, лес, паки, свои уровни, офлайн-сборка, физика плавания и опасной воды, боссы и редактор работают; производительность 120×24 не проседает (сбор воды склеивает отрезки, вода рисуется одним слоем).

## File Structure

Создать:
- `tests/format-water.test.js` (или расширение `tests/level-format.test.js`) — формат, миграция, валидация слоя.

Изменить:
- `src/core/level-format.js` — `normalizeWaterRows`, `normalizeLevelData`, `hasWaterRows`, `parseLevel`, `validateLevelRows`.
- `src/game/water.js` — `buildWaterRectsFromLevel`.
- `src/game/world.js`, `src/game/game.js`, `src/data/world-rows.js` — загрузка `water`.
- `scripts/build-worlds.mjs`, `src/data/worlds-pack.json`, `tests/worlds-pack.test.js` — пещеры на слое воды, подводные объекты.
- `src/game/render.js` — порядок отрисовки воды (под тайлами/объектами).
- `src/core/storage.js`, `src/core/level-pack.js`, тесты `level-storage`, `level-pack`, `pack-levels`.
- `src/editor/editor.js` (и при необходимости `editor.html` подсказки) — водный слой.
- `README.md`, `AGENTS.md`.

---

### Task 1: Формат уровня — слой `water`, миграция легаси `~`, валидация

**Files:**
- Modify: `src/core/level-format.js`
- Test: `tests/level-format.test.js`

**Interfaces:**
- `export const WATER_SYMBOL = "~";`
- `export function normalizeWaterRows(rawWater, width, height)` → `string[] | null`:
  - `rawWater == null` → массив `height` строк `".".repeat(width)`;
  - не массив или есть нестроковая строка → `null`;
  - иначе приводит к `height` строкам длины `width` (короткие строки дополняет `.`, лишние/короткие ряды дополняет/обрезает, как `normalizeLevelRows`), символы не фильтрует (их проверит валидатор).
- `export function normalizeLevelData(rawRows, rawWater = null)` → `{ rows, water } | { rows: null, water: null } | { rows, water: null }`:
  - нормализует `rows` и `water`; если `water` невалиден — `water: null`;
  - мигрирует легаси: для каждой клетки `~` в `rows` ставит `"."` в `rows` и `"~"` в `water` на той же позиции (если в `water` уже `~`, остаётся `~`).
- `export function hasWaterRows(water)` → `true`, если в строках есть `~`.
- `parseLevel(raw)` возвращает уровень с полем `water: string[]` (нормализованный слой после миграции); при невалидном `water` — `{ level: null, errors: [...] }` с ошибкой про слой воды.
- `validateLevelRows(rawRows, rawWater = null)`:
  - старые проверки `rows` без изменений (`~` в `rows` допустим как легаси);
  - если `rawWater != null`: нормализует слой; не массив строк → ошибка «слой воды должен быть массивом строк»; символы вне `.`/`~` → ошибка «в слое воды недопустимые символы: …».

- [ ] **Step 1: Написать падающие тесты в `tests/level-format.test.js`**

Добавить:
```js
import {
  hasWaterRows,
  normalizeLevelData,
  normalizeWaterRows
} from "../src/core/level-format.js";

describe("слой воды", () => {
  it("нормализует отсутствующий слой в пустые строки", () => {
    expect(normalizeWaterRows(undefined, 4, 2)).toEqual(["....", "...."]);
    expect(normalizeWaterRows(null, 3, 1)).toEqual(["..."]);
  });

  it("дополняет слой воды до размеров карты", () => {
    expect(normalizeWaterRows(["~~", "~"], 4, 3)).toEqual([
      "~~..",
      "~...",
      "...."
    ]);
  });

  it("мигрирует легаси-воду из rows в слой water", () => {
    const data = normalizeLevelData(
      ["....", ".P~.", "GGGG"],
      null
    );
    expect(data.rows).toEqual(["....", ".P..", "GGGG"]);
    expect(data.water).toEqual(["....", "..~.", "...."]);
  });

  it("не трогает объект под водой в слое", () => {
    const data = normalizeLevelData(
      [".C..", ".P..", "GGGG"],
      ["~...", "~...", "...."]
    );
    expect(data.rows[0]).toBe(".C..");
    expect(data.water[0]).toBe("~...");
    expect(hasWaterRows(data.water)).toBe(true);
    expect(hasWaterRows(normalizeWaterRows(null, 4, 1))).toBe(false);
  });
});
```
В `parseLevel`:
- тест «читает слой воды и возвращает его»: `parseLevel({ rows: ["....", ".P..", "GGGG"], water: ["~...", "....", "...."] }).level.water[0] === "~..."`;
- тест «старый JSON с ~ в rows мигрирует»: `parseLevel({ rows: ["....", ".P~.", "GGGG"] })` → `level.rows[1] === ".P.."`, `level.water[1] === "..~."`;
- тест «битый слой воды — ошибка»: `parseLevel({ rows: ["....", ".P..", "GGGG"], water: "нет" }).level === null`.

В `validateLevelRows`:
- тест «слой воды с чужим символом — ошибка»: `validateLevelRows(["....", ".P.X", "GGGG"], ["....", "..G.", "...."]).errors` содержит `слой воды`;
- тест «слой воды не массив — ошибка»;
- тест «корректный слой воды проходит без ошибок».

- [ ] **Step 2: Убедиться, что тесты падают**

Run: `npx vitest run tests/level-format.test.js`
Expected: FAIL — нет `normalizeWaterRows`, `parseLevel` не возвращает `water`, валидатор не проверяет слой.

- [ ] **Step 3: Реализовать в `src/core/level-format.js`**

- Добавить `WATER_SYMBOL`, `WATER_CHARS = new Set([".", "~"])`, функции из `Interfaces`.
- В `parseLevel`: использовать `normalizeLevelData(raw.rows, raw.water)`; если `rows === null` — прежняя ошибка про размеры; если `water === null` — ошибка «слой воды должен быть массивом строк»; в `level` добавить `water`.
- В `validateLevelRows(rawRows, rawWater = null)`: после существующих проверок `rawRows` добавить проверку слоя: нормализовать `normalizeWaterRows(rawWater, width, rawRows.length)`; при `null` ошибка; при символах вне `.`/`~` ошибка со списком уникальных символов. Не менять существующие проверки/предупреждения для `rows`.

- [ ] **Step 4: Прогнать тесты и коммит**

Run: `npx vitest run tests/level-format.test.js && npm test`
Expected: PASS (остальные тесты могут требовать обновления позже в своих задачах; на этом шаге допустимо только падение тестов, ожидающих старую форму `parseLevel` без `water` — поправить их сразу, если такие есть).

```bash
git add src/core/level-format.js tests/level-format.test.js
git commit -m "feat: слой воды в формате уровня и миграция легаси ~"
```

---

### Task 2: Вода в движке — сбор из слоя, загрузка в `world.js`, `game.js`, `world-rows.js`

**Files:**
- Modify: `src/game/water.js`, `src/game/world.js`, `src/game/game.js`, `src/data/world-rows.js`
- Test: `tests/water.test.js`

**Interfaces:**
- `src/game/water.js` добавляет:
  - `buildWaterRectsFromLevel(rows, water, tileSize = 48)` → `Array<{x,y,w,h}>`:
    - вода = легаси-`~` в `rows` (на случай старых карт, если миграция не выполнялась) **или** `water[y][x] === "~"`, причём клетка с `rows[y][x] === "G"` воду слоя не даёт;
    - горизонтальные отрезки склеиваются в прямоугольники (как `buildWaterRects`).
- `src/game/world.js loadLevel`: `state.waters = buildWaterRectsFromLevel(level.rows, level.water, TILE)`.
- `src/data/world-rows.js`:
  - `getLevelRows(levelId)` — как раньше возвращает `rows` (поддерживает и новый объект `{ rows, water }`, и старый массив);
  - `getLevelData(levelId)` → `{ rows, water } | null` (для старого массива `water` — пустые строки-точки).
- `src/game/game.js`: `startBigWorldLevel` использует `getLevelData(levelId)` и кладёт `rows` и `water` в объект уровня; `startSingleLevel` кладёт `water: level.water` в `state.gameLevels[0]`; `startBuiltinGame`/`BUILTIN_LEVELS` работают без `water` (легаси-`~` не встречается, но сбор поддерживает).

- [ ] **Step 1: Тесты `tests/water.test.js`**

```js
import {
  buildWaterRects,
  buildWaterRectsFromLevel,
  ...
} from "../src/game/water.js";

describe("вода из слоя уровня", () => {
  it("объект в клетке со слоем воды не делает дыру", () => {
    const rows = [".C..", ".P..", "GGGG"];
    const water = ["~~..", "~~..", "...."];
    const rects = buildWaterRectsFromLevel(rows, water, 48);
    expect(rects).toEqual([
      { x: 0, y: 0, w: 96, h: 48 },
      { x: 0, y: 48, w: 96, h: 48 }
    ]);
  });

  it("земля G перекрывает воду слоя", () => {
    const rects = buildWaterRectsFromLevel(
      ["G...", "G..."],
      ["~~..", "~~.."],
      48
    );
    expect(rects).toEqual([{ x: 48, y: 0, w: 48, h: 48 }, { x: 48, y: 48, w: 48, h: 48 }]);
  });

  it("старая вода ~ в rows тоже собирается", () => {
    const rects = buildWaterRectsFromLevel(["..~~"], null, 48);
    expect(rects).toEqual([{ x: 96, y: 0, w: 96, h: 48 }]);
  });
});
```

- [ ] **Step 2: Тест падает**

Run: `npx vitest run tests/water.test.js`
Expected: FAIL — `buildWaterRectsFromLevel` не экспортирована.

- [ ] **Step 3: Реализовать**

- `water.js`: добавить `buildWaterRectsFromLevel` (собрать синтетические строки `~`/`.` из объединения источников с учётом `G`, отдать в `buildWaterRects`).
- `world.js`: импорт `buildWaterRectsFromLevel` вместо/в дополнение к `buildWaterRects`; в `loadLevel` использовать `level.water`.
- `world-rows.js`: новый формат пака `{ rows, water }` + старый массив; `getLevelData`.
- `game.js`: `startBigWorldLevel` (`getLevelData`), `startSingleLevel` (`water`), импорт `getLevelData` вместо неиспользуемого `getLevelRows`.

- [ ] **Step 4: Тесты и коммит**

Run: `npx vitest run tests/water.test.js && npm run lint`
Expected: PASS.

```bash
git add src/game/water.js src/game/world.js src/game/game.js src/data/world-rows.js tests/water.test.js
git commit -m "feat: сбор воды из слоя уровня и загрузка в игру"
```

---

### Task 3: Генератор пещер на слое воды, подводные монеты и реликвия

**Files:**
- Modify: `scripts/build-worlds.mjs`, `src/data/worlds-pack.json`
- Test: `tests/worlds-pack.test.js`

**Interfaces:**
- Каждый уровень пака: `pack.levels[id] = { rows: string[], water: string[] }` (для всех 10 уровней: лес + пещеры).
- Генератор:
  - `createWaterMap(width, height)` — сетка `"."`;
  - `caveWater(mapGrid, waterGrid, x0, x1, y0 = CAVE_GROUND, y1 = CAVE_HEIGHT - 2)` — очищает клетки карты в диапазоне до `"."` и ставит `"~"` в `waterGrid`;
  - `buildCaves*` возвращают `{ rows: toRows(g), water: toRows(w) }`; лесные билдеры остаются массивами `rows`, сборка добавляет пустой слой `water` из точек;
  - `validateLevel(levelMeta, rows, water)` проверяет `validateLevelRows(rows, water)`, размеры слоя, `countChar(rows, "~") === 0` (в `rows` нового формата воды нет), воду считает по `water`; контракты ярусов/V/решёток/босса — по `rows`; `validateLevelRows(...).warnings` пусты.
- Содержимое пещер (добавить подводные объекты):
  - `caves-1`: в неглубоких бассейнах лежат монеты (например, `caveCoins(g, 14, 16, 21, 1)`), вода — слоем.
  - `caves-2`: в затопленном ходе монеты под водой (например, `caveCoins(g, 36, 45, 21, 2)`), количество монет в пределах 42–65.
  - `caves-3`: островок-костыль убрать; реликвия `*` лежит на дне озера под водой (например, `(21, 22)`), в озере монеты под водой (например, `caveCoins(g, 10, 24, 21, 2)` и `caveCoins(g, 26, 42, 21, 3)`), общий счёт 42–65, вода ≥ 28.
  - `caves-4`: подводные монеты в затопленной галерее (например, `caveCoins(g, 22, 29, 21, 2)`).
  - `caves-secret`: подводные монеты в затопленном ходе (например, `caveCoins(g, 42, 57, 21, 2)`), монет ≥ 30.
  - Вода слоя должна быть под объектами; проверка «G перекрывает воду» остаётся на движке.

- [ ] **Step 1: Обновить `tests/worlds-pack.test.js` под новый формат**

- Хелперы:
```js
function levelRows(id) { return pack.levels[id].rows; }
function levelWater(id) { return pack.levels[id].water; }
```
- Тест «в паке десять уровней» проверяет, что у каждого `pack.levels[id]` есть массивы `rows` и `water`, `water.length === rows.length`, все строки воды одной длины и состоят из `.`/`~`, в `rows` нет `~`.
- Все существующие проверки (размеры, валидность, достижимость, контракты, опоры, вертикаль, V, решётки, босс) переводятся на `levelRows(id)`; `validateLevelRows(rows, water)` и `validateLevelRows(...).warnings` пусты.
- Проверки воды (`~`) — по `levelWater(id)`: `caves-1 ≥ 12`, `caves-2 ≥ 24`, `caves-3 ≥ 28`, `caves-4 ≥ 18`, `caves-secret ≥ 24`; лесные уровни — `0` воды.
- Заменить тест «в воде нет монет…» на:
  - «под водой есть монеты и реликвия»:
    - в `caves-3` клетка `*` стоит на клетке, где `water[y][x] === "~"`, и `rows` в той же клетке `*`;
    - есть хотя бы один уровень пещер, где клетка `C` совпадает с `water[y][x] === "~"` (проверить все пещеры, суммарно > 0);
    - клетки `~` в `rows` нет.
- `getLevelRows("caves-1")` по-прежнему массив 24 строки; добавить `getLevelData("caves-1")` возвращает `{ rows, water }` и `getLevelData("nope") === null`.
- `tests/level-storage`/другие тесты, если сломаются из-за нового поля `water` у `parseLevel`, поправить ожидания по факту (не удаляя проверки).

- [ ] **Step 2: Тесты падают**

Run: `npx vitest run tests/worlds-pack.test.js`
Expected: FAIL — пак ещё в старом формате `levels[id] = rows`.

- [ ] **Step 3: Переписать генератор на два слоя**

- Добавить `createWaterMap`, новый `caveWater(map, water, ...)`; обновить все вызовы в пяти `buildCaves*`; заменить `const g = caveMap()` на `const g = caveMap(); const w = createWaterMap();`.
- Добавить подводные монеты/реликвию, убрать островок caves-3; проверить `node scripts/build-worlds.mjs` — скрипт должен пройти без ошибок и выдать 10 уровней; при превышении лимита монет подрезать надводные линии.
- Сборка: для каждого билдера нормализовать результат в `{ rows, water }`; `levels[id] = { rows, water }`.
- Валидатор: `validateLevel(levelMeta, rows, water)` по `Interfaces`.

- [ ] **Step 4: Собрать пак, прогнать тесты и коммит**

Run: `npm run build:worlds && npx vitest run tests/worlds-pack.test.js && npm test && npm run lint`
Expected: PASS, пак из 10 уровней в формате `{ rows, water }`.

```bash
git add scripts/build-worlds.mjs src/data/worlds-pack.json tests/worlds-pack.test.js
git commit -m "feat: пещеры на слое воды, подводные монеты и реликвия"
```

---

### Task 4: Порядок отрисовки воды — под тайлами и объектами

**Files:**
- Modify: `src/game/render.js`

**Interfaces:**
- В `drawWorld` вызов `drawWater(ctx, state.waters, biomeKit, timeMs, reducedMotion)` переносится **до** цикла отрисовки твёрдых клеток (`state.solids`), сразу после `ctx.save()/translate` и подготовки `paintedBiomes`/`solidCells` (или до цикла solids). Вода рисуется фоном, затем земля/платформы/лестницы/решётки/объекты/игрок рисуются поверх — монеты, ключи и враги под водой видны, земля перекрывает воду на клетках `G`.
- `drawWater`/`mergeWaterRects` не меняются; `state.waters` уже учитывает `G`.

- [ ] **Step 1: Проверить текущий порядок и перенести вызов**

Найти в `render.js` вызов `drawWater(...)` после цикла `state.solids` (около строки 1650) и перенести его до начала цикла `for (const solid of state.solids)` (после расчёта `paintedBiomes/solidCells`, `ctx.translate`). Убедиться, что `drawWater` не затирает фон и не рисуется поверх HUD/эффектов (он остаётся в мировых координатах внутри translate).

- [ ] **Step 2: Проверить сборку и тесты**

Run: `npm run lint && npm test`
Expected: PASS (визуальная проверка — в задаче 8).

- [ ] **Step 3: Коммит**

```bash
git add src/game/render.js
git commit -m "feat: вода рисуется под тайлами и объектами"
```

---

### Task 5: Хранилище, черновики и паки уровней с водой

**Files:**
- Modify: `src/core/storage.js`, `src/core/level-pack.js`
- Test: `tests/level-storage.test.js`, `tests/level-pack.test.js`, `tests/pack-levels.test.js` (при необходимости)

**Interfaces:**
- `storage.sanitizeLevel(level)` возвращает поле `water: clean.water` (после `parseLevel`).
- `saveCustomLevel`: при изменении `rows` **или** `water` (сравнение `join("\n")`) удаляет старый результат прохождения.
- `saveEditorDraft(draft)` / `getEditorDraft()`: сохраняют/читают и `water`; используют `normalizeLevelData(draft.rows, draft.water)` — старый черновик с `~` в `rows` мигрирует; при отсутствии `water` слой пустой.
- `saveTestLevel`/`getTestLevel` автоматически хранят `water` через `sanitizeLevel`.
- `level-pack.buildPack(levels, name, author)`: если у уровня есть массив `water`, включает `water` в элемент пака (как есть, либо нормализованный); уровни без `water` (старые паки/`build-challenge-pack`) дают прежний JSON без поля.
- `level-pack.parsePack`: `parseLevel` возвращает `water`; `validateLevelRows(level.rows, level.water)`; в `levels.push({...level, ...})` поле `water` сохраняется.
- Старые паки без `water` читаются с пустым водным слоем (точки), вода из легаси `~` в `rows` мигрирует в `water`.

- [ ] **Step 1: Тесты**

`tests/level-storage.test.js`:
- `sanitizeLevel({ rows: GOOD_ROWS, water: ["~...", "....", "....", "...."] }).water[0] === "~..."`;
- старый уровень с `~` в `rows`: `sanitizeLevel({ rows: ["....", ".P~.", "GGGG", "...."] })` → в `rows` нет `~` (`rows[1] === ".P.."`), `water[1] === "..~."`;
- сохранение и чтение своего уровня с водой (`saveCustomLevel({..., water})` → `getCustomLevel(id).water`), и изменение только воды сбрасывает результат (`saveCustomResult` → `saveCustomLevel` с другой водой → `getCustomResult` пуст/сброшен; проверить существующие функции результата по аналогии);
- черновик: `saveEditorDraft({ rows, water, ... })` → `getEditorDraft().water`; старый черновик без `water` читается с пустым слоем.

`tests/level-pack.test.js`:
- `buildPack([level({ water: [...] })], "Пак")` содержит `pack.levels[0].water`;
- `parsePack(raw)` возвращает `pack.levels[0].water`; пак без `water` парсится, `water` — пустые строки;
- пак со старым `~` в `rows` мигрирует в `water` (в `rows` нет `~`).

- [ ] **Step 2: Тесты падают**

Run: `npx vitest run tests/level-storage.test.js tests/level-pack.test.js`
Expected: FAIL — поля `water` теряются.

- [ ] **Step 3: Реализовать**

- `storage.js`: импорт `normalizeLevelData` (если нужно для драфтов); правки `sanitizeLevel`, `saveCustomLevel`, `saveEditorDraft`, `getEditorDraft`.
- `level-pack.js`: правки `buildPack`, `parsePack` (валидация с `level.water`).

- [ ] **Step 4: Тесты и коммит**

Run: `npx vitest run tests/level-storage.test.js tests/level-pack.test.js tests/pack-levels.test.js tests/challenge-pack.test.js tests/serious-pack.test.js && npm test`
Expected: PASS.

```bash
git add src/core/storage.js src/core/level-pack.js tests/level-storage.test.js tests/level-pack.test.js
git commit -m "feat: слой воды в своих уровнях, черновиках и паках"
```

---

### Task 6: Редактор — водный слой: рисование, ластик, прямоугольник, undo/redo, размер, сохранение, загрузка, тест, черновик

**Files:**
- Modify: `src/editor/editor.js` (при необходимости `editor.html` — подсказка про слои)
- Test: браузерная проверка в задаче 8; существующие тесты `level-format`/`level-storage` покрывают формат/хранение.

**Interfaces и поведение:**
- Состояние: `let waterGrid = [];` (массив строк символов `"."`/`"~"`), функции `createWaterGrid(width, height)`.
- `snapshotGrid()` возвращает `{ rows: rowsToStrings(grid), water: rowsToStrings(waterGrid) }`; сравнение в `endStroke` — по обоим слоям (`strokeStart.rows/water` vs текущим); `undoStack`/`redoStack` хранят эти объекты; `undo()/redo()` передают `previous.rows` и `previous.water` в `applyGrid`.
- `applyGrid(rows, name, id, markDirty, biome, author, note, pack, water = null)`:
  - использует `normalizeLevelData(rows, water)`; при ошибке карты — прежний тост;
  - `grid` строится из мигрированных `rows` (без легаси `~`), `waterGrid` — из `water`;
  - сбрасывает/сохраняет слои в undo/draft/вызовы.
  - Все вызовы `applyGrid` обновить: новые/готовые уровни/шаблоны — без `water` (пустой слой); свои уровни/импорт/черновик/undo/redo — с `level.water`/`saved.water`/`previous.water`/`restoredDraft.water`.
- `createTemplateGrid` — как раньше (без воды); `resetToNewLevel` передаёт пустой слой.
- `applyResize`: рядом с `grid` ресайзит `waterGrid` (старые клетки сохраняются, новые `"."`; лишние обрезаются), `before = snapshotGrid()` → в undo кладётся `before` (объект), undo/redo применяют оба слоя.
- Рисование на `drawMap`:
  - после отрисовки клеток `grid` для каждой клетки с `waterGrid[y][x] === "~"` и `grid[y][x] !== "G"` нарисовать полупрозрачный синий слой (например, `ctx.fillStyle = "rgba(47, 183, 217, 0.45)"`, `fillRect`) и тонкую волну/знак `~` в пустой клетке; поверх — буквы объектов, чтобы монета/ключ были видны под водой; если клетка `G` — воду не показывать (земля перекрывает).
  - Превью вставки/выделения учитывает оба слоя (Task 7).
- Инструмент `~`:
  - `selectedTile === "~"` — активный слой вода: в `pointerdown`/`pointermove` при инструментах paint/erase (и прямоугольник) клик левой кнопкой ставит `~` в `waterGrid` (не меняя `grid`), правый клик/ластик убирает `~` (ставит `"."`) в `waterGrid`. Для остальных выбранных клеток поведение прежнее (правит `grid`).
  - Реализовать через `paintCell(x, y, char, layer = "map")` (или `paintMapCell`/`paintWaterCell`): для слоя воды `paintCell` меняет `waterGrid[y][x] = char === "~" ? "~" : "."`, возвращает `changed`; для карты — прежняя логика (`P`/`X` уникальность). В `paintAt`/`applyRectFill`/`pointerdown`/`pointermove` вычислять `layer` и `char`: если выбранный `selectedTile === "~"` → layer `"water"`, иначе `"map"`; при стирании в выбранном слое.
  - `updatePosition` показывает обе клетки: например `Клетка: x, y — Вода` или `— Монета (под водой)` если выбран water/под клеткой; минимум — не ломать вывод; подсказка `TILES["~"].hint` обновить: «Слой воды: клик — налить под клетки и объекты, правый клик или ластик — убрать; земля перекрывает воду.»
  - `updateStats` / `countLevelTiles`: считать клетки по `grid` (монеты/враги), можно добавить `· воды: N` при наличии воды (необязательно, аккуратно).
- Сохранение/загрузка:
  - `saveCurrentLevel`: передавать `water: rowsToStrings(waterGrid)` в `saveCustomLevel`.
  - `loadSelectedLevel`: для custom передавать `level.water` в `applyGrid`; для builtin — пустой слой.
  - `testCurrentLevel`: `saveTestLevel({ ..., water: rowsToStrings(waterGrid) })`.
  - `scheduleDraftSave`/`saveEditorDraft` вызов: передавать `water: rowsToStrings(waterGrid)`.
  - `restore draft`: `applyGrid(restoredDraft.rows, ..., restoredDraft.pack, restoredDraft.water)`.
- `validateLevel()`: `validateLevelRows(gridRows(), rowsToStrings(waterGrid))`.

- [ ] **Step 1: Реализовать состояние и отрисовку/рисование**

Пройти по `src/editor/editor.js` и внести изменения из `Interfaces`: `waterGrid`, `createWaterGrid`, `normalizeLevelData`, `snapshotGrid` (объект), `endStroke`, `undo/redo`, `applyGrid` (новый последний аргумент `water`), `applyResize`, `drawMap` (слой воды), `paintCell` (слой), обработчики `pointerdown`/`pointermove`/`applyRectFill`, `updatePosition`, `TILES["~"].hint`.

- [ ] **Step 2: Обновить сохранение/загрузку/черновик/тест/валидацию**

Передать `water` в `saveCurrentLevel`, `loadSelectedLevel` (custom), `testCurrentLevel`, `scheduleDraftSave`, восстановление черновика, `validateLevel`; обновить сигнатуры всех вызовов `applyGrid` (builtin/import/undo/redo/resize/restore) — без `water` туда передавать `null`/пустой слой.

- [ ] **Step 3: Проверить lint и тесты**

Run: `npm run lint && npm test`
Expected: PASS (редактор не импортируется в node-тестах; поведение проверим в браузере в задаче 8).

- [ ] **Step 4: Коммит**

```bash
git add src/editor/editor.js editor.html
git commit -m "feat: слой воды в редакторе — рисование, undo и сохранение"
```

---

### Task 7: Редактор — выделение, копирование/вставка и импорт/экспорт JSON/паков с водой

**Files:**
- Modify: `src/editor/editor.js`

**Interfaces и поведение:**
- `copySelection`: `clipboard = { w, h, rows: [...], water: [...] }` — копирует `grid` и `waterGrid` в выделении.
- `deleteSelection`: очищает и клетки, и воду в выделении (через `paintCell` для `"map"` и `"water"`), сохраняет undo.
- `pasteClipboard(anchor)`: переносит и `rows`, и `water` вставленного фрагмента; пустая вода в клипборде стирает воду в целевом прямоугольнике (полная замена выделения); не трогает клетки вне области; `painted`/`changed` учитывает оба слоя.
- `drawMap` превью вставки (`currentTool === "paste"`): рисовать и клетки, и воду из `clipboard`.
- `enterPasteMode`/подсказки — без изменений по смыслу.
- `importFromFile`:
  - одиночный уровень: `sanitizeLevel(data)` уже возвращает `water` — передать `clean.water` в `applyGrid` (при наличии легаси `~` вода уже мигрирована);
  - пак: `parsePack(data)` возвращает уровни с `water` — при сохранении своих уровней передавать `water: item.water` в `saveCustomLevel`; дубликаты сравнивать по `rows` и `water`; после импорта `applyGrid(saved[0].rows, ..., saved[0].pack, saved[0].water)`.
- `exportCurrentLevel`: включить в JSON `water: rowsToStrings(waterGrid)` (если слой не пустой — или всегда; выбрать: включать, если `hasWaterRows(rowsToStrings(waterGrid))`, чтобы старые файлы без воды оставались компактными; импорт читает `water` при наличии; тест в задаче 8 проверит и пустой, и с водой).
- `exportPack`: `customLevels` из `getCustomLevels()` уже содержат `water`; `buildPack` (Task 5) перенесёт его в файл. Убедиться, что `saveCustomLevel` в импорте и `buildPack` не теряют воду.
- `cutSelection` работает через `copySelection`/`deleteSelection` — вода тоже вырезается.

- [ ] **Step 1: Реализовать копирование/вставку/удаление с водой**

Правки `copySelection`, `deleteSelection`, `pasteClipboard`, `drawMap` (превью).

- [ ] **Step 2: Реализовать импорт/экспорт с водой**

Правки `exportCurrentLevel` (поле `water` при наличии воды; импорт `sanitizeLevel` уже вернёт `water`), `importFromFile` (пак и одиночный уровень: передача `item.water`/`clean.water` в `saveCustomLevel`/`applyGrid`, сравнение дубликатов по обоим слоям), `exportPack` (проверить, что `water` попадает в JSON).

- [ ] **Step 3: Проверить lint и тесты**

Run: `npm run lint && npm test`
Expected: PASS.

- [ ] **Step 4: Коммит**

```bash
git add src/editor/editor.js
git commit -m "feat: редактор — выделение, импорт и экспорт уровня с водой"
```

---

### Task 8: Документация и финальная проверка

**Files:**
- Modify: `README.md`, `AGENTS.md`

**Work:**
- `README.md`: в «Как устроена карта уровня» добавить раздел про слой воды: JSON `{ rows, water }`, `water` — только `.`/`~`, клетка `G` перекрывает воду, объекты в `rows` под водой (монеты, ключи, реликвии, враги) плавают/видны; старые JSON с `~` в `rows` поддерживаются и мигрируют; редактор: инструмент `~` мажет водный слой, правый клик/ластик убирает воду, вода рисуется полупрозрачно под объектами; пример JSON с монетой и ключом под водой. В механиках: вода — слой, а не клетка; в «Файлах» — без новых файлов, отметить `water` в формате. В «Что умеет»/«Большой мир» — подводные монеты и реликвия в пещерах.
- `AGENTS.md`: строка про формат — `rows` и необязательный слой `water` (`~`/`.`), `~` в `rows` только легаси и мигрирует; вода на `G` игнорируется; редактор хранит два слоя; пещеры используют слой `water` (подводные объекты), `worlds-pack.json` — `{ rows, water }`.

- [ ] **Step 1: Финальные проверки**

Run: `npm run lint && npm test && npm run build && npm run build:offline`
Expected: всё зелёное, офлайн-комплект собран.

- [ ] **Step 2: Ручная проверка в браузере (`http://localhost:5182`)**

Проверить и записать результат:
- редактор: выбрать `~`, налить воду в пустые клетки; поверх воды поставить `C` (монету), `K` (ключ), `*` (реликвию), `G` (земля — вода под ней скрыта); убедиться, что объекты не стёрли воду и видны под полупрозрачной водой; прямоугольником налить/стереть воду; отменить/вернуть (Ctrl+Z/Ctrl+Y) — восстанавливаются оба слоя; изменить размер — вода обрезается/дополняется; правый клик и ластик с выбранной водой стирают только воду; сохранить свой уровень, перезагрузить страницу, открыть его из списка — вода и объекты на месте; тест уровня (`Проверить`) — вода опасна без плавания / плавание с кристаллом `2` в своих уровнях; скопировать выделение с водой и вставить в другое место; экспортировать JSON и импортировать обратно — вода и объекты сохранились; старый JSON с `~` в `rows` (можно собрать вручную или из git-истории) открывается с водой и без `~` в клетках.
- игра: пещеры — подводные монеты собираются при плавании (caves-1/2/3/4/secret), реликвия caves-3 лежит под водой и подбирается; лес/классика/паки без регрессий; вода рисуется под тайлами (земля перекрывает), объекты под водой видны; подсказка плавания и опасность без `swim` работают; редактор: биом `caves`, старые уровни открываются.
- сделать скриншоты: редактор с водой и монетой/ключом под ней, тест-уровень с плаванием под водой, пещеры с подводными монетами/реликвией, офлайн-сборка.
- закрыть/очистить тестовые localStorage-записи (`platformer.profile.v1`, `platformer.testLevel.v1`, новые тестовые свои уровни/черновик, если создавались).

- [ ] **Step 3: Коммит документации и пуш**

```bash
git add README.md AGENTS.md
git commit -m "docs: слой воды в уровнях и подводные объекты"
git push origin main
```
