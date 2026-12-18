import { TILE, SETTINGS } from "../core/settings.js";
import { state } from "../core/state.js";
import { playSound } from "../core/sound.js";
import {
  addScreenShake,
  spawnBossDefeatBurst,
  spawnBossHitBurst,
  spawnBossPhaseBurst,
  spawnMuzzleFlash
} from "../core/effects.js";
import { intersects, forSolidRects } from "./collision.js";
import { player, hurtPlayer } from "./player.js";
import { getBossPhaseStats, resolveBossPhase } from "./boss-phase.js";
import { buildBossPhaseRing, buildBossVolley } from "./boss-patterns.js";

// ============================================
// БОСС
// ============================================
// Босс выдерживает три удара прыжком.
// После второго удара начинается вторая фаза:
// он двигается быстрее, чаще прыгает и стреляет веером.


export function createBoss(px, py, type, name) {
  const width = SETTINGS.bossWidth;
  const height = SETTINGS.bossHeight;
  const isSnow = type === "snow";
  const isSky = type === "sky";
  const isCastle = type === "castle";
  const isCaves = type === "caves";
  const isStorm = type === "storm";
  const isKing = type === "king";
  const hp = Math.max(
    1,
    SETTINGS.bossHealth +
      (isSnow || isSky || isStorm ? 1 : 0) +
      (isCastle ? 2 : 0) +
      (isKing ? 3 : 0)
  );
  const phase2At = isKing
    ? Math.max(1, hp - 2)
    : Math.min(hp, Math.max(1, SETTINGS.bossPhase2At));

  const boss = {
    x: px + (TILE - width) / 2,
    y: py + TILE - height,
    w: width,
    h: height,
    startX: px + (TILE - width) / 2,
    startY: py + TILE - height,
    prevX: px + (TILE - width) / 2,
    prevY: py + TILE - height,
    vx: 0,
    vy: 0,
    dir: -1,
    onGround: false,
    hp: hp,
    maxHp: hp,
    phase: 1,
    maxPhase: isKing ? 3 : 2,
    phase2At: phase2At,
    phase3At: isKing ? 2 : null,
    active: false,
    dead: false,
    type: isStorm
      ? "storm"
      : isSnow
        ? "snow"
        : isSky
          ? "sky"
          : isKing
            ? "king"
            : isCastle
              ? "castle"
              : isCaves
                ? "caves"
                : "default",
    title: name || (isStorm
      ? "ГРОЗОВОЙ СТРАЖ"
      : isSnow
      ? "ЛЕДЯНОЙ СТРАЖ"
      : isSky
        ? "НЕБЕСНЫЙ СТРАЖ"
        : isKing
          ? "КАМЕННЫЙ КОРОЛЬ"
          : isCastle
            ? "КАМЕННЫЙ СТРАЖ"
            : isCaves
              ? "ХРАНИТЕЛЬ ГЛУБИН"
              : "БОСС"),
    spriteName: isStorm
      ? "stormBoss"
      : isSnow
        ? "snowBoss"
        : isSky
          ? "skyBoss"
          : isKing
            ? "finalBoss"
            : isCastle
              ? "castleBoss"
              : isCaves
                ? "caveBoss"
                : "boss",
    color: isStorm
      ? "#8f86ff"
      : isSnow
        ? "#7fd8ff"
        : isSky
          ? "#ffd27f"
          : isKing
            ? "#e06a45"
            : isCastle
              ? "#b08a5a"
              : isCaves
                ? "#3fb8c9"
                : "#7b2ff7",
    speedPhase1:
      SETTINGS.bossSpeedPhase1 * (isSnow ? 1.15 : isStorm ? 1.1 : isSky ? 1.05 : isKing ? 1.02 : isCastle ? 0.95 : 1),
    speedPhase2:
      SETTINGS.bossSpeedPhase2 * (isSnow ? 1.15 : isStorm ? 1.1 : isSky ? 1.05 : isKing ? 1.05 : isCastle ? 0.95 : 1),
    shootCooldown1: Math.max(
      40,
      SETTINGS.bossShootCooldown1 - (isSnow ? 15 : isStorm ? 5 : isSky ? 5 : isKing ? 5 : isCastle ? 5 : 0)
    ),
    shootCooldown2: Math.max(
      30,
      SETTINGS.bossShootCooldown2 - (isSnow ? 10 : isStorm ? 5 : isSky ? 5 : isKing ? 8 : isCastle ? 5 : 0)
    ),
    bulletSpeed1:
      SETTINGS.bossBulletSpeed1 + (isSnow ? 0.4 : isStorm ? 0.25 : isSky ? 0.2 : isKing ? 0.25 : isCastle ? 0.2 : 0),
    bulletSpeed2:
      SETTINGS.bossBulletSpeed2 + (isSnow ? 0.4 : isStorm ? 0.25 : isSky ? 0.2 : isKing ? 0.3 : isCastle ? 0.2 : 0),
    bulletCount1: SETTINGS.bossBulletCount1,
    bulletCount2: SETTINGS.bossBulletCount2,
    bulletSpread1: (SETTINGS.bossBulletSpread1 * Math.PI) / 180,
    bulletSpread2: (SETTINGS.bossBulletSpread2 * Math.PI) / 180,
    bulletSize:
      SETTINGS.bossBulletWidth + (isSnow ? 2 : isStorm ? 1 : isSky ? 1 : isKing ? 3 : isCastle ? 4 : 0),
    jumpForce:
      SETTINGS.bossJumpForce * (isSnow ? 1.15 : isStorm ? 1.1 : isSky ? 1.1 : isKing ? 1.2 : isCastle ? 1.2 : 1),
    jumpCooldown1: Math.max(
      60,
      SETTINGS.bossJumpCooldown1 - (isSnow ? 20 : isStorm ? 10 : isSky ? 10 : isKing ? 15 : isCastle ? 10 : 0)
    ),
    jumpCooldown2: Math.max(
      40,
      SETTINGS.bossJumpCooldown2 - (isSnow ? 10 : isStorm ? 10 : isSky ? 10 : isKing ? 10 : isCastle ? 5 : 0)
    ),
    jumpTimer: Math.max(
      60,
      SETTINGS.bossJumpCooldown1 - (isSnow ? 20 : isSky ? 10 : isKing ? 15 : isCastle ? 10 : 0)
    ),
    shootTimer: Math.max(
      40,
      SETTINGS.bossShootCooldown1 - (isSnow ? 15 : isSky ? 5 : isKing ? 5 : isCastle ? 5 : 0)
    ),
    hurtTimer: 0,
    contactGrace: 0
  };

  if (isKing) {
    boss.speedPhase3 = boss.speedPhase2 * 1.15;
    boss.jumpCooldown3 = Math.max(30, boss.jumpCooldown2 - 15);
    boss.shootCooldown3 = Math.max(24, boss.shootCooldown2 - 12);
    boss.bulletCount3 = SETTINGS.bossBulletCount2 + 1;
    boss.bulletSpread3 = (SETTINGS.bossBulletSpread2 * Math.PI) / 180;
    boss.bulletSpeed3 = boss.bulletSpeed2 + 0.3;
  }

  return boss;
}

export function updateBoss() {
  if (!state.boss || state.boss.dead) {
    return false;
  }

  if (!state.boss.active) {
    const distance = Math.abs(
      player.x + player.w / 2 - (state.boss.x + state.boss.w / 2)
    );

    if (distance < SETTINGS.bossActivationRange) {
      state.boss.active = true;
      state.bossMessageTimer = SETTINGS.bossMessageTime;
      state.bossMessageText = `${state.boss.title} ПРОБУДИЛСЯ! ПРЫГАЙ НА ГОЛОВУ!`;
      playSound("bossroar");
    } else {
      return false;
    }
  }

  if (state.boss.hurtTimer > 0) {
    state.boss.hurtTimer -= 1;
  }

  if (state.boss.contactGrace > 0) {
    state.boss.contactGrace -= 1;
  }

  state.boss.prevX = state.boss.x;
  state.boss.prevY = state.boss.y;

  const stats = getBossPhaseStats(state.boss);
  const speed = stats.speed;

  const bossCenter = state.boss.x + state.boss.w / 2;
  const playerCenter = player.x + player.w / 2;

  if (playerCenter > bossCenter + 18) {
    state.boss.dir = 1;
  } else if (playerCenter < bossCenter - 18) {
    state.boss.dir = -1;
  }

  // Двигаемся к игроку, но не уходим далеко от места появления.
  state.boss.x += state.boss.dir * speed;

  forSolidRects(solid => {
    if (!intersects(state.boss, solid)) {
      return;
    }

    if (state.boss.dir > 0) {
      state.boss.x = solid.x - state.boss.w;
    } else {
      state.boss.x = solid.x + solid.w;
    }
  });

  const leftLimit = state.boss.startX - SETTINGS.bossPatrolRange;
  const rightLimit = state.boss.startX + SETTINGS.bossPatrolRange;

  if (state.boss.x < leftLimit) {
    state.boss.x = leftLimit;
  }

  if (state.boss.x > rightLimit) {
    state.boss.x = rightLimit;
  }

  // Гравитация и прыжки
  state.boss.vy += SETTINGS.gravity;
  state.boss.y += state.boss.vy;
  state.boss.onGround = false;

  forSolidRects(solid => {
    if (!intersects(state.boss, solid)) {
      return;
    }

    if (state.boss.vy > 0) {
      state.boss.y = solid.y - state.boss.h;
      state.boss.vy = 0;
      state.boss.onGround = true;
    } else if (state.boss.vy < 0) {
      state.boss.y = solid.y + solid.h;
      state.boss.vy = 0;
    }
  });

  state.boss.jumpTimer -= 1;

  if (state.boss.onGround && state.boss.jumpTimer <= 0) {
    state.boss.vy = state.boss.jumpForce;

    state.boss.jumpTimer = stats.jumpCooldown;
  }

  // Стрельба по игроку
  state.boss.shootTimer -= 1;

  if (state.boss.shootTimer <= 0) {
    shootBossBullets();
    state.boss.shootTimer = stats.shootCooldown;
  }

  if (!intersects(player, state.boss)) {
    return false;
  }

  if (state.boss.contactGrace > 0) {
    return false;
  }

  // Прыжок на голову босса — единственный способ нанести урон.
  // Проверяем и текущее, и предыдущее положение: босс мог прыгнуть
  // навстречу игроку и успеть сдвинуть свою верхнюю границу.
  const playerBottom = player.y + player.h;
  const previousPlayerBottom = player.prevY + player.h;
  const currentTopGap = playerBottom - state.boss.y;
  const previousTopGap = previousPlayerBottom - state.boss.prevY;

  const stomping =
    player.vy > 0 &&
    (
      currentTopGap < state.boss.h * 0.8 ||
      previousTopGap < 24
    );

  if (stomping) {
    damageBoss();
    return false;
  }

  // Если игрок ещё поднимается или задел верхнюю часть босса,
  // не отнимаем жизнь, а мягко отталкиваем его. Это прощает
  // неудачные попытки запрыгнуть на голову.
  const upperBody = playerBottom < state.boss.y + state.boss.h * 0.7;

  if (player.vy < 0 || upperBody) {
    const pushDir =
      player.x + player.w / 2 < state.boss.x + state.boss.w / 2 ? -1 : 1;

    player.x += pushDir * 8;
    player.vx = pushDir * 2.5;
    state.boss.contactGrace = 12;
    return false;
  }

  return hurtPlayer();
}

function spawnBossPhaseRing() {
  if (!state.boss) return;
  const size = state.boss.bulletSize;
  const cx = state.boss.x + state.boss.w / 2;
  const cy = state.boss.y + state.boss.h * 0.45;

  for (const shot of buildBossPhaseRing(state.boss)) {
    state.bullets.push({
      x: cx - size / 2,
      y: cy - size / 2,
      w: size,
      h: size,
      vx: shot.vx,
      vy: shot.vy,
      life: SETTINGS.bossBulletLife,
      boss: true,
      bossType: state.boss.type,
      dead: false
    });
  }
}

function shootBossBullets() {
  const startX = state.boss.x + state.boss.w / 2;
  const startY = state.boss.y + state.boss.h * 0.32;

  const dx = player.x + player.w / 2 - startX;
  const dy = player.y + player.h / 2 - startY;

  const volley = buildBossVolley(state.boss, dx, dy);

  for (const shot of volley) {
    const size = state.boss.bulletSize;

    state.bullets.push({
      x: startX - size / 2,
      y: startY - size / 2,
      w: size,
      h: size,
      vx: shot.vx,
      vy: shot.vy,
      life: SETTINGS.bossBulletLife,
      boss: true,
      bossType: state.boss.type,
      dead: false
    });
  }

  const muzzleColor =
    state.boss.type === "snow"
      ? "#7cc7ff"
      : state.boss.type === "sky"
        ? "#ffd27f"
        : state.boss.type === "king"
          ? "#e06a45"
          : state.boss.type === "castle"
            ? "#ffb35c"
        : state.boss.type === "caves"
          ? "#5fe6ff"
          : "#b54bff";

  spawnMuzzleFlash(startX, startY, muzzleColor);
}

function damageBoss() {
  if (!state.boss || state.boss.dead || state.boss.hurtTimer > 0) {
    return;
  }

  state.boss.hp -= 1;
  state.boss.hurtTimer = SETTINGS.bossHurtTime;
  state.boss.contactGrace = 28;
  state.bossMessageTimer = 80;

  addScreenShake(4);
  spawnBossHitBurst(
    state.boss.x + state.boss.w / 2,
    state.boss.y + state.boss.h / 2
  );

  player.vy = SETTINGS.stompBounce;
  player.jumpsLeft = 1;

  state.score += 20;

  if (state.boss.hp <= 0) {
    state.boss.hp = 0;
    state.boss.dead = true;
    state.bossDefeated = true;
    state.bossMessageTimer = SETTINGS.bossMessageTime;
    state.bossMessageText = `${state.boss.title} ПОБЕЖДЁН! ФИНИШ ОТКРЫТ!`;
    state.bullets.length = 0;
    state.score += SETTINGS.bossScore;
    addScreenShake(12);
    spawnBossDefeatBurst(
      state.boss.x + state.boss.w / 2,
      state.boss.y + state.boss.h / 2
    );
    playSound("bossdown");
    return;
  }

  const nextPhase = resolveBossPhase(state.boss, state.boss.hp);

  if (nextPhase !== state.boss.phase) {
    state.boss.phase = nextPhase;
    state.boss.jumpTimer = nextPhase >= 3 ? 30 : 40;
    state.boss.shootTimer = nextPhase >= 3 ? 40 : 50;
    state.bossMessageTimer = 110;
    state.bossMessageText =
      nextPhase >= 3
        ? `${state.boss.title} В ЯРОСТИ! ФАЗА 3`
        : `${state.boss.title} РАЗЪЯРЁН! ФАЗА 2`;
    spawnBossPhaseBurst(
      state.boss.x + state.boss.w / 2,
      state.boss.y + state.boss.h / 2
    );
    spawnBossPhaseRing();
    playSound("bossphase");
    return;
  }

  state.bossMessageText = `ПОПАДАНИЕ! ОСТАЛОСЬ ${state.boss.hp}`;
  playSound("bosshit");
}

export function resetBossForRespawn() {
  if (!state.boss || state.boss.dead) {
    return;
  }

  state.boss.x = state.boss.startX;
  state.boss.y = state.boss.startY;
  state.boss.prevX = state.boss.startX;
  state.boss.prevY = state.boss.startY;
  state.boss.vx = 0;
  state.boss.vy = 0;
  state.boss.active = false;
  state.boss.onGround = false;
  state.boss.hurtTimer = 0;
  state.boss.contactGrace = 0;
  const stats = getBossPhaseStats(state.boss);
  state.boss.jumpTimer = stats.jumpCooldown;
  state.boss.shootTimer = stats.shootCooldown;

  state.bossMessageTimer = 0;
  state.bossMessageText = "";
  state.bullets.length = 0;
}
