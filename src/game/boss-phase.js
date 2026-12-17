// ============================================
// ФАЗЫ БОССА
// ============================================
// Чистая логика без DOM: сколько фаз у босса, когда включается
// следующая и какие параметры действуют в текущей фазе.

export function resolveBossPhase(boss, hp) {
  const maxPhase = boss.maxPhase || 2;

  if (boss.phase === 1 && hp <= boss.phase2At) {
    return 2;
  }

  if (
    boss.phase === 2 &&
    maxPhase >= 3 &&
    Number.isFinite(boss.phase3At) &&
    hp <= boss.phase3At
  ) {
    return 3;
  }

  return boss.phase;
}

export function getBossPhaseStats(boss) {
  const phase = boss.phase || 1;

  if (phase >= 3) {
    return {
      speed: boss.speedPhase3 ?? boss.speedPhase2,
      jumpCooldown: boss.jumpCooldown3 ?? boss.jumpCooldown2,
      shootCooldown: boss.shootCooldown3 ?? boss.shootCooldown2,
      bulletCount: boss.bulletCount3 ?? boss.bulletCount2,
      bulletSpread: boss.bulletSpread3 ?? boss.bulletSpread2,
      bulletSpeed: boss.bulletSpeed3 ?? boss.bulletSpeed2
    };
  }

  if (phase === 2) {
    return {
      speed: boss.speedPhase2,
      jumpCooldown: boss.jumpCooldown2,
      shootCooldown: boss.shootCooldown2,
      bulletCount: boss.bulletCount2,
      bulletSpread: boss.bulletSpread2,
      bulletSpeed: boss.bulletSpeed2
    };
  }

  return {
    speed: boss.speedPhase1,
    jumpCooldown: boss.jumpCooldown1,
    shootCooldown: boss.shootCooldown1,
    bulletCount: boss.bulletCount1,
    bulletSpread: boss.bulletSpread1,
    bulletSpeed: boss.bulletSpeed1
  };
}
