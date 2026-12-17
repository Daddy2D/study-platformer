// ============================================
// КИСЛОРОД ПОД ВОДОЙ
// ============================================
// Чистая логика без DOM: запас тратится, пока герой плывёт под водой,
// и восстанавливается на воздухе. Пузыри показывают остаток.

export function stepOxygen(
  oxygen,
  { inWater = false, swimming = false, max = 0 } = {}
) {
  if (!inWater || !swimming) {
    return Math.max(0, max);
  }

  return Math.max(0, oxygen - 1);
}

export function getBubbleCount(oxygen, max, bubbles = 10) {
  if (!(max > 0) || !(bubbles > 0)) {
    return 0;
  }

  const ratio = Math.max(0, Math.min(1, oxygen / max));

  return ratio <= 0 ? 0 : Math.ceil(ratio * bubbles);
}
