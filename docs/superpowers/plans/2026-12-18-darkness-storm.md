# Тьма, факелы, Грозовой край — план

- [x] RED→GREEN: `tests/darkness.test.js`, `tests/lightning.test.js`.
- [x] `t` в `TILE_CHARS` (41), `torch.svg`, палитра редактора, `dark` в JSON/черновике/паках.
- [x] `state.torches/levelDark/lightning*`, `mechanics.findNearbyTorch/toggleTorch/handleInteract`,
  `render/lighting.js` (факелы, полное вырезание света), `render.js` (тьма, факелы, молния, подсказки).
- [x] Редактор: галочка «Тёмный уровень», предупреждение без факелов; `startSingleLevel` передаёт `dark`.
- [x] `biomes.storm`, дождь, `lightning.js`, звук `thunder`/`torch`, босс `storm` и `stormboss.svg`.
- [x] Мир «Грозовой край» в `worlds.js`, портал в хабе 30×11, 5 уровней в `build-worlds.mjs`
  (`npm run build:worlds` → 30 уровней), тесты мира/хаба/биомов/боссов обновлены.
- [x] README/AGENTS, браузерная проверка dev, lint/test/build/build:offline, коммит и zip.
