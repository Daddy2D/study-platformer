// ============================================
// ПЛАНЕР
// ============================================
// Чистая логика планирования: без крыльев, на земле, при подъёме,
// в воде и на лестнице планер не работает.

export function shouldGlide({
  hasGlide = false,
  onGround = false,
  vy = 0,
  jumpHeld = false,
  swimming = false,
  climbing = false
} = {}) {
  return Boolean(
    hasGlide &&
      jumpHeld &&
      !onGround &&
      !swimming &&
      !climbing &&
      vy > 0
  );
}

export function stepGlideVelocity(vy, maxFall = 2.2) {
  return vy > maxFall ? maxFall : vy;
}
