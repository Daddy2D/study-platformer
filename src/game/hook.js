// ============================================
// КРЮК И ЯКОРЯ
// ============================================
// Node-безопасная логика: поиск ближайшего якоря в радиусе
// и шаг подтягивания игрока к точке якоря.

export function findNearbyAnchor(rect, anchors = [], range = 0) {
  if (!rect || !Array.isArray(anchors) || !(range > 0)) {
    return null;
  }

  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  let best = null;
  let bestDistance = Infinity;

  for (const anchor of anchors) {
    if (!anchor) {
      continue;
    }

    const ax = anchor.x + anchor.w / 2;
    const ay = anchor.y + anchor.h / 2;
    const distance = Math.hypot(ax - cx, ay - cy);

    if (distance <= range && distance < bestDistance) {
      best = anchor;
      bestDistance = distance;
    }
  }

  return best;
}

export function stepHookPull(rect, target, speed) {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const dx = target.x - cx;
  const dy = target.y - cy;
  const distance = Math.hypot(dx, dy);

  if (distance <= speed + 4) {
    return {
      x: target.x - rect.w / 2,
      y: target.y - rect.h / 2,
      arrived: true
    };
  }

  const step = Math.min(speed, distance);

  return {
    x: rect.x + (dx / distance) * step,
    y: rect.y + (dy / distance) * step,
    arrived: false
  };
}
