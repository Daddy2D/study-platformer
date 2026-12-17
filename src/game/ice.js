// Скользкий лёд: твёрдые клетки с флагом slippery.
export function isOnIce(rect, solids = []) {
  if (!rect || !Array.isArray(solids)) {
    return false;
  }

  const bottom = rect.y + rect.h;

  return solids.some(
    solid =>
      solid.slippery === true &&
      rect.x + rect.w > solid.x + 2 &&
      rect.x < solid.x + solid.w - 2 &&
      Math.abs(bottom - solid.y) <= 6
  );
}

export function stepHorizontalFriction(vx, onIce, settings) {
  const friction = onIce
    ? settings.iceFriction ?? 0.985
    : settings.playerFriction;

  return vx * friction;
}
