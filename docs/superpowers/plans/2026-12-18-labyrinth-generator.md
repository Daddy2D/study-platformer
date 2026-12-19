# Генератор лабиринтов — план

- [x] RED→GREEN: `tests/labyrinth-generator.test.js` — сид, 64×40, метрики,
  проходимость без способностей, разные стороны старта/финиша.
- [x] `src/core/labyrinth-generator.js` — граф комнат 6×5, петли, полы/стены/двери/лестницы,
  дальние старт и финиш, отражение, чекпоинты/монеты/враги, метрики, проверка формата/достижимости.
- [x] Редактор: шаблон «Демо-лабиринт 64×40», карточка «Генератор лабиринта» с сидом,
  метрики после генерации, сохранение и запуск.
- [x] README/AGENTS, lint, тесты, build, build:offline, браузерная проверка редактора и игры,
  коммит/push, обновление `plat_reliz.zip`.

## Итерация 2 — выполнено

- [x] RED→GREEN тесты: шаблоны/стили/биомы, лёд и факелы, сложность, размеры 48×32 и 80×40,
      замок с ключом (дверь действительно запирает финиш), все стили без предупреждений.
- [x] `src/core/labyrinth-generator.js`: комнатные шаблоны, стили, сложность, размеры,
      факелы/лёд, замок с ключом, метрики `features`/`lock`.
- [x] `editor.html` + `src/editor/editor.js`: размер, сложность, стиль, кнопка «Другой сид»;
      исправлен выбор биома (`LEVEL_BIOMES` из `level-format.js`).
- [x] Браузер: генерация 80×40 (лес, пещеры, сложный), проверка «всё хорошо», сохранение,
      «Другой сид», запуск в игре; lint/тесты (481) / build / build:offline.

## Итерация 3 — выполнено

- [x] RED→GREEN: `level-reach` — `options.abilities`/`options.water` (Y, вода, якорь);
  `labyrinth-generator` — замки способностей с кристаллами и прогрессией.
- [x] `src/core/labyrinth-generator.js`: `abilities` в результате, слой воды, замки
  `key`/`push`/`swim` на критических горизонтальных рёбрах, `metrics.abilityGates`.
- [x] `src/editor/editor.js`: передача `water`/`abilities` в `applyGrid` и шаблон
  «Демо-лабиринт 64×40»; строка метрик показывает замки способностей.
- [x] Браузер: реальное прохождение замков «Толчок» (seed 35) и «Плавание» (seed 22),
  снятие галочек способностей и сохранение в уровне.
- [x] lint, тесты (485), build, build:offline, коммит/push, `plat_reliz.zip`.

## Итерация 4 — выполнено

- [x] RED→GREEN: `hazards` в `level-reach`; тесты на Крюк и Планер в генераторе.
- [x] `src/core/labyrinth-generator.js`: замки `hook` (шипы в проёме + якорь) и `glide`
  (5 шипов в комнате финиша + X в дальнем кармане), раннее планирование замков,
  `metrics.abilityGates` с `anchor`/`exit`.
- [x] `src/core/level-reach.js`: `options.hazards`, `lineBlocks` для крюка.
- [x] `src/game/game.js`: крюк проносит над шипами/пилами во время подтягивания.
- [x] `src/editor/editor.js`: подписи замков Толчок/Плавание/Крюк/Планер.
- [x] Браузер: реальные прохождения замков «Крюк» (seed 5) и «Планер» (seed 12).
- [x] lint, тесты (486), build, build:offline, коммит/push, `plat_reliz.zip`.

## Итерация 5 — выполнено

- [x] RED→GREEN: `tests/light-preview.test.js` — чистый расчёт света героя и факелов.
- [x] `src/core/light-preview.js`; `lighting.js` использует общий радиус героя 220.
- [x] `editor.html` / `editor.css` / `src/editor/editor.js`: кнопка «Свет», оверлей
  теней/пятен/радиусов, `#lightInfo`, кэш; «Достижимость» — плюс `F`/`t`.
- [x] Браузер: скриншот тёмного демо-лабиринта с оверлеем, проверка футера и переключений.
- [x] lint, тесты (491), build, build:offline, коммит/push, `plat_reliz.zip`.

## Итерация 6 — выполнено

- [x] RED→GREEN: тесты `big-world.test.js` и `hub-data.test.js` на `requires` и ветвление.
- [x] `src/data/worlds.js`: `requires` вместо `unlockBeams`; `src/game/big-world.js`:
  проверка по конкретным лучам и текст требований.
- [x] `src/game/hub-data.js`: подсказки/реплики с названиями миров, `getHubWorldRoutes()`.
- [x] `src/game/render/hub.js`: дуги-маршруты ветвления над порталами.
- [x] Браузер: хаб с 5 дугами и подсказкой у снежной арки; скриншот проверен.
- [x] lint, тесты (492), build, build:offline, коммит/push, `plat_reliz.zip`.

## Итерация 7 — выполнено

- [x] RED→GREEN: `tests/random-labyrinth.test.js`.
- [x] `src/game/random-labyrinth.js`; `game.js` — кнопка меню, запуск, финишные кнопки,
  компактная сетка меню; `render.js` — подпись HUD.
- [x] Браузер: меню, случайный лабиринт с замком способности, экран «ЛАБИРИНТ ПРОЙДЕН!».
- [x] lint, тесты (487), build, build:offline, коммит/push, `plat_reliz.zip`.
