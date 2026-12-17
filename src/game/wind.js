// Ветряной поток: поднимает игрока вверх в клетках &.
export function isInWind(rect, winds = []) {
  if (!rect || !Array.isArray(winds)) {
    return false;
  }

  return winds.some(
    wind =>
      rect.x < wind.x + wind.w &&
      rect.x + rect.w > wind.x &&
      rect.y < wind.y + wind.h &&
      rect.y + rect.h > wind.y
  );
}

export function stepWindVelocity(vy, settings) {
  const lift = settings.windLift ?? 0.4;
  const maxFall = settings.windMaxFall ?? 2.2;
  const maxUp = settings.windMaxUp ?? -2.6;
  const next = Math.min(vy, maxFall) - lift;

  return Math.max(maxUp, next);
}
