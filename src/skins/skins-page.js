// ============================================
// РЕДАКТОР СКИНОВ ГЕРОЯ
// ============================================
// Скин — пиксельная сетка 16×16. Рисуется мышью или кодом
// (код выполняется в отдельном Worker в core/skin-code.js).

import {
  ORIGINAL_SKIN_ID,
  SKIN_COLORS,
  SKIN_COLOR_BY_KEY,
  SKIN_SIZE,
  SKIN_TEMPLATES,
  SKIN_TEMPLATE_ROWS,
  createEmptySkin,
  deleteSkin,
  getActiveSkin,
  getActiveSkinId,
  getSkin,
  getSkins,
  normalizeSkinRows,
  saveSkin,
  setActiveSkinId
} from "../core/skins.js";
import {
  SKIN_CODE_EXAMPLES,
  runSkinCode
} from "../core/skin-code.js";
import { ensureAccountSession } from "../core/account-session.js";

const skinNameInput = document.getElementById("skinName");
const activeInfo = document.getElementById("activeInfo");
const skinListElement = document.getElementById("skinList");
const deleteBtn = document.getElementById("deleteBtn");
const templateList = document.getElementById("templateList");
const paletteElement = document.getElementById("palette");

const paintTab = document.getElementById("paintTab");
const codeTab = document.getElementById("codeTab");
const paintTools = document.getElementById("paintTools");
const brushTool = document.getElementById("brushTool");
const eraseTool = document.getElementById("eraseTool");
const fillTool = document.getElementById("fillTool");
const mirrorToggle = document.getElementById("mirrorToggle");
const undoBtn = document.getElementById("undoBtn");
const redoBtn = document.getElementById("redoBtn");

const paintPane = document.getElementById("paintPane");
const codePane = document.getElementById("codePane");
const skinCanvas = document.getElementById("skinCanvas");
const gridCtx = skinCanvas.getContext("2d");
const codeInput = document.getElementById("codeInput");
const codeError = document.getElementById("codeError");
const exampleSelect = document.getElementById("exampleSelect");
const runBtn = document.getElementById("runBtn");
const codeColors = document.getElementById("codeColors");

const previewCanvas = document.getElementById("previewCanvas");
const previewCtx = previewCanvas.getContext("2d");
const poseButtons = Array.from(document.querySelectorAll("[data-pose]"));

const newBtn = document.getElementById("newBtn");
const saveBtn = document.getElementById("saveBtn");
const applyBtn = document.getElementById("applyBtn");
const toastElement = document.getElementById("toast");

const CELL_SIZE = skinCanvas.width / SKIN_SIZE;
const MAX_UNDO = 60;

function cssVar(name, fallback) {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
}

const THEME = {
  bg: cssVar("--bg", "#fff8d7"),
  surface: cssVar("--surface", "#ffffff"),
  surfaceWarm: cssVar("--surface-warm", "#ffef9f"),
  success: cssVar("--success", "#2e9d57"),
  border: cssVar("--border", "#eadfba"),
  borderSoft: cssVar("--border-soft", "#f5eccd")
};

// ---------- Состояние ----------

let grid = [];
let currentId = null;
let currentMode = "paint";
let currentCode = "";
let dirty = false;

let selectedColor = "b";
let tool = "brush";
let mirror = false;
let drawing = false;
let strokeBefore = null;
let strokeErase = false;
let lastCell = null;

let undoStack = [];
let redoStack = [];
let codeDirty = false;
let codeBusy = false;
let saveBusy = false;
let previewPose = "idle";
let toastTimer = null;

// ---------- Вспомогательное ----------

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function rowsToGrid(rows) {
  return normalizeSkinRows(rows).map(row => row.split(""));
}

function gridToRows() {
  return grid.map(row => row.join(""));
}

function pushUndoSnapshot(rows) {
  undoStack.push(rows);

  if (undoStack.length > MAX_UNDO) {
    undoStack.shift();
  }

  redoStack = [];
  updateUndoButtons();
}

function updateUndoButtons() {
  undoBtn.disabled = undoStack.length === 0;
  redoBtn.disabled = redoStack.length === 0;
}

function showToast(message, type) {
  toastElement.textContent = message;
  toastElement.className = "toast visible";

  if (type) {
    toastElement.classList.add(type);
  }

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastElement.classList.remove("visible");
  }, 3200);
}

function markDirty() {
  dirty = true;
}

// ---------- Палитра и инструменты ----------

function renderPalette() {
  paletteElement.innerHTML = "";

  for (const color of SKIN_COLORS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "color-button";
    button.dataset.color = color.key;
    button.title = `${color.name} — ${color.constant}`;
    button.setAttribute("aria-label", `Цвет: ${color.name}`);

    const dot = document.createElement("span");
    dot.className = "color-dot";
    dot.style.background = color.hex;

    const name = document.createElement("span");
    name.className = "color-name";
    name.textContent = color.name;

    button.append(dot, name);
    button.addEventListener("click", () => selectColor(color.key));
    paletteElement.appendChild(button);
  }

  syncPaletteActive();
}

function syncPaletteActive() {
  for (const button of paletteElement.querySelectorAll(".color-button")) {
    button.classList.toggle("active", button.dataset.color === selectedColor);
  }
}

function selectColor(key) {
  if (!SKIN_COLOR_BY_KEY[key]) {
    return;
  }

  selectedColor = key;
  syncPaletteActive();

  if (tool === "erase") {
    setTool("brush");
  }
}

function setTool(next) {
  tool = next;
  brushTool.classList.toggle("active", tool === "brush");
  eraseTool.classList.toggle("active", tool === "erase");
  fillTool.classList.toggle("active", tool === "fill");
}

function setTab(mode) {
  currentMode = mode === "code" ? "code" : "paint";
  paintTab.classList.toggle("active", currentMode === "paint");
  codeTab.classList.toggle("active", currentMode === "code");
  paintPane.hidden = currentMode !== "paint";
  codePane.hidden = currentMode !== "code";
  paintTools.hidden = currentMode !== "paint";
  codeError.textContent = "";

  if (currentMode === "code" && !codeInput.value && currentCode) {
    codeInput.value = currentCode;
  }
}

// ---------- Рисование сетки ----------

function drawGrid() {
  const width = skinCanvas.width;
  const height = skinCanvas.height;
  const cell = width / SKIN_SIZE;

  gridCtx.clearRect(0, 0, width, height);

  for (let y = 0; y < SKIN_SIZE; y++) {
    for (let x = 0; x < SKIN_SIZE; x++) {
      const check = (x + y) % 2 === 0 ? THEME.surface : THEME.borderSoft;
      gridCtx.fillStyle = check;
      gridCtx.fillRect(x * cell, y * cell, cell, cell);
    }
  }

  for (let y = 0; y < SKIN_SIZE; y++) {
    for (let x = 0; x < SKIN_SIZE; x++) {
      const color = SKIN_COLOR_BY_KEY[grid[y]?.[x]];

      if (!color) {
        continue;
      }

      gridCtx.fillStyle = color.hex;
      gridCtx.fillRect(x * cell, y * cell, cell, cell);
    }
  }

  gridCtx.strokeStyle = "rgba(29, 24, 54, 0.12)";
  gridCtx.lineWidth = 1;
  gridCtx.beginPath();

  for (let index = 1; index < SKIN_SIZE; index++) {
    const pos = Math.round(index * cell) + 0.5;
    gridCtx.moveTo(pos, 0);
    gridCtx.lineTo(pos, height);
    gridCtx.moveTo(0, pos);
    gridCtx.lineTo(width, pos);
  }

  gridCtx.stroke();
}

function cellFromEvent(event) {
  const rect = skinCanvas.getBoundingClientRect();

  if (rect.width <= 0 || rect.height <= 0) {
    return null;
  }

  const px = ((event.clientX - rect.left) * skinCanvas.width) / rect.width;
  const py = ((event.clientY - rect.top) * skinCanvas.height) / rect.height;
  const x = Math.floor(px / CELL_SIZE);
  const y = Math.floor(py / CELL_SIZE);

  if (x < 0 || y < 0 || x >= SKIN_SIZE || y >= SKIN_SIZE) {
    return null;
  }

  return { x, y };
}

function paintCell(x, y, colorKey) {
  if (x < 0 || y < 0 || x >= SKIN_SIZE || y >= SKIN_SIZE) {
    return false;
  }

  let changed = false;

  if (grid[y][x] !== colorKey) {
    grid[y][x] = colorKey;
    changed = true;
  }

  if (mirror) {
    const mirrorX = SKIN_SIZE - 1 - x;

    if (grid[y][mirrorX] !== colorKey) {
      grid[y][mirrorX] = colorKey;
      changed = true;
    }
  }

  return changed;
}

function paintLine(x0, y0, x1, y1, colorKey) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));

  if (steps === 0) {
    return paintCell(x0, y0, colorKey);
  }

  let changed = false;

  for (let index = 1; index <= steps; index++) {
    const x = Math.round(x0 + ((x1 - x0) * index) / steps);
    const y = Math.round(y0 + ((y1 - y0) * index) / steps);
    changed = paintCell(x, y, colorKey) || changed;
  }

  return changed;
}

function floodFill(startX, startY, colorKey) {
  const target = grid[startY]?.[startX];

  if (target === undefined || target === colorKey) {
    return false;
  }

  const stack = [[startX, startY]];

  while (stack.length > 0) {
    const [x, y] = stack.pop();

    if (x < 0 || y < 0 || x >= SKIN_SIZE || y >= SKIN_SIZE) {
      continue;
    }

    if (grid[y][x] !== target) {
      continue;
    }

    grid[y][x] = colorKey;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }

  return true;
}

function finishStroke() {
  if (!drawing) {
    return;
  }

  drawing = false;
  lastCell = null;

  if (strokeBefore && gridToRows().join("\n") !== strokeBefore.join("\n")) {
    pushUndoSnapshot(strokeBefore);
  }

  strokeBefore = null;
}

function onPointerDown(event) {
  if (currentMode !== "paint" || (event.button !== 0 && event.button !== 2)) {
    return;
  }

  const cell = cellFromEvent(event);

  if (!cell) {
    return;
  }

  event.preventDefault();

  if (tool === "fill" && event.button === 0) {
    const before = gridToRows();
    let changed = floodFill(cell.x, cell.y, selectedColor);

    if (mirror) {
      changed =
        floodFill(SKIN_SIZE - 1 - cell.x, cell.y, selectedColor) || changed;
    }

    if (changed) {
      pushUndoSnapshot(before);
      markDirty();
      drawGrid();
    }

    return;
  }

  const erase = event.button === 2 || tool === "erase";
  strokeBefore = gridToRows();
  strokeErase = erase;
  drawing = true;
  lastCell = cell;

  const changed = paintCell(cell.x, cell.y, erase ? "." : selectedColor);

  if (changed) {
    markDirty();
    drawGrid();
  }

  try {
    skinCanvas.setPointerCapture(event.pointerId);
  } catch {
    // Синтетические события могут не иметь pointerId — не страшно.
  }
}

function onPointerMove(event) {
  if (!drawing) {
    return;
  }

  const cell = cellFromEvent(event);

  if (!cell) {
    return;
  }

  if (lastCell && lastCell.x === cell.x && lastCell.y === cell.y) {
    return;
  }

  const colorKey = strokeErase ? "." : selectedColor;
  const from = lastCell;
  const changed = from
    ? paintLine(from.x, from.y, cell.x, cell.y, colorKey)
    : paintCell(cell.x, cell.y, colorKey);

  lastCell = cell;

  if (changed) {
    markDirty();
    drawGrid();
  }
}

function onPointerUp() {
  finishStroke();
}

// ---------- Отмена и возврат ----------

function undo() {
  if (undoStack.length === 0) {
    return;
  }

  redoStack.push(gridToRows());
  grid = rowsToGrid(undoStack.pop());
  markDirty();
  setTab("paint");
  drawGrid();
  updateUndoButtons();
}

function redo() {
  if (redoStack.length === 0) {
    return;
  }

  undoStack.push(gridToRows());
  grid = rowsToGrid(redoStack.pop());
  markDirty();
  setTab("paint");
  drawGrid();
  updateUndoButtons();
}

// ---------- Список скинов ----------

function makeSkinItem({ id, name, active, editing, isOriginal }) {
  const row = document.createElement("div");
  row.className = "skin-item";
  row.classList.toggle("active", active);
  row.classList.toggle("editing", editing);

  const openBtn = document.createElement("button");
  openBtn.type = "button";
  openBtn.className = "skin-open";
  openBtn.textContent = name;

  if (isOriginal) {
    openBtn.disabled = true;
    openBtn.title = "Стандартный герой из игры";
  } else {
    openBtn.title = "Открыть скин для редактирования";
    openBtn.addEventListener("click", () => loadSkin(id));
  }

  const useBtn = document.createElement("button");
  useBtn.type = "button";
  useBtn.className = "skin-use";
  useBtn.classList.toggle("active", active);
  useBtn.textContent = active ? "В игре" : "В игру";
  useBtn.title = active ? "Этот скин уже в игре" : "Сделать скин активным";
  useBtn.disabled = active;

  if (!active) {
    useBtn.addEventListener("click", () => activateSkin(id, name));
  }

  row.append(openBtn, useBtn);
  return row;
}

function renderSkinList() {
  const skins = getSkins();
  const activeId = getActiveSkinId();
  skinListElement.innerHTML = "";

  skinListElement.appendChild(
    makeSkinItem({
      id: ORIGINAL_SKIN_ID,
      name: "Оригинальный герой",
      active: activeId === ORIGINAL_SKIN_ID,
      editing: false,
      isOriginal: true
    })
  );

  for (const skin of skins) {
    skinListElement.appendChild(
      makeSkinItem({
        id: skin.id,
        name: skin.name,
        active: activeId === skin.id,
        editing: skin.id === currentId,
        isOriginal: false
      })
    );
  }

  if (activeId === ORIGINAL_SKIN_ID) {
    activeInfo.textContent = "В игре сейчас: оригинальный герой.";
  } else {
    const activeSkin = skins.find(skin => skin.id === activeId);
    activeInfo.textContent = `В игре сейчас: «${activeSkin?.name || "мой скин"}».`;
  }

  deleteBtn.disabled = !currentId;
}

function activateSkin(id, name) {
  if (!setActiveSkinId(id)) {
    showToast("Не удалось выбрать скин.", "error");
    return;
  }

  renderSkinList();
  showToast(
    id === ORIGINAL_SKIN_ID
      ? "Вернули оригинального героя."
      : `Скин «${name || "Мой герой"}» теперь в игре.`,
    "success"
  );
}

// ---------- Загрузка, создание, сохранение ----------

function loadSkin(id) {
  if (dirty && !confirm("Несохранённые изменения будут потеряны. Открыть скин?")) {
    return;
  }

  const skin = getSkin(id);

  if (!skin) {
    showToast("Скин не найден.", "error");
    renderSkinList();
    return;
  }

  currentId = skin.id;
  currentMode = skin.mode;
  currentCode = skin.code || "";
  grid = rowsToGrid(skin.pixels);
  skinNameInput.value = skin.name;
  codeInput.value = currentCode;
  codeDirty = false;
  codeError.textContent = "";
  undoStack = [];
  redoStack = [];
  dirty = false;
  setTab(currentMode);
  drawGrid();
  updateUndoButtons();
  renderSkinList();
}

function newSkin() {
  if (dirty && !confirm("Несохранённые изменения будут потеряны. Создать новый скин?")) {
    return;
  }

  const blank = createEmptySkin("Мой герой");
  currentId = null;
  currentMode = "paint";
  currentCode = "";
  grid = rowsToGrid(blank.pixels);
  skinNameInput.value = "";
  codeInput.value = "";
  codeDirty = false;
  codeError.textContent = "";
  undoStack = [];
  redoStack = [];
  dirty = false;
  setTab("paint");
  drawGrid();
  updateUndoButtons();
  renderSkinList();
  showToast("Новый скин создан. Нарисуй героя или выбери шаблон.");
}

function applyTemplate(templateId) {
  const rows = SKIN_TEMPLATE_ROWS[templateId];

  if (!rows) {
    return;
  }

  const before = gridToRows();
  pushUndoSnapshot(before);
  grid = rowsToGrid(rows);
  codeInput.value = "";
  currentCode = "";
  codeDirty = false;
  markDirty();
  setTab("paint");
  drawGrid();
  showToast(
    templateId === "empty" ? "Сетка очищена." : "Шаблон применён.",
    "success"
  );
}

async function runCode({ silent = false } = {}) {
  if (codeBusy) {
    return false;
  }

  codeBusy = true;
  runBtn.disabled = true;
  codeError.textContent = "";

  try {
    const result = await runSkinCode(codeInput.value);

    if (!result || !result.ok) {
      const message = result?.error || "Не удалось выполнить код";
      codeError.textContent = "Ошибка: " + message;

      if (!silent) {
        showToast("Код не сработал — смотри ошибку под редактором.", "error");
      }

      return false;
    }

    const before = gridToRows();
    const nextRows = normalizeSkinRows(result.rows);

    if (nextRows.join("\n") !== before.join("\n")) {
      pushUndoSnapshot(before);
    }

    grid = rowsToGrid(nextRows);
    currentCode = codeInput.value;
    codeDirty = false;
    markDirty();
    drawGrid();
    updateUndoButtons();

    if (!silent) {
      showToast("Код выполнен — рисунок обновлён.", "success");
    }

    return true;
  } finally {
    codeBusy = false;
    runBtn.disabled = false;
  }
}

async function prepareForSave() {
  if (currentMode === "code" && codeDirty) {
    const ok = await runCode({ silent: true });

    if (!ok) {
      showToast("Сначала исправь ошибку в коде.", "error");
      return false;
    }
  }

  return true;
}

async function saveCurrent(activate = false) {
  if (saveBusy) {
    return null;
  }

  saveBusy = true;

  try {
    if (!(await prepareForSave())) {
      return null;
    }

    const name = skinNameInput.value.trim() || "Мой герой";
    const saved = saveSkin({
      id: currentId || undefined,
      name,
      mode:
        currentMode === "code" && codeInput.value.trim() ? "code" : "paint",
      pixels: gridToRows(),
      code: codeInput.value,
      updatedAt: Date.now()
    });

    if (!saved) {
      showToast(
        "Не удалось сохранить скин: возможно, уже 30 скинов или переполнено хранилище.",
        "error"
      );
      return null;
    }

    currentId = saved.id;

    if (currentMode !== saved.mode) {
      setTab(saved.mode);
    }

    currentMode = saved.mode;
    currentCode = saved.code;
    skinNameInput.value = saved.name;
    dirty = false;
    deleteBtn.disabled = false;

    if (activate) {
      setActiveSkinId(saved.id);
      showToast(`Скин «${saved.name}» теперь в игре.`, "success");
    } else {
      showToast(`Скин «${saved.name}» сохранён.`, "success");
    }

    renderSkinList();
    return saved;
  } finally {
    saveBusy = false;
  }
}

function deleteCurrentSkin() {
  if (!currentId) {
    return;
  }

  const skin = getSkin(currentId);

  if (!skin) {
    currentId = null;
    deleteBtn.disabled = true;
    renderSkinList();
    return;
  }

  if (!confirm(`Удалить скин «${skin.name}»?`)) {
    return;
  }

  deleteSkin(currentId);
  currentId = null;
  dirty = false;
  deleteBtn.disabled = true;
  renderSkinList();
  showToast("Скин удалён. Рисунок остался на экране — сохрани его как новый, если хочешь.");
}

// ---------- Предпросмотр ----------

function drawSkinCells(target, x, y, size) {
  const cell = size / SKIN_SIZE;

  for (let row = 0; row < SKIN_SIZE; row++) {
    for (let col = 0; col < SKIN_SIZE; col++) {
      const color = SKIN_COLOR_BY_KEY[grid[row]?.[col]];

      if (!color) {
        continue;
      }

      target.fillStyle = color.hex;
      target.fillRect(x + col * cell, y + row * cell, cell, cell);
    }
  }
}

function drawPreview() {
  const ctx = previewCtx;
  const width = previewCanvas.width;
  const height = previewCanvas.height;
  const reduced = prefersReducedMotion();
  const now = reduced ? 0 : performance.now();

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);

  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, THEME.surfaceWarm);
  sky.addColorStop(1, THEME.bg);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.beginPath();
  ctx.arc(232, 66, 36, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
  ctx.beginPath();
  ctx.arc(74, 88, 22, 0, Math.PI * 2);
  ctx.arc(100, 82, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = THEME.success;
  ctx.fillRect(0, height - 58, width, 8);
  ctx.fillStyle = THEME.surfaceWarm;
  ctx.fillRect(0, height - 50, width, 50);

  ctx.fillStyle = "rgba(29, 24, 54, 0.18)";
  ctx.beginPath();
  ctx.ellipse(150, height - 50, 48, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  let offsetY = 0;
  let scaleX;
  let scaleY;
  let rotation = 0;

  if (previewPose === "run") {
    const bob = Math.sin(now / 110);
    offsetY = -Math.abs(bob) * 5;
    rotation = Math.sin(now / 110) * 0.07;
    scaleY = 1 - Math.abs(bob) * 0.04;
    scaleX = 1 + Math.abs(bob) * 0.03;
  } else if (previewPose === "glide") {
    offsetY = -14 + Math.sin(now / 400) * 5;
    rotation = Math.sin(now / 260) * 0.08;
    scaleX = 1.06;
    scaleY = 0.94;
  } else {
    const breathe = Math.sin(now / 600);
    scaleY = 1 + breathe * 0.02;
    scaleX = 1 - breathe * 0.01;
  }

  const unit = 3.6; // 40 игровых пикселей → 144 пикселя предпросмотра

  ctx.save();
  ctx.translate(150, height - 50 - 72 + offsetY);
  ctx.rotate(rotation);
  ctx.scale(scaleX * unit, scaleY * unit);

  if (previewPose === "glide") {
    ctx.fillStyle = "rgba(255, 240, 200, 0.82)";
    ctx.strokeStyle = "rgba(122, 86, 52, 0.85)";
    ctx.lineWidth = 0.7;

    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 8, -4);
      ctx.quadraticCurveTo(side * 28.8, -16, side * 24, 6);
      ctx.quadraticCurveTo(side * 14.4, 2, side * 8, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  drawSkinCells(ctx, -20, -20, 40);
  ctx.restore();
}

function previewLoop() {
  drawPreview();
  requestAnimationFrame(previewLoop);
}

// ---------- События ----------

function initExampleSelect() {
  exampleSelect.innerHTML = "";

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Выбери пример…";
  exampleSelect.appendChild(placeholder);

  for (const example of SKIN_CODE_EXAMPLES) {
    const option = document.createElement("option");
    option.value = example.id;
    option.textContent = example.label;
    exampleSelect.appendChild(option);
  }
}

function initTemplates() {
  templateList.innerHTML = "";

  for (const template of SKIN_TEMPLATES) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "template-btn";
    button.textContent = template.label;
    button.addEventListener("click", () => {
      if (
        dirty &&
        !confirm("Шаблон заменит текущий рисунок. Продолжить?")
      ) {
        return;
      }

      applyTemplate(template.id);
    });
    templateList.appendChild(button);
  }
}

function initEvents() {
  paintTab.addEventListener("click", () => setTab("paint"));
  codeTab.addEventListener("click", () => setTab("code"));

  brushTool.addEventListener("click", () => setTool("brush"));
  eraseTool.addEventListener("click", () => setTool("erase"));
  fillTool.addEventListener("click", () => setTool("fill"));

  mirrorToggle.addEventListener("change", () => {
    mirror = mirrorToggle.checked;
  });

  undoBtn.addEventListener("click", undo);
  redoBtn.addEventListener("click", redo);

  skinCanvas.addEventListener("pointerdown", onPointerDown);
  skinCanvas.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
  skinCanvas.addEventListener("contextmenu", event => event.preventDefault());

  skinNameInput.addEventListener("input", markDirty);
  codeInput.addEventListener("input", () => {
    codeDirty = true;
    codeError.textContent = "";
    markDirty();
  });

  exampleSelect.addEventListener("change", () => {
    const example = SKIN_CODE_EXAMPLES.find(
      item => item.id === exampleSelect.value
    );

    if (!example) {
      return;
    }

    if (
      codeInput.value.trim() &&
      codeInput.value !== example.code &&
      !confirm("Заменить написанный код примером?")
    ) {
      exampleSelect.value = "";
      return;
    }

    codeInput.value = example.code;
    codeDirty = true;
    codeError.textContent = "";
    markDirty();
    setTab("code");
    exampleSelect.value = "";
  });

  runBtn.addEventListener("click", () => runCode());

  poseButtons.forEach(button => {
    button.addEventListener("click", () => {
      previewPose = button.dataset.pose || "idle";
      poseButtons.forEach(item =>
        item.classList.toggle("active", item === button)
      );
    });
  });

  newBtn.addEventListener("click", newSkin);
  saveBtn.addEventListener("click", () => saveCurrent(false));
  applyBtn.addEventListener("click", () => saveCurrent(true));
  deleteBtn.addEventListener("click", deleteCurrentSkin);

  window.addEventListener("keydown", event => {
    const tag = (event.target?.tagName || "").toLowerCase();
    const ctrl = event.ctrlKey || event.metaKey;

    if (ctrl && event.code === "KeyS") {
      event.preventDefault();
      saveCurrent(false);
      return;
    }

    if (currentMode !== "paint") {
      return;
    }

    if (tag === "input" || tag === "textarea" || tag === "select") {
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
    }
  });

  window.addEventListener("beforeunload", event => {
    if (!dirty) {
      return;
    }

    event.preventDefault();
    event.returnValue = "";
  });

  window.addEventListener("storage", () => {
    renderSkinList();
  });
}

// ---------- Запуск ----------

if (ensureAccountSession()) {
renderPalette();
initTemplates();
initExampleSelect();
initEvents();
codeColors.textContent = SKIN_COLORS.map(color => color.constant).join(", ");

const activeSkin = getActiveSkin();

if (activeSkin) {
  currentId = activeSkin.id;
  currentMode = activeSkin.mode;
  currentCode = activeSkin.code || "";
  grid = rowsToGrid(activeSkin.pixels);
  skinNameInput.value = activeSkin.name;
  codeInput.value = currentCode;
  setTab(currentMode);
} else {
  grid = rowsToGrid(createEmptySkin().pixels);
  setTab("paint");
}

drawGrid();
updateUndoButtons();
renderSkinList();
requestAnimationFrame(previewLoop);
}
