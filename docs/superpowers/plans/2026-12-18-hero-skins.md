# Hero Skins Implementation Plan

**Goal:** локальные скины героя: пиксельный редактор + вкладка кода, применение в игре и хабе.

**Architecture:** `src/core/skins.js` — данные, палитра, шаблоны, localStorage;
`src/core/skin-code.js` — константы, примеры и Worker-исходник;
`src/game/skin-render.js` — кэш offscreen-канваса; `skin.html` + `src/skins/skins-page.js` —
редактор. `render.js` и `render/hub.js` рисуют активный скин вместо `player.svg`.

**Tech Stack:** Canvas 2D, localStorage, Blob Worker, Vite, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-18-hero-skins-design.md`

## Global Constraints
- Русские UI/комментарии, английские имена кода.
- Никаких сетевых запросов и импорта чужих скинов.
- Оригинальный герой не ломается; без активного скина рисуется `player.svg`.
- Офлайн-сборка `file://` должна поддерживать все четыре страницы и Worker.
- Перед коммитом lint, тесты, build, build:offline, браузерная проверка.

## Review Focus
- Битые/старые данные в localStorage не должны ломать игру — падаем на оригинал.
- Код с бесконечным циклом не должен вешать страницу (таймаут + terminate Worker).
- Код с неизвестным цветом/ошибкой не затирает текущий рисунок и показывает ошибку.
- Скин с прозрачным фоном не обрезается по краям при повороте/планере.
- Удаление активного скина возвращает оригинального героя.

## Task 1: Модель и хранилище скинов
- [x] RED: `tests/skins.test.js` — палитра, нормализация, шаблоны 16×16, save/get/delete/active.
- [x] GREEN: `src/core/skins.js`.
- [x] Прогнать тесты.

## Task 2: Код-режим в Worker
- [x] RED: `tests/skin-code.test.js` через `node:vm` — константы, команды, циклы, ошибки, примеры.
- [x] GREEN: `src/core/skin-code.js` (Worker source + `runSkinCode`).
- [x] Прогнать тесты.

## Task 3: Интеграция в игру
- [x] `src/game/skin-render.js` с кэшем и обновлением по `storage`.
- [x] `render.js` и `render/hub.js` рисуют активный скин; оригинал — fallback.
- [x] Главное меню: «Скины героя», две колонки, стрелки 2D.
- [x] `vite.config.js`, `scripts/build-offline.mjs` (skin.html), docs.

## Task 4: Страница редактора
- [x] `skin.html`, `src/skin-main.js`, `src/styles/skins.css`, `src/skins/skins-page.js`.
- [x] Вкладка «Красками»: сетка, палитра, кисть/ластик/заливка/зеркало/отмена.
- [x] Вкладка «Кодом»: textarea, запуск, ошибки, примеры, команды-подсказки.
- [x] Список скинов, шаблоны, сохранение, применение, удаление, предпросмотр с анимацией.

## Task 5: Проверка
- [x] lint, npm test, build, build:offline.
- [x] headless Chrome: меню, редактор, код-режим, игра со своим скином, офлайн file://.
- [x] Коммит и push; обновить `plat_reliz.zip` на Яндекс.Диске.
