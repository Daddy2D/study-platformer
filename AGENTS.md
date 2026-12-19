# «Мини-платформер» — инструкции для агента

Учебный HTML5-платформер с редактором уровней для кружка (дети 4–6 класса).
Vite, ES-модули, общее состояние игры — в `src/core/state.js`.

## Файлы

```
index.html            игра
editor.html           редактор уровней
settings.html         настройки уровней
skin.html             скины героя (пиксельная сетка 16×16 и вкладка кода)
accounts.html         выбор игрока, вход по PIN, создание/изменение/удаление профилей
src/core/             settings (физика, жизни, скорость, размеры, задержки — источник
                      правды), storage, sound, input, canvas, sprites, sprite-list,
                      effects, state, profile
src/game/             world, collision, player, enemies, boss, render, game, progress,
                      big-world, hub, hub-data, mechanics, hook, glide, boss-phase, water, dialogue,
                      skin-render
src/game/render/      biomes, background, tiles, water, lighting, hub, dialogue, shop
src/editor/           логика редактора
src/skins/            логика редактора скинов
src/settings-page/    логика страницы настроек
src/data/levels/      level1..8.js (генерируются scripts/build-classic.mjs, 120×24 лабиринты), index.js — реестр уровней,
                      авторы и строки «чем интересен»
src/data/abilities.js, shop.js, worlds.js — способности, магазин, миры и их уровни
src/data/worlds-pack.json — карты уровней Большого мира (лес, пещеры, снега, небеса, замок, гроза), собирается генератором
src/data/serious-pack.json — пак «Серьёзные» (пилот длинного уровня), встроен
src/game/serious-pack.js — установка пака «Серьёзные» в «Мои уровни»
src/data/trails-pack.json — пак «Затерянные тропы» (5 лабиринтов 64×40 из генератора)
src/game/trails-pack.js — установка пака «Затерянные тропы» в «Мои уровни»
src/game/random-labyrinth.js — случайный лабиринт по сиду: размер/сложность/биом
src/core/design-assistant.js — помощник проектировщика и план расстановки объектов
src/ui/random-panel.js — HTML-окно настройки случайного лабиринта
scripts/              сборка комплекта, пака «Серьёзные», классики (build-classic) и миров (build-worlds)
src/core/labyrinth-generator.js — генератор лабиринтов (48×32 / 64×40 / 80×40, до 120×40):
                      сид, граф комнат, петли, комнатные шаблоны по стилю, лёд/факелы,
                      замки (ключ/дверь, Толчок, Плавание, Крюк, Планер) с кристаллами,
                      метрики, проверка достижимости; карточка в редакторе
src/core/light-preview.js — расчёт освещённости карты для редактора: герой P (220 px)
                      и факелы t (SETTINGS.torchLightRadius), кривая как в drawLighting
src/core/skins.js     палитра 12 цветов, шаблоны 16×16, localStorage скинов
src/core/skin-code.js команды рисования, примеры и Worker-исходник кода скинов
src/core/accounts.js  профили, PIN (4 цифры), миграция старых сохранений, префикс ключей platformer.u.<id>.*
src/core/account-session.js — сессия на вкладки (heartbeat), guard страниц, смена игрока
src/accounts/         экран выбора игрока и аватары из скинов
src/styles/           стили редактора, настроек и скинов
public/sprites/       50 изображений
Пак_уровней(20.11.26)/ 10 JSON из редактора — работы детей, источник для переноса
_backup_original/     исходная версия проекта, не трогать
_backup_levels_p1/    старые карты пяти уровней, не трогать
tests/                тесты Vitest
docs/AUDIT.md         аудит проекта, план этапов
README.md             механики, формат уровней, идеи для уроков
START_PROMPT.md       стартовое задание: цель, этапы, правила
```

## Команды

`npm install` — один раз; `npm run dev` — сервер разработки;
`npm run build` — сборка в `dist/`; `npm run build:offline` — комплект
для раздачи детям (открывается двойным щелчком); `npm run preview` — проверка сборки;
`npm test` — тесты; `npm run lint` — ESLint;
`npm run build:serious` — пересобрать встроенный пак «Серьёзные»;
`npm run build:trails` — пересобрать встроенный пак «Затерянные тропы»;
`npm run build:worlds` — пересобрать уровни Большого мира (лес, пещеры, снега, небеса, замок) и прогнать их проверки;
`npm run build:classic` — пересобрать классические уровни 1–8 (120×24 лабиринты).

Перед коммитом: lint, тесты и сборка проходят, игра и редактор проверены руками.

Профили игроков (локальные учётки):
- реестр `platformer.accounts.v1` — массив `{ id, name, pin, createdAt }`; PIN ровно 4 цифры, ник до 20 символов, уникальный без учёта регистра.
- Личные данные профиля лежат в `localStorage` с префиксом `platformer.u.<id>.` (прогресс, Большой мир, свои уровни/результаты, скины, настройки уровней/боссов, черновик). Звук/музыка/громкость (`platformer.sound.v1`, `audio`, `music`) — общие и не префиксуются.
- `readStorage`/`writeStorage`/`removeStorage` сами подставляют префикс активного профиля из `sessionStorage`; без активного профиля (unit-тесты) работают со старыми ключами. `profile.js` тоже читает/пишет через storage.js.
- Сессия: вход при новом запуске браузера; в одной сессии вход общий для всех вкладок (heartbeat-ключи `platformer.session.tab.<id>` + `platformer.session.account.v1`); полное закрытие браузера сбрасывает сессию. «Сменить игрока» в меню и любые изменения сессии из другой вкладки уводят вкладки на `accounts.html`.
- Все игровые страницы (`index`, `editor`, `settings`, `skin`) на старте вызывают `ensureAccountSession()`; он либо пускает, либо уводит на `accounts.html?next=…` (сохраняя query/hash). Новая страница без сессии при живых вкладках наследует игрока.
- `accounts.html`: карточки с аватаром-героем (`src/accounts/avatar.js`: активный скин профиля или `sprites/player.svg`), вход по PIN с экранной клавиатуры, создание/изменение (имя и PIN)/удаление с подтверждением PIN. Удаление стирает только ключи этого профиля и его сессию; старые общие ключи при создании первого профиля переносятся в него.
- PIN — простой локальный замок, не криптозащита; не использовать фамилии/персональные данные. Тесты: `tests/accounts.test.js`; офлайн-сборка включает `accounts.html`.

## Формат уровня

Массив строк, клетка 48×48. Полный набор символов — множество `TILE_CHARS` в `src/core/level-format.js`:

`G` земля · `t` факел (зажигается/гасится по E) · `P` старт · `X` финиш · `C` монета · `E` враг · `T` стреляющий враг · `S` шипы · `F` чекпоинт · `M` платформа по горизонтали · `V` по вертикали · `K` ключ · `D` дверь · `B` батут · `L` падающая платформа · `O` платформа в одну сторону · `R` разрушаемый блок · `H` лестница · `W` пила · `N` пушка · `Z` босс · `U`/`J` золотые кнопка/решётка · `Q`/`I` синие кнопка/решётка · `Y` толкаемый блок · `^` летун · `%` прыгун · `~` вода (слой `water`; в `rows` — легаси) · `A` якорь крюка · `*` реликвия · `1` кристалл «Толчок» · `2` кристалл «Плавание» · `3` кристалл «Крюк» · `4` кристалл «Планер» · `&` ветер · `=` лёд · `+` хрупкий мост · `?`/`!` таймерная пара · `>` движущиеся шипы.

README описывает формат и механики; при расхождении прав код.

JSON уровня: `{ version, name, rows: string[], water?: string[], abilities?: { push, swim, hook, glide }, dark?: boolean, updatedAt }`, у части уровней есть биом и настройки. `abilities` — какие способности доступны с начала своего уровня; старые уровни без поля получают все `true`; в редакторе это галочки «Способности игрока», работают также в «Проверить», паках и черновике. Кислород `oxygenMax = 300` (~5 с). При подборе кристалла способности — пауза 80 кадров (`src/game/celebration.js`), фейерверк (`spawnAbilityCelebration`) и плашка в `render.js`. `dark` — непроглядная тьма уровня (галочка «Тёмный уровень» в редакторе; факелы `t`, галочка сохраняется в JSON, черновике и паках). `water` — необязательный слой воды той же высоты/ширины из `.` и `~`; объекты в `rows` могут стоять в тех же клетках, что и вода; `G` перекрывает воду; `~` в `rows` допустим только в старых файлах и мигрирует в `water` при разборе (`normalizeLevelData`). Вода в `worlds-pack.json` — `{ rows, water }` у каждого уровня. Свои уровни в браузере: `localStorage`, ключ `platformer.customLevels.v1`.

Пак уровней — один JSON: `{ version: 1, type: "pack", name, author, levels: [...] }`,
где в `levels` лежат обычные уровни с необязательными `settings`.
В «Моих уровнях» уровни пака стоят рядом и подписаны названием пака.

## Правила

- Детские уровни в ветке `children-levels` неприкосновенны: доработка — исправление ошибок и совместимость, не переделка замысла.
- Уровни 1–8 — большие лабиринты 120×24, генерируются `scripts/build-classic.mjs`; не редактировать вручную, не перенумеровывать. Это вся основная линия; после правки генератора — `npm run build:classic`.
- Игровой канвас растягивается плавно (`image-rendering: auto`, `imageSmoothingEnabled = true`) — не возвращать `pixelated`, иначе зубрятся шрифты.
- Уровни кампании открываются по порядку: следующий — после прохождения предыдущего.
- Настройки уровня складываются из `DEFAULT_SETTINGS`, `LEVEL_META[index].settings` и `platformer.levelSettings.v1`; не хардкодить прыжки и другие параметры в коде уровня.
- Тип и имя босса хранятся отдельно в `platformer.bossProfiles.v1`; числовые параметры босса — в настройках уровня.
- Работы детей из пака временно убраны из `main` в ветку `children-levels`;
  исходные JSON остаются в `Пак_уровней(20.11.26)/`. В `main` их не возвращать
  без решения владельца.
- У нового уровня обязательны имя, биом и строка «чем интересен»; автор
  указывается, если известен. Автор показывается в списке и на экране победы.
- Паки уровней — группа в существующем списке, отдельного экрана не делать.
- Пак «Серьёзные» собирается `scripts/build-serious-pack.mjs`; чекпоинт ставить на постамент (`F` над `G`), чтобы враги не били на респауне.
- Большой мир (M1): профиль `platformer.profile.v1` меняется только в хабе и его уровнях; классика, паки, свои уровни и тест редактора не начисляют банк и не выдают способности/реликвии.
- Способности: в Большом мире — из профиля, в классике выключены, в своих уровнях/паках/тесте — все доступны. Респаун возвращает блоки и решётки (`resetMechanicsOnRespawn`), подобранное в профиле остаётся.
- Уровни Большого мира собираются `scripts/build-worlds.mjs` (`npm run build:worlds`), все 30 карт 120×24 (шесть миров × 5), без поднятия лимита ширины 120. Лес и пещеры переработаны в лабиринты 120×24; снега (M3), небеса (M4) и замок (M5) — с верхними/нижними ярусами, лестницами/подъёмниками, водой/якорями/платформами; пещеры, снега и небеса не требуют «Толчка» (без `Y`), замок использует всё вместе (`Y`, `A`, воду, `V/H/M`).
- Крюк (M3): `A` — якорь (в `state.anchors`), `3` — кристалл «Крюк»; `SETTINGS.hookRange/hookPullSpeed/hookBoost`; `src/game/hook.js` (`findNearbyAnchor`, `stepHookPull`); `mechanics.handleInteract` по `E` при `state.abilities.hook` ставит `state.hookPull` к центру ближайшего якоря в 6 клетках, `player.updatePlayer` тянет игрока (~14 px/кадр, с проверкой `blockedAt`, при упоре сбрасывает), на прибытии даёт толчок вверх; якоря загружаются в `world.js`, сбрасываются в `loadHub`/`placePlayer`; `level-reach` считает `A` узлом крюка (до 6 клеток); в снегах `L` — основной мост через пропасти; снега открываются лучом леса (`requires: ["forest"]`, босс `snow-4` — тип `snow`, «Ледяной страж»). В `worlds-pack.json` 30 уровней (`{ rows, water }`, включая `storm-1..4` и `storm-secret`).
- Планер (M4): `4` — кристалл «Планер» (`glide`), `SETTINGS.glideMaxFall = 2.2`; `src/game/glide.js` (`shouldGlide`, `stepGlideVelocity`); в `player.updatePlayer` при `abilities.glide`, зажатом прыжке (`Space`/`ArrowUp`/`KeyW`), падении в воздухе не в воде и не на лестнице `vy` ограничивается `glideMaxFall`, `state.gliding` — для звука и позы, сбрасывается в `placePlayer`/`loadLevel`/`loadHub`; `level-reach` по умолчанию считает планер доступным (`options.glide !== false`), Big World передаёт контракт явно; небеса: 120×24, без `Y`/воды/`A`/`1–3`, 4–5 чекпоинтов, 8–14 врагов с `%`, `V` ≥3, `M` ≥1, `H` ≥1, `sky-1` без планера, `sky-2..secret` требуют планер, `sky-2` даёт `glide`, `sky-3` — реликвия, `sky-4` — босс `sky` «Небесный страж»; небеса открываются лучом пещер (`requires: ["caves"]`); биом-кит `sky` (рассвет, острова, арки, птицы, лепестки), музыка `sky` «Небо».
- Тьма, факелы и «Грозовой край»: символ `t` — факел (`state.torches`, `{ x, y, w, h, lit }`), не твёрдый; `E` рядом (`findNearbyTorch` в `mechanics.js`) переключает `lit`, звук `torch`, на респауне факелы гаснут (`resetMechanicsOnRespawn`). Свет факела — `SETTINGS.torchLightRadius = 200` в `collectLights` (`render/lighting.js`), в `drawLighting` центр света вырезает тьму полностью. Тёмный уровень: `state.levelDark` из `dark` уровня; `render.js` рисует `ambient: 1` (непроглядная тьма), ореол героя — прежние 220 px × `lightMultiplier` от «Фонарика». Шестой бонусный мир `storm` («Грозовой край», `requires: ["castle"]`, `biome: "storm"`, 5 уровней, босс `storm` «Грозовой страж») — кит `storm` с `ambient: 1`, дождём `rain` и слоями `clouds/peaks/mist`; молнии — `src/game/lightning.js` (`firstDelayFrames: 240`, `periodFrames: 600`, `flashFrames: 16`), `stepLightning`/`getLightningBrightness`, в `render.js` вспышка уменьшает тьму и рисует молнию, звук `thunder`; только в `biome === "storm"`, в своих тёмных уровнях молний нет. `prefers-reduced-motion` смягчает вспышку и убирает ломаную. Уровни `storm-1..4` + `storm-secret` строятся в `build-worlds.mjs` (переработаны под тьму: тоннель/галереи/балкон в storm-1, пять островов с маяками в storm-2, трёхъярусная башня с реликвией наверху в storm-3, галереи и арена с факелами по обе стороны босса в storm-4, крипта с 18 факелами в storm-secret). Контракт `build-worlds.mjs`/`tests/worlds-pack.test.js`: у `P`, каждого `F` и `X` есть факел в пределах 10 клеток по x и 2 по y; на основном уровне ≥8 факелов (в секретном ≥6), ≥2 `H`, ≥20 клеток верхних `G`, реликвия storm-3 на ряду ≤8, в арене storm-4 ≥4 факела рядом с боссом с обеих сторон. В хабе портал `portal-storm` (карта хаба 30×11), у замка и грозы свои цвета порталов.
- Ветвящаяся карта миров: `WORLDS[].requires` — лес `[]`, пещеры `[]`, снега `["forest"]`, небеса `["caves"]`, замок `["snow","sky"]`, гроза `["castle"]` (вместо `unlockBeams`). `isWorldUnlocked` проверяет лучи миров из `requires`; `getWorldRequirementIds/Names`, `describeWorldRequirement` дают текст «нужен луч мира …» / «нужны лучи миров: … и …» для подсказок хаба (`getHubPrompt`) и реплики Смотрителя (`activateHubObject`). `countBeams` остаётся для HUD, Фонаря, стадий Смотрителя и финала (4 луча — замок, 5 — финал/гроза). `getHubWorldRoutes()` в `hub-data.js` строит рёбра ветвления между порталами (forest→snow, caves→sky, snow→castle, sky→castle, castle→storm); `render/hub.js` рисует над арками пунктирные дуги-маршруты (золотые, если луч-условие получен) со стрелкой к открываемому миру.
- Замок и финал (M5): мир `castle` — `ready: true`, `requires: ["snow", "sky"]`, 5 уровней `castle-1..4`, `castle-secret`, `requiredAbilities: ["push","swim","hook","glide"]`; `castle-3` — реликвия, `castle-4` — `bossType: "king"`, «Каменный король»; `talkToKeeper` выбирает реплику по лучам (0 — intro, 1–3 — forestDone, 4 — castleOpen, 5 — finale, стадии 0–3); при 5 лучах вход в хаб один раз открывает финальный диалог Смотрителя и рисует сияние Фонаря. Босс `king`: HP 6, `maxPhase: 3`, `phase2At: 4`, `phase3At: 2`; `src/game/boss-phase.js` (`resolveBossPhase`, `getBossPhaseStats`) — чистые переходы и параметры фаз; параметры фазы 3 — `speedPhase3`, `jumpCooldown3`, `shootCooldown3`, `bulletCount3 = bossBulletCount2 + 1`, `bulletSpread3`, `bulletSpeed3`; старые типы боссов остаются двухфазными. Кит `castle`: `ambient 0.5`, слои `towers/banners/mist/clouds`, `particles: "sparks"`, декор `stone/torch/banner/window`, музыка `castle` «Замок»; спрайт `finalBoss` (`finalboss.svg`).
- Вода `~` живёт отдельным слоем `water` (в `rows` — только легаси, мигрирует при разборе). Без `swim` — опасность (урон и респаун), со `swim` — плавание (`↑`/`↓`, ×0.8, подъёмная сила, `Space` — толчок); физика в `src/game/water.js` (`buildWaterRectsFromLevel`) и `settings.js`. Вода рисуется под тайлами и объектами; в редакторе «Вода» мажет только водный слой, правый клик/ластик при выбранной воде убирает воду; undo/redo, черновик, свои уровни, паки и импорт/экспорт хранят оба слоя. Прыгун `%` — в `mechanics.js` (`updateJumperEnemy`); босс пещер — тип `"caves"`. Кислород под водой: `SETTINGS.oxygenMax = 300`, `swimSinkAccel = 0.42`, `state.oxygen`, `src/game/oxygen.js` (`stepOxygen`, `getBubbleCount`), `water.stepSwimVelocity(..., outOfBreath)`; в `player.updatePlayer` под водой кислород тратится, на воздухе восстанавливается, при 0 герой тонет (гребок вверх не спасает, `Space`-толчок поднимает), полоска пузырей в `drawHud`; сбрасывается в `placePlayer`/`loadLevel`/`loadHub`. Толкаемый блок `Y` (`mechanics.tryPushBlock`) не проезжает сквозь живых врагов.
- Новый арт (биом-киты, фоны, тайлы, свет, погода) добавлять в `src/game/render/`, а не в `render.js`.
- Магазин и экономика: у апгрейда может быть `requires` (сейчас `lantern` требует `darkLevel`); `isUpgradeUnlocked`/`getShopView` показывают `locked`/`unlockHint`/`shortfall`, `buyUpgrade` возвращает `reason: "locked"`; лавка (`render/shop.js`) пишет, сколько монет не хватает выбранному апгрейду. Профиль хранит `unlocks: { darkLevel }`; `startBigWorldLevel` при входе в мир с `biome === "storm"` вызывает `unlockShopFeature(profile, "darkLevel")` и сохраняет профиль. Цены в `src/data/shop.js`: сердце 200/400, лапки 160/320, пятки 150/300, магнит 120/240, фонарик 90/180 (всего 2160; максимум заработка за 30 уровней 1592 монеты + 450 за звёзды + 150 за секреты = 2192; после леса максимум 250 — на один стартовый апгрейд; фонарик 270 окупается основным путём storm-1..4 = 276). Контракт экономики — `tests/economy.test.js`.
- Скины героя: локальные, только в `localStorage` (`platformer.skins.v1`, активный — `platformer.activeSkin.v1`), без импорта/экспорта и сети. Скин — сетка 16×16 из палитры `SKIN_COLORS` (12 цветов); оригинальный `player.svg` — fallback, когда активен `original` или данные битые. Код скина исполняется только в Blob-Worker (`src/core/skin-code.js`, таймаут 1.5 с), не в основном потоке. В игре и хабе активный скин рисует `src/game/skin-render.js` без сглаживания. Главное меню — две колонки (стрелки 2D), пункт «Скины героя» ведёт на `skin.html`; офлайн-сборка включает `skin.html`.
- Пак «Испытания» удалён из проекта по решению владельца (файлы пака, установщик, скрипт и тесты убраны); старые сохранённые уровни в localStorage не удаляются. `src/game/bundled-pack.js` используется только паком «Серьёзные»; новые паки при необходимости собирать генератором лабиринтов.
- Механики (улучшение 5): `&` ветер (`src/game/wind.js`, `state.winds`), `=` лёд (`src/game/ice.js`, твёрдый `slippery`), `+` хрупкий мост (падающая платформа `fragile`), `?`/`!` таймерная пара (`state.timedGateTimer`, `updateTimedGates`), `>` движущиеся шипы (`state.movingSpikes`, `updateMovingSpikes`, `checkSpikes`); символы в `TILE_CHARS` (40), палитре, `TILES` и рендере. Боссы (улучшение 6): паттерны залпов в `src/game/boss-patterns.js` (`buildBossVolley`, `buildBossPhaseRing`), телеграф/слабая точка/аура в `drawBoss`, кольцо при смене фазы, тренировка в главном меню (`levelSource: "training"`, 1–6 — босс). Редактор (улучшение 4): `analyzeReachability(..., { full: true })` в `level-reach.js`, кнопка «Достижимость» в `editor.html` подсвечивает недостижимые объекты, шаблон «Лабиринт-развилка».
- Физику, баланс и настройки менять только по просьбе; правка цифр — отдельным коммитом с пояснением.
- Оверлей света в редакторе: `src/core/light-preview.js` (`HERO_LIGHT_RADIUS = 220`, `buildLightPreview(rawRows, options)`, `getLightPreviewSources`); источники — `P` (герой, сила 1) и `t` (факел, сила 0.95, радиус `SETTINGS.torchLightRadius = 200`), кривая затухания как в `drawLighting` (0.55 на 55% радиуса, 0 на краю), яркость клетки — максимум по источникам. `game/render/lighting.js` берёт `HERO_LIGHT_RADIUS` оттуда же. В редакторе кнопка «Свет» (`lightBtn`) затемняет теневые клетки, подсвечивает тёплым светлые и рисует пунктирные круги радиусов; `#lightInfo` показывает `свет: N% · факелов: K` (и «не тёмный», если `levelDark` выключен). Кэш по `snapshotKey`; `darkToggle` перерисовывает карту. Кнопка «Достижимость» дополнительно проверяет `F` и `t`. Тесты: `tests/light-preview.test.js`.
- Случайный лабиринт в игре: `src/game/random-labyrinth.js` (`createRandomLabyrinthLevel(seed, options)`, `createRandomSeed`, `normalizeRandomSeed`, `RANDOM_LABYRINTH_BIOMES`, `RANDOM_LABYRINTH_SIZES`): по сиду детерминированно выбирает размер (48×32 / 64×40 / 80×40), биом (grass/forest/caves/snow/sky/castle), сложность (easy/normal/hard с весами) и генерирует лабиринт; `options.size`/`complexity`/`biome` задают явно, неверные откатываются к «как повезёт». Возвращает `{ rows, water, biome, abilities, style, complexity, width, height, size, seed, name: "Лабиринт · сид N", note }`. В главном меню кнопка «Случайный лабиринт» открывает HTML-модалку `index.html#randomPanel` / `src/ui/random-panel.js` (`openRandomPanel(onPlay)`): поля «Сид», «Случайный», размер, сложность, биом; при открытии `state.modalOpen = true`, Esc/Отмена/клик мимо закрывают. `game.js` (`startRandomLabyrinth(options)`) хранит `randomLabyrinthRun` (уровень, настройки, `savedId`), запускает через `startSingleLevel(level, "random", null)`. В HUD подпись «Случайный лабиринт»; в паузе — `currentLevelNote`; после прохождения заголовок «ЛАБИРИНТ ПРОЙДЕН!» и кнопки «Ещё лабиринт» (`newRandom`, новый сид с теми же настройками), «Сохранить в Мои уровни» (`saveRandom` → `saveCustomLevel` с water/abilities/biome/автор «Генератор»; после сохранения `savedRandom`) / «В главное меню». В меню 13 кнопок, `layoutMenuButtons` при >12 делает компактные 36 px/6 px. Тесты: `tests/random-labyrinth.test.js`.
- Пак «Затерянные тропы»: `scripts/build-trails-pack.mjs` (`npm run build:trails`) собирает `src/data/trails-pack.json` из генератора — 5 лабиринтов 64×40: лес (спокойный, push+key), снега (крюк), пещеры (плавание+толчок), небеса (сложный, планер), замок (сложный, толчок+крюк), с водой в слое `water`, способностями и сидом в подписи. `src/game/trails-pack.js` (`installTrailsPack`) ставит пак в «Мои уровни» один раз при первом запуске (`game.js` рядом с `installSeriousPack`). `installBundledPack` (`bundled-pack.js`) передаёт `water`, `abilities`, `dark` и автора пака. `build-offline` кладёт `Затерянные тропы.json`. Тесты: `tests/trails-pack.test.js`.
- Помощник проектировщика: `src/core/design-assistant.js` (`analyzeLevelDesign(rows, { dark, water, jumpRise })`, `planRouteAssist(rows, { dark, water, checkpoints, torches })`, `ROUTE_CHECKPOINT_GAP = 48`, `TORCH_NEAR_DX/DY = 10/2`). `analyzeReachability` с `options.graph` отдаёт `path` и `edges`; помощник считает маршрут (при возможности по земле без планера), длину, чекпоинты на маршруте, подсказки: «длинный путь без чекпоинта» (если чекпоинтов меньше ceil(длина/48)−1), «тупик без награды» (статическая площадка/мостик вне маршрута без содержимого `CK*1234FBZN UQ?t`), в тёмном уровне — «факел без опоры» и «без факела рядом» у `F`/`X`. `planRouteAssist` ставит `F` в разрывы >48 клеток на свободные опорные клетки и `t` рядом с `P`/`F`/`X` (не на воду). В редакторе карточка «Помощник проектировщика» (`#designInfo`, кнопки `#routeCheckpointsBtn` / `#routeTorchesBtn`) показывает подсказки отдельно от «Проверки» (не ломает `validateLevel`); кнопки добавляют объекты с отменой. Тесты: `tests/design-assistant.test.js`.
- Освежить `docs/AUDIT.md`: вверху пометка, что это исторический аудит 24.11.2026, актуальные правила — README/AGENTS и свежие спеки/планы.
- Генератор лабиринтов: `src/core/labyrinth-generator.js` (`generateLabyrinthLevel({ seed, width=64, height=40, biome="grass", style, complexity="normal", name })`, `createSeededRandom`, `describeLabyrinthMetrics`, `LABYRINTH_STYLES`, `LABYRINTH_COMPLEXITIES`, `LABYRINTH_SIZES`, `LABYRINTH_STYLE_LABELS`, `LABYRINTH_COMPLEXITY_LABELS`). Результат: `{ rows, water, abilities, metrics }`. Сетка комнат: колонки = floor((width−3)/10), этажи = floor(height/8) (до 5, остаток высоты — толстый верхний свод); случайный DFS + петли по сложности (`easy`: 10% / минимум 3, `normal`: 18% / 4, `hard`: 26% / 6), стены с проёмами 2 клетки, полы через 8 строк, лестницы H сквозь дыры в полу, отражение по сиду; старт и финиш — в самых далёких комнатах BFS. Комнатные шаблоны по стилю (по умолчанию из биома): `open`/`pillars`/`ledges`/`terrace` (высота 2, безопасно для `jumpRise: 2`), `bridge` (низкий односторонний мостик `O` на locals 3–5 с монетами), `treasure` (подиум 3×1 с тремя монетами), `water` (пара клеток `~` в слое `water` на полу; не ставится, если запланирован замок `swim`; `freeFloorCells`/факелы пропускают воду), монеты на уступах, `=` на снегу, факелы `t` (в `storm` минимум 1 в каждой комнате); комнаты старта/финиша без твёрдых шаблонов; `features` содержит `bridges`, `treasures`, `waterPools`. Замки на горизонтальных рёбрах критического пути (1–2, уникальные виды из `key`/`push`/`swim`/`hook`/`glide`, планируются до шаблонов): `key` — дверь `D` + ключ `K`; `push` — проём сверху `G`, снизу блок `Y`, кристалл `1`; `swim` — вода `~` в клетках проёма (слой `water`), кристалл `2`; `hook` — шипы `S` в двух клетках проёма, якорь `A` в комнате по ту сторону (ряд `floorY−2`, у двери), кристалл `3`; `glide` — только если комната финиша (`edge.b === finishRoom`) без лестниц: в ней 5 шипов `S` поперёк от входа, `X` принудительно в дальнем безопасном кармане, кристалл `4`; соответствующая способность ставится `false` в `abilities`. Кристалл/ключ берутся в комнатах стартовой стороны ребра (по возможности тупик). Метрики: комнаты, петли, тупики, путь, ветки, координаты, `features`, `lock` (ключ-дверь), `abilityGates` (`ability`, `gate`, `crystal`, `crystalRoom`; для `hook` — `anchor`, для `glide` — `exit`); результат обязан проходить `validateLevelRows` и `isFinishReachable(..., { jumpRise: 2, glide: false })`, а с `analyzeReachability(rows, { abilities, water, hazards: true })` замки обязаны реально запирать финиш до сбора кристаллов. `level-reach.js` понимает `options.abilities` (`push`, `swim`, `hook`, `glide`), `options.water` и `options.hazards`: без `push` блок `Y` непроходим, без `swim` вода в слое непроходима, без `hook` якорь `A` не работает, при `hazards: true` шипы `S` блокируют пеший путь (крюк их перелетает по `lineClear`); без `options.abilities` поведение прежнее. В игре крюк не наносит урон шипами/пилами во время подтягивания (`game.js`: проверки `checkSpikes`/`checkSaws` пропускаются, пока `state.hookPull`). В редакторе — шаблон «Демо-лабиринт 64×40» (передаёт `water`/`abilities`) и карточка «Генератор лабиринта» (размер, сложность, стиль, сид, «Другой сид»); строка метрик называет замки (Толчок/Плавание/Крюк/Планер); выбор биома в редакторе берётся из `LEVEL_BIOMES` в `level-format.js`, а классические биомы — из `data/levels/index.js` как `CLASSIC_LEVEL_BIOMES`. Новые уровни можно делать до 120×40, старые 120×24 не трогать.
- Эффекты — векторные, не меняют физику; лимиты частиц и конфетти в `src/core/effects.js`, `prefers-reduced-motion` уважать (погода, тряска, пульсации, качели, блики и анимации героя/врагов отключаются или статичны; проверяется `tests/background.test.js`).
- Доступность и производительность (M6): палитры проверены на дальтонизм (Machado) и контраст текста — `tests/accessibility.test.js`; отрисовка больших карт 120×24 — отсечение по `inView`, лимит `MAX_LIGHTS = 24`, буфер света 0.5×; телефонный UX отложен по решению владельца.
- HUD компактный: уровень, жизни, очки, монеты, ключи и время в две строки; большие плашки и постоянные подсказки не добавлять.
- Формат уровней менять только с обратной совместимостью и миграцией.
- Новые зависимости — только с обоснованием.
- Комментарии и интерфейс — по-русски, имена в коде — по-английски.
- Коммиты: `тип: что сделал`. Пушить в конце сессии.

## Запрещено

- Удалять `_backup_original/`, `_backup_levels_p1/`, оригиналы `Пак_уровней(20.11.26)/`.
- Удалять уровни, настройки и прогресс пользователя.
- Публиковать игру на площадках.
- Переписывать всё «с нуля» одним заходом.

## Решения по авторам

- Автор подписывается ником: ребёнок вписывает его в редакторе, ник привязывается к уровню.
- Строка «чем интересен уровень» заполняется в редакторе и показывается в списке уровней.
- Автор показывается в списке уровней и на экране победы.

## Дизайн интерфейса

- Оформление берётся из `docs/design/` (пакет из библиотеки `E:\Daddy2D_Projects\tools\open-design-assets`), а не выдумывается заново.
- Перед работой над UI прочитать `docs/design/README.md` и `docs/design/DESIGN.md`.
- Цвета, радиусы, тени, отступы и типографика — только через `var(--*)` из `docs/design/tokens.css`. Сырые hex вне `:root` не писать.
- Один экран — один пакет токенов, не смешивать два стиля.