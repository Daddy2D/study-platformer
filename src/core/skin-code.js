// ============================================
// КОД-РЕЖИМ СКИНОВ
// ============================================
// Ребёнок пишет настоящий JS, но он выполняется в отдельном Worker
// с таймаутом — страница и игра не зависают от бесконечного цикла.
// Скины локальные, чужие файлы в игру не импортируются.

import { SKIN_COLORS } from "./skins.js";

export const SKIN_CODE_COLORS = Object.fromEntries(
  SKIN_COLORS.map(color => [color.constant, color.key])
);

export const SKIN_WORKER_SOURCE = String.raw`
self.onmessage = function (event) {
  var data = event.data || {};
  var code = String(data.code || "");
  var colors = data.colors || {};
  var SIZE = 16;
  var rows = [];

  for (var y = 0; y < SIZE; y++) {
    rows.push(new Array(SIZE).fill("."));
  }

  var palette = new Set(Object.values(colors));

  function requireColor(color) {
    if (typeof color === "string" && palette.has(color)) {
      return color;
    }
    throw new Error("Неизвестный цвет: " + String(color));
  }

  function put(x, y, key) {
    if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) {
      rows[y][x] = key;
    }
  }

  function pixel(x, y, color) {
    var key = requireColor(color);
    put(Math.round(Number(x)), Math.round(Number(y)), key);
  }

  function rect(x, y, w, h, color) {
    var key = requireColor(color);
    var left = Math.round(Number(x));
    var top = Math.round(Number(y));
    var width = Math.round(Number(w));
    var height = Math.round(Number(h));

    for (var iy = top; iy < top + height; iy++) {
      for (var ix = left; ix < left + width; ix++) {
        put(ix, iy, key);
      }
    }
  }

  function fill(color) {
    var key = requireColor(color);

    for (var y = 0; y < SIZE; y++) {
      for (var x = 0; x < SIZE; x++) {
        rows[y][x] = key;
      }
    }
  }

  function circle(cx, cy, r, color) {
    var key = requireColor(color);
    var centerX = Number(cx);
    var centerY = Number(cy);
    var radius = Math.max(0, Number(r));
    var minX = Math.max(0, Math.floor(centerX - radius));
    var maxX = Math.min(SIZE - 1, Math.ceil(centerX + radius));
    var minY = Math.max(0, Math.floor(centerY - radius));
    var maxY = Math.min(SIZE - 1, Math.ceil(centerY + radius));

    for (var y = minY; y <= maxY; y++) {
      for (var x = minX; x <= maxX; x++) {
        var dx = x - centerX;
        var dy = y - centerY;

        if (dx * dx + dy * dy <= radius * radius + 0.3) {
          put(x, y, key);
        }
      }
    }
  }

  function line(x1, y1, x2, y2, color) {
    var key = requireColor(color);
    var startX = Math.round(Number(x1));
    var startY = Math.round(Number(y1));
    var endX = Math.round(Number(x2));
    var endY = Math.round(Number(y2));
    var dx = Math.abs(endX - startX);
    var dy = Math.abs(endY - startY);
    var sx = startX < endX ? 1 : -1;
    var sy = startY < endY ? 1 : -1;
    var err = dx - dy;

    while (true) {
      put(startX, startY, key);

      if (startX === endX && startY === endY) {
        break;
      }

      var e2 = 2 * err;

      if (e2 > -dy) {
        err -= dy;
        startX += sx;
      }

      if (e2 < dx) {
        err += dx;
        startY += sy;
      }
    }
  }

  try {
    var colorNames = Object.keys(colors);
    var colorValues = Object.values(colors);
    var blocked = [
      "fetch",
      "XMLHttpRequest",
      "WebSocket",
      "EventSource",
      "importScripts",
      "indexedDB",
      "caches",
      "postMessage",
      "close",
      "navigator",
      "location",
      "self",
      "globalThis",
      "Function",
      "setTimeout",
      "setInterval",
      "clearTimeout",
      "clearInterval",
      "requestAnimationFrame"
    ];
    var paramNames = colorNames.concat(
      ["pixel", "rect", "fill", "circle", "line"],
      blocked
    );
    var paramValues = colorValues.concat(
      [pixel, rect, fill, circle, line],
      blocked.map(function () { return undefined; })
    );
    var run = new Function(
      ...paramNames,
      '"use strict";\n' + code + '\n'
    );

    run(...paramValues);
    self.postMessage({
      ok: true,
      rows: rows.map(function (row) { return row.join(""); })
    });
  } catch (error) {
    self.postMessage({
      ok: false,
      error: error && error.message ? error.message : String(error)
    });
  }
};
`;

export const SKIN_CODE_EXAMPLES = [
  {
    id: "hero",
    label: "Классический герой",
    code: `// Плащ и голова
rect(5, 6, 6, 7, СИНИЙ);
rect(4, 8, 8, 4, СИНИЙ);
rect(5, 4, 6, 5, КОЖА);
// Глаза
pixel(6, 6, ТЁМНЫЙ);
pixel(9, 6, ТЁМНЫЙ);
// Шапка и шарф
rect(5, 3, 6, 1, НЕБО);
rect(4, 8, 8, 1, ЗОЛОТО);
// Ноги
for (let i = 0; i < 2; i++) {
  rect(5 + i * 4, 13, 2, 2, ТЁМНЫЙ);
}`
  },
  {
    id: "robot",
    label: "Робот",
    code: `// Корпус и голова
rect(4, 5, 8, 8, СЕРЫЙ);
rect(5, 6, 6, 4, БЕЛЫЙ);
// Глаза
rect(6, 7, 1, 1, КРАСНЫЙ);
rect(9, 7, 1, 1, КРАСНЫЙ);
// Антенна
rect(7, 2, 2, 3, ТЁМНЫЙ);
pixel(7, 1, КРАСНЫЙ);
pixel(8, 1, КРАСНЫЙ);
// Ноги
rect(4, 13, 3, 2, ТЁМНЫЙ);
rect(9, 13, 3, 2, ТЁМНЫЙ);`
  },
  {
    id: "cat",
    label: "Кот",
    code: `// Уши
rect(4, 3, 2, 2, ОРАНЖЕВЫЙ);
rect(10, 3, 2, 2, ОРАНЖЕВЫЙ);
// Голова
rect(4, 5, 8, 5, ОРАНЖЕВЫЙ);
// Глаза и нос
pixel(6, 7, ТЁМНЫЙ);
pixel(9, 7, ТЁМНЫЙ);
pixel(8, 9, КРАСНЫЙ);
// Тело и лапы
rect(5, 10, 6, 4, ОРАНЖЕВЫЙ);
rect(4, 14, 8, 1, ТЁМНЫЙ);
line(4, 11, 1, 10, ОРАНЖЕВЫЙ);
line(11, 11, 14, 10, ОРАНЖЕВЫЙ);`
  }
];

export function runSkinCode(code, timeoutMs = 1500) {
  return new Promise(resolve => {
    if (
      typeof Worker === "undefined" ||
      typeof Blob === "undefined" ||
      typeof URL === "undefined" ||
      typeof URL.createObjectURL !== "function"
    ) {
      resolve({ ok: false, error: "Браузер не умеет запускать код в Worker" });
      return;
    }

    let worker = null;
    let url = null;
    let timer = null;
    let done = false;

    const finish = result => {
      if (done) {
        return;
      }

      done = true;
      clearTimeout(timer);

      if (worker) {
        worker.terminate();
      }

      if (url) {
        URL.revokeObjectURL(url);
      }

      resolve(result);
    };

    try {
      const blob = new Blob([SKIN_WORKER_SOURCE], {
        type: "text/javascript"
      });
      url = URL.createObjectURL(blob);
      worker = new Worker(url);
    } catch (error) {
      finish({
        ok: false,
        error: "Не удалось запустить код: " + (error?.message || error)
      });
      return;
    }

    timer = setTimeout(() => {
      finish({
        ok: false,
        error: "Программа выполняется слишком долго — проверь цикл"
      });
    }, timeoutMs);

    worker.onmessage = event => {
      const data = event.data || {};

      if (data.ok) {
        finish({ ok: true, rows: data.rows });
      } else {
        finish({ ok: false, error: data.error || "Ошибка в коде" });
      }
    };

    worker.onerror = event => {
      finish({
        ok: false,
        error: "Ошибка в коде: " + (event.message || "не удалось выполнить")
      });
    };

    worker.postMessage({
      code: String(code ?? ""),
      colors: SKIN_CODE_COLORS
    });
  });
}
