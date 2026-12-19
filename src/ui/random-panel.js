// ============================================
// ПАНЕЛЬ СЛУЧАЙНОГО ЛАБИРИНТА
// ============================================
// HTML-модалка над главным меню: сид, размер, сложность и биом.

import { state } from "../core/state.js";
import { createRandomSeed } from "../game/random-labyrinth.js";

const panel = document.getElementById("randomPanel");
const form = document.getElementById("randomForm");
const seedInput = document.getElementById("randomSeed");
const sizeSelect = document.getElementById("randomSize");
const complexitySelect = document.getElementById("randomComplexity");
const biomeSelect = document.getElementById("randomBiome");
const diceButton = document.getElementById("randomDice");
const cancelButton = document.getElementById("randomCancel");

let playHandler = null;
let open = false;

function closePanel() {
  if (!panel) {
    return;
  }

  panel.hidden = true;
  open = false;
  state.modalOpen = false;
}

export function openRandomPanel(onPlay) {
  if (!panel) {
    return;
  }

  playHandler = onPlay;
  open = true;
  panel.hidden = false;
  state.modalOpen = true;

  if (seedInput) {
    seedInput.focus();
    seedInput.select();
  }
}

form?.addEventListener("submit", event => {
  event.preventDefault();

  const rawSeed = seedInput?.value.trim() || "";
  const seed =
    rawSeed === "" ? undefined : Math.min(999999999, Math.max(1, Math.trunc(Number(rawSeed))));
  const options = {
    seed: Number.isFinite(seed) ? seed : undefined,
    size: sizeSelect?.value || "auto",
    complexity: complexitySelect?.value || "auto",
    biome: biomeSelect?.value || "auto"
  };
  const handler = playHandler;

  closePanel();
  handler?.(options);
});

diceButton?.addEventListener("click", () => {
  if (seedInput) {
    seedInput.value = String(createRandomSeed());
    seedInput.focus();
  }
});

cancelButton?.addEventListener("click", closePanel);

panel?.addEventListener("click", event => {
  if (event.target === panel) {
    closePanel();
  }
});

window.addEventListener("keydown", event => {
  if (open && event.key === "Escape") {
    event.preventDefault();
    closePanel();
  }
});
