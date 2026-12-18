# Live-test fixes — Implementation Plan

**Goal:** выполнить пять правок после живых тестов с детьми, не добавляя новых механик.

**Architecture:** Флаги способностей уровня живут в `abilities` JSON уровня и проходят через
`level-format.js` → `storage.js` → редактор/игра. Скрытие пака «Испытания» — фильтр
`getVisibleCustomLevels()` в `storage.js`. Празднование — чистый таймер в
`src/game/celebration.js` + эффекты в `effects.js` + отрисовка в `render.js`.
Шрифты — правка CSS канваса и `canvas.js`.

**Tech Stack:** Vite, ES-модули, Vitest, Canvas 2D, localStorage.

**Spec:** `docs/superpowers/specs/2026-12-18-live-test-fixes-design.md`

## Global Constraints
- Комментарии и UI по-русски, имена в коде по-английски.
- Не удалять уровни/настройки/прогресс из localStorage.
- Не трогать `package-lock.json` и `.opencode/`.
- Перед коммитом: lint, все тесты, build.

## Review Focus
- Старый уровень без поля `abilities` должен получать все четыре способности включёнными.
- Скрытые уровни «Испытаний» не должны удаляться при сохранении другого уровня.
- Празднование не должно проглатывать урон/игровой оверлей и должно сбрасываться на респауне.
- `prefers-reduced-motion` уменьшает фейерверк, но плашка остаётся читаемой.
- Офлайн-сборка не должна содержать `Испытания.json`.

## Task 1: Флаги способностей в модели уровня и хранилище
**Files:** `src/data/abilities.js`, `src/core/level-format.js`, `src/core/level-pack.js`,
`src/core/storage.js`, тесты `level-format.test.js`, `level-pack.test.js`,
`level-storage.test.js`, `draft-water.test.js`.
- [x] RED: тесты `normalizeAbilityFlags`, `parseLevel`/`sanitizeLevel` сохраняют `abilities`,
  старый уровень получает все `true`; `buildPack`/`parsePack` и черновик редактора
  сохраняют флаги.
- [x] GREEN: `normalizeAbilityFlags(value, fallback = true)`; поле `abilities` в
  `parseLevel`, `sanitizeLevel`, `buildPack`, `saveEditorDraft`/`getEditorDraft`.
- [x] Прогнать тесты.

## Task 2: Редактор и запуск своих уровней с флагами
**Files:** `editor.html`, `src/styles/editor.css`, `src/editor/editor.js`,
`src/game/game.js`, тесты.
- [x] RED: тест исходников/редактора? Достаточно покрыть модель и `game.js` через
  `normalizeAbilityFlags`; UI проверить в браузере.
- [x] GREEN: в редакторе блок «Способности игрока» (4 чекбокса, по умолчанию все включены),
  состояние `levelAbilities`, сохранение/экспорт/импорт/шаблон/черновик/«Проверить»;
  в `startSingleLevel` — `normalizeAbilityFlags(level.abilities, true)`.

## Task 3: Убрать пак «Испытания»
**Files:** `src/core/storage.js`, `src/game/game.js`, `src/editor/editor.js`,
`src/settings-page/settings-page.js`, `scripts/build-offline.mjs`,
`tests/level-storage.test.js`, документация.
- [x] RED: тест `getVisibleCustomLevels()` скрывает уровни пака «Испытания», но
  `getCustomLevels()` их по-прежнему возвращает.
- [x] GREEN: убрать импорт/вызов `installChallengePack` из игры и редактора; фильтр
  `getVisibleCustomLevels()` в списках; убрать `Испытания.json` из офлайн-сборки и README.

## Task 4: Кислород 5 секунд
**Files:** `src/core/settings.js`, `tests/oxygen.test.js`.
- [x] RED: тест ждёт `SETTINGS.oxygenMax === 300`.
- [x] GREEN: `oxygenMax: 300`.

## Task 5: Праздник при получении способности
**Files:** `src/core/state.js`, `src/game/celebration.js` (новый), `src/game/mechanics.js`,
`src/game/world.js`, `src/game/game.js`, `src/core/effects.js`, `src/game/render.js`,
`tests/celebration.test.js`, `tests/effects.test.js`.
- [x] RED: тесты таймера (80 кадров, сброс), эффектов (`spawnAbilityCelebration`),
  события подбора с координатами и названием.
- [x] GREEN: `state.abilityCelebration`, `startAbilityCelebration`/`stepAbilityCelebration`,
  подбор кристалла запускает праздник и эффекты; в игре ветка заморозки вызывает
  `updateEffects` и `stepAbilityCelebration`; в `render.js` — плашка с названием,
  значком и описанием; сброс в `loadLevel` и `resetBigWorldState`.

## Task 6: Плавные шрифты канваса
**Files:** `index.html`, `src/core/canvas.js`, `tests/fonts.test.js`.
- [x] RED: тест исходников: в `index.html` нет `image-rendering: pixelated`, есть `auto`;
  в `canvas.js` `imageSmoothingEnabled = true`.
- [x] GREEN: правка CSS и canvas.js.

## Task 7: Проверка и коммиты
- [x] `npm run lint`, `npm test`, `npm run build`, `npm run build:offline`.
- [x] Проверка в браузере: меню/шрифты, редактор (галочки + «Проверить»), «Мои уровни»
  без «Испытаний», получение кристалла, кислород.
- [x] Осмысленные коммиты и push.
