# План: экономика, удаление «Испытаний», тёмные уровни

- [x] RED→GREEN: `tests/economy.test.js`, обновлены `tests/shop.test.js`,
  `tests/big-world.test.js` (новые цены, `shortfall`).
- [x] `src/data/shop.js` — новые цены; `getShopView` — `shortfall`;
  `render/shop.js` — подсказка «Не хватает N монет…».
- [x] Удалён пак «Испытания» (JSON, установщик, скрипт, тесты, `build:pack`,
  `getVisibleCustomLevels`); обновлены storage/game/editor/settings и документация.
- [x] `scripts/build-worlds.mjs`: новые storm-1..4/storm-secret, помощник
  `fillStormCoins`, усиленная валидация тёмных уровней; `npm run build:worlds`.
- [x] `tests/worlds-pack.test.js`: контракт тёмных уровней (факелы у ориентиров,
  ярусы, лестницы, реликвия наверху, арена босса).
- [x] Браузер: лавка с нехваткой монет и тёмный уровень (после проверки).
- [x] lint, тесты, build, build:offline, коммиты/push, `plat_reliz.zip`.
