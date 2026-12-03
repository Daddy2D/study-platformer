# «Тёплая аркада»: план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Подключить Nunito и Unbounded, собрать единую типографику и обновить кнопки, панели, HUD и ползунки в духе «тёплой аркады», не меняя палитру, механику и уровни.

**Architecture:** Шрифты лежат в `src/assets/fonts/` и подключаются через `src/styles/fonts.css`. Токены `--font-display` и `--font-body` остаются источником имён семейств. HTML-страницы получают новые правила из `editor.css` и `settings.css`, канвас — через `uiFont()` в `src/core/ui-palette.js`. Офлайн-сборка встраивает WOFF2 в CSS как data URL.

**Tech Stack:** Vite, ES-модули, Canvas 2D, Vitest, ESLint, esbuild для офлайн-сборки.

**Spec:** `docs/design/warm-arcade.md`

## Global Constraints

- Палитра, радиусы и сетка `friendly` не меняются.
- Уровни, физика, баланс и тексты заданий не меняются.
- Никаких CDN и сетевых запросов: шрифты лежат в проекте и попадают в `dist-offline`.
- Цвета, тени и отступы — только через `var(--*)` из `docs/design/tokens.css`.
- Комментарии и интерфейс по-русски, имена в коде по-английски.
- Перед коммитом: `npm run lint`, `npm test`, `npm run build`, `npm run build:offline`.

## Review Focus

- Шрифт не загрузился в офлайне или браузер заблокировал `file://` — интерфейс должен остаться читаемым на запасном стеке.
- В кириллице нет нужных глифов — русские заголовки не должны превращаться в квадраты.
- Unbounded шире системного шрифта — длинные заголовки не должны вылезать за канвас, сайдбар и узкий экран.
- Роль шрифта перепутана — HUD и кнопки не должны набираться широким Unbounded.
- Контраст текста на `--surface-warm` и `--accent` не должен упасть после смены весов.

---

### Task 1: Шрифты, токены и офлайн-встраивание

**Files:**
- Create: `src/assets/fonts/nunito-cyrillic.woff2`
- Create: `src/assets/fonts/nunito-latin.woff2`
- Create: `src/assets/fonts/unbounded-cyrillic.woff2`
- Create: `src/assets/fonts/unbounded-latin.woff2`
- Create: `src/styles/fonts.css`
- Create: `tests/fonts.test.js`
- Modify: `docs/design/tokens.css`
- Modify: `docs/design/library/friendly/tokens.css`
- Modify: `docs/design/DESIGN.md`
- Modify: `src/styles/editor.css`
- Modify: `src/styles/settings.css`
- Modify: `src/main.js`
- Modify: `scripts/build-offline.mjs`

**Interfaces:**
- Produces: `@font-face` для `"Nunito"` и `"Unbounded"`, веса `400 800`, подмножества `cyrillic` и `latin`.
- Produces: `--font-body: "Nunito", "Segoe UI", system-ui, sans-serif;`
- Produces: `--font-display: "Unbounded", "Nunito", system-ui, sans-serif;`
- Produces: `inlineFonts(css: string): string` внутри `scripts/build-offline.mjs`.

- [x] **Step 1: Написать падающий тест**

`tests/fonts.test.js`:

```js
import fs from "node:fs";
import { describe, expect, it } from "vitest";

const FONT_FILES = [
  "src/assets/fonts/nunito-cyrillic.woff2",
  "src/assets/fonts/nunito-latin.woff2",
  "src/assets/fonts/unbounded-cyrillic.woff2",
  "src/assets/fonts/unbounded-latin.woff2"
];

describe("шрифты проекта", () => {
  it("лежат в проекте и не пустые", () => {
    for (const file of FONT_FILES) {
      expect(fs.statSync(file).size, file).toBeGreaterThan(1000);
    }
  });

  it("подключают кириллицу и латиницу для обоих семейств", () => {
    const css = fs.readFileSync("src/styles/fonts.css", "utf8");

    expect(css).toContain('font-family: "Nunito"');
    expect(css).toContain('font-family: "Unbounded"');
    expect(css).toContain("U+0301, U+0400-045F");
    expect(css).toContain("U+0000-00FF");
    expect(css).toContain("font-weight: 400 800");
  });

  it("токены ссылаются на Nunito и Unbounded", () => {
    const tokens = fs.readFileSync("docs/design/tokens.css", "utf8");

    expect(tokens).toContain('--font-body: "Nunito"');
    expect(tokens).toContain('--font-display: "Unbounded"');
  });
});
```

- [x] **Step 2: Убедиться, что тест падает**

Run: `npm test -- tests/fonts.test.js`
Expected: FAIL — файлов и `fonts.css` ещё нет.

- [x] **Step 3: Скачать вариативные WOFF2**

```powershell
New-Item -ItemType Directory -Force src/assets/fonts | Out-Null
Invoke-WebRequest "https://fonts.gstatic.com/s/nunito/v32/XRXV3I6Li01BKofIOOaBXso.woff2" -OutFile src/assets/fonts/nunito-cyrillic.woff2
Invoke-WebRequest "https://fonts.gstatic.com/s/nunito/v32/XRXV3I6Li01BKofIO-aBXso.woff2" -OutFile src/assets/fonts/nunito-latin.woff2
Invoke-WebRequest "https://fonts.gstatic.com/s/unbounded/v12/Yq6W-LOTXCb04q32xlpwv8ZfrxE.woff2" -OutFile src/assets/fonts/unbounded-cyrillic.woff2
Invoke-WebRequest "https://fonts.gstatic.com/s/unbounded/v12/Yq6W-LOTXCb04q32xlpwu8Zf.woff2" -OutFile src/assets/fonts/unbounded-latin.woff2
```

- [x] **Step 4: Создать `src/styles/fonts.css`**

Четыре правила `@font-face` с `font-display: swap`, `font-weight: 400 800` и `unicode-range`:

- Nunito cyrillic: `U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116`
- Nunito latin: `U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD`
- Unbounded — те же два диапазона.
- URL: `url("../assets/fonts/<name>.woff2") format("woff2")`.

- [x] **Step 5: Обновить токены и описание**

В `docs/design/tokens.css` и `docs/design/library/friendly/tokens.css` заменить:

```css
--font-display: "Unbounded", "Nunito", system-ui, sans-serif;
--font-body: "Nunito", "Segoe UI", system-ui, sans-serif;
```

В `docs/design/DESIGN.md` раздел 3: семьи `Nunito` (текст) и `Unbounded` (заголовки), шкала 14/16/18/24/32/40/48/56.

- [x] **Step 6: Подключить `fonts.css`**

- `src/main.js`: `import "../styles/fonts.css";` перед импортом токенов.
- `src/styles/editor.css`: `@import "./fonts.css";` рядом с импортом токенов.
- `src/styles/settings.css`: то же.

- [x] **Step 7: Встроить шрифты в офлайн-сборку**

В `scripts/build-offline.mjs`:

- добавить `const FONTS_CSS = "src/styles/fonts.css";` и `const FONTS_DIR = "src/assets/fonts";`;
- добавить `inlineFonts(css)`, который заменяет `url("../assets/fonts/<name>.woff2")` на `url(data:font/woff2;base64,<...>)`;
- читать `fonts` один раз рядом с `tokens`;
- вырезать из `page.css` и импорт токенов, и импорт `fonts.css`;
- для страниц с `css` вставлять `<style>` с `tokens + fonts + css`;
- для `index.html` (`page.tokens`) вставлять `tokens + fonts`.

- [x] **Step 8: Прогнать тест**

Run: `npm test -- tests/fonts.test.js`
Expected: PASS, 3 теста.

- [x] **Step 9: Проверить сборки**

Run: `npm run build` и `npm run build:offline`.
Expected: сборки проходят; в `dist-offline/index.html` есть `data:font/woff2;base64`, нет `https://fonts`.

- [x] **Step 10: Коммит**

```bash
git add src/assets/fonts src/styles/fonts.css tests/fonts.test.js docs/design/tokens.css docs/design/library/friendly/tokens.css docs/design/DESIGN.md src/main.js src/styles/editor.css src/styles/settings.css scripts/build-offline.mjs
git commit -m "feat: подключить Nunito и Unbounded с офлайн-встраиванием"
```

---

### Task 2: HTML-страницы и элементы управления

**Files:**
- Modify: `src/styles/editor.css`
- Modify: `src/styles/settings.css`
- Modify: `index.html`

**Interfaces:**
- Consumes: `--font-display`, `--font-body`, `--accent-active` из Task 1.
- Produces: общий вид кнопок, карточек, полей и ползунков для редактора и настроек.

- [x] **Step 1: Обновить заголовки и текст**

- `.brand h1`: `font-family: var(--font-display)`, `font-weight: 700`.
- `.card h2`: `font-family: var(--font-body)`, `font-weight: 800`, размер `var(--text-base)`.
- `.card.help p`, `.hint`, `.status`: тело Nunito, без декоративных изменений.
- `index.html`: `html, body { font-family: var(--font-body); }`, `.touch-btn { font-weight: 800; }`.

- [x] **Step 2: Сделать кнопки объёмными**

Для обеих страниц:

```css
button {
  border-width: 2px;
  border-bottom-width: 4px;
  font-weight: 800;
}

button:active:not(:disabled) {
  transform: translateY(2px);
  border-bottom-width: 2px;
}

button.primary { border-bottom-color: var(--accent-active); }
button.green { border-bottom-color: color-mix(in oklab, var(--success), black 18%); }
button.danger { border-bottom-color: color-mix(in oklab, var(--danger), black 18%); }
```

Карточки: `border: 2px solid var(--border-soft)`, `box-shadow: var(--elev-flat)`.
Поля и селекты: `border-width: 2px`.

- [x] **Step 3: Оформить ползунки и цифры**

В `settings.css`:

```css
.setting-field input[type="range"] {
  height: 8px;
  border-radius: var(--radius-pill);
  background: var(--border-soft);
}
.setting-field input[type="range"]::-webkit-slider-thumb {
  width: 22px; height: 22px; border-radius: 50%;
  background: var(--accent); border: 2px solid var(--surface);
}
.setting-field input[type="range"]::-moz-range-thumb {
  width: 22px; height: 22px; border-radius: 50%;
  background: var(--accent); border: 2px solid var(--surface);
}
```

Числовые поля и футер редактора: `font-variant-numeric: tabular-nums`.

- [x] **Step 4: Проверить руками**

Run: `npm run dev`, открыть `editor.html` и `settings.html`.
Expected: заголовки в Unbounded, текст в Nunito, кнопки пружинят при нажатии, ползунки крупные, ничего не вылезает на 340 px сайдбара.

- [x] **Step 5: Прогнать проверки и закоммитить**

Run: `npm run lint && npm test`.
Expected: PASS.
Commit: `feat: обновить кнопки и поля под тёплую аркаду`.

---

### Task 3: Канвас — заголовки, кнопки и HUD

**Files:**
- Modify: `src/core/ui-palette.js`
- Modify: `src/game/render.js`
- Modify: `tests/ui-palette.test.js`

**Interfaces:**
- Consumes: `--font-display` и `--font-body` через `getUiPalette()`.
- Produces: `uiFont(size: number, weight?: string, role?: "body" | "display"): string`.
- Produces: `getUiPalette().displayFont: string`.

- [x] **Step 1: Написать падающий тест на роль шрифта**

В `tests/ui-palette.test.js` добавить импорт `uiFont` и тест:

```js
it("разделяет текстовый и заголовочный шрифты", () => {
  expect(uiFont(16, "700", "display")).toContain("Unbounded");
  expect(uiFont(16, "400")).toContain("Nunito");
});
```

Run: `npm test -- tests/ui-palette.test.js`
Expected: FAIL — `uiFont` не принимает третий аргумент.

- [x] **Step 2: Расширить палитру и `uiFont`**

- В `TOKENS` добавить `displayFont: "--font-display"`.
- В `FALLBACK` добавить `displayFont: "Unbounded, Nunito, system-ui, sans-serif"` и заменить `font` на `"Nunito, Segoe UI, system-ui, sans-serif"`.
- `uiFont(size, weight = "normal", role = "body")` выбирает `displayFont` при `role === "display"`, иначе `font`.

- [x] **Step 3: Перевести крупные надписи на Unbounded**

В `render.js`:

- `drawMenuScreen`: заголовок `uiFont(52, "800", "display")`, подзаголовок `uiFont(20, "600")`, сообщение `uiFont(17, "600")`.
- `drawStatsScreen`: заголовок `uiFont(44, "800", "display")`, подзаголовок `uiFont(18, "600")`.
- `drawOverlayTitle`: заголовок `uiFont(44, "800", "display")`, подзаголовок `uiFont(21, "600")`.
- `drawOverlays`: «УРОВЕНЬ ПРОЙДЕН!» — `uiFont(42, "800", "display")`, звёзды — `uiFont(36, "800", "display")`.
- HUD, кнопки, подсказки и сообщения босса остаются на `body` с весами 600–800.

- [x] **Step 4: Добавить нижнюю грань кнопок**

В `drawUiButtons` перед обводкой рисовать полосу высотой 3 px у нижнего края:

```js
ctx.fillStyle = selected ? C.accent : C.border;
ctx.fillRect(rect.x + 2, rect.y + rect.h - 5, rect.w - 4, 3);
```

Текст кнопки — `uiFont(20, "800")`, подпись — `uiFont(13, "600")`.

- [x] **Step 5: Сжать HUD**

Панель `360 × 148`:

- уровень: `uiFont(18, "800")` на `y + 26`;
- название: `uiFont(15, "600")` на `y + 48`, `maxWidth = 336`;
- очки и монеты: `uiFont(16, "700")` на `y + 78`, колонки `x + 14` и `x + 190`;
- ключи и время: `uiFont(16, "700")` на `y + 102`;
- сердца: размер 22, начиная с `y + 116`.

Панель босса: рамка 2 px, заголовок `uiFont(17, "800")`, фаза `uiFont(14, "600")`.

- [x] **Step 6: Проверить тест и сборки**

Run: `npm test -- tests/ui-palette.test.js`, затем `npm run lint && npm test`.
Expected: PASS.

- [x] **Step 7: Проверить экраны**

Открыть меню, список уровней, игру, паузу, победу. Проверить, что заголовки не вылезают, HUD не перекрывает уровень, кнопки читаются.

- [x] **Step 8: Коммит**

```bash
git add src/core/ui-palette.js src/game/render.js tests/ui-palette.test.js
git commit -m "feat: перевести канвас на Nunito и Unbounded"
```

---

### Task 4: Документация, архив и слияние

**Files:**
- Modify: `README.md`
- Modify: `docs/design/README.md`
- Modify: `docs/design/warm-arcade.md` (статус: принято)
- Create: `dist-offline.zip` (не в git)

**Interfaces:**
- Consumes: всё из Task 1–3.

- [x] **Step 1: Обновить документацию**

- `README.md`: в карту файлов добавить `src/assets/fonts/` и `src/styles/fonts.css`; в раздел «Что есть в игре» — строку про Nunito/Unbounded.
- `docs/design/README.md`: указать, что `friendly` используется с проектной парой Nunito + Unbounded.
- `docs/design/warm-arcade.md`: статус «принято».

- [x] **Step 2: Финальная проверка**

Run:

```bash
npm run lint
npm test
npm run build
npm run build:offline
```

Expected: всё проходит; в `dist-offline/index.html` есть `data:font/woff2`, нет `fonts.googleapis`.

- [x] **Step 3: Проверить шрифты в браузере**

На dev-сервере и в `dist-offline/index.html`:

```js
document.fonts.check('16px Nunito')
document.fonts.check('16px Unbounded')
document.fonts.status
```

Expected: `true`, `true`, `"loaded"`.

- [x] **Step 4: Собрать архив**

```powershell
if (Test-Path dist-offline.zip) { Remove-Item dist-offline.zip -Force }
Compress-Archive -Path dist-offline\* -DestinationPath dist-offline.zip
```

- [x] **Step 5: Коммит и слияние**

```bash
git add README.md docs/design/README.md docs/design/warm-arcade.md
git commit -m "docs: описать шрифты и направление тёплой аркады"
git switch main
git merge --no-ff warm-arcade
git push origin main
```
