// ============================================
// АВАТАР ПРОФИЛЯ
// ============================================
// Аватар — это текущий вид героя профиля: его активный скин
// или оригинальный player.svg, если скин не выбран.

import {
  SKIN_COLOR_BY_KEY,
  SKIN_SIZE,
  getActiveSkinForAccount
} from "../core/skins.js";

const ORIGINAL_PLAYER_SRC = "sprites/player.svg";
let originalHero = null;

function getOriginalHero() {
  if (!originalHero) {
    originalHero = new Image();
    originalHero.src = ORIGINAL_PLAYER_SRC;
  }

  return originalHero;
}

export function drawAccountAvatar(canvas, accountId) {
  if (!canvas || typeof document === "undefined") {
    return;
  }

  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;

  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;

  const skin = getActiveSkinForAccount(accountId);

  if (skin) {
    const cell = Math.floor((Math.min(width, height) * 0.8) / SKIN_SIZE);
    const size = cell * SKIN_SIZE;
    const offsetX = Math.floor((width - size) / 2);
    const offsetY = Math.floor((height - size) / 2);

    for (let y = 0; y < SKIN_SIZE; y++) {
      const row = skin.pixels[y] || "";

      for (let x = 0; x < SKIN_SIZE; x++) {
        const color = SKIN_COLOR_BY_KEY[row[x]];

        if (!color) {
          continue;
        }

        ctx.fillStyle = color.hex;
        ctx.fillRect(offsetX + x * cell, offsetY + y * cell, cell, cell);
      }
    }

    return;
  }

  const image = getOriginalHero();
  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    const size = Math.round(Math.min(width, height) * 0.84);
    const offset = Math.round((Math.min(width, height) - size) / 2);
    ctx.drawImage(image, offset, offset, size, size);
  };

  if (image.complete && image.naturalWidth > 0) {
    draw();
  } else {
    image.addEventListener("load", draw, { once: true });
    ctx.fillStyle = "#3aa6ff";
    ctx.fillRect(width * 0.28, height * 0.28, width * 0.44, height * 0.44);
  }
}
