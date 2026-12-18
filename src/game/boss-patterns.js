// Паттерны атак боссов: чистые функции без DOM.
import { getBossPhaseStats } from "./boss-phase.js";

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function shot(dir, angle, speed) {
  return {
    vx: dir * Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed
  };
}

function fan(dir, center, count, spread, speed) {
  const total = Math.max(1, Math.round(count));
  const offsets =
    total <= 1
      ? [0]
      : Array.from(
          { length: total },
          (_, index) => (index - (total - 1) / 2) * spread
        );

  return offsets.map(offset => shot(dir, center + offset, speed));
}

export function buildBossVolley(boss, dx, dy) {
  const stats = getBossPhaseStats(boss);
  const speed = stats.bulletSpeed;
  const count = stats.bulletCount;
  const spread = stats.bulletSpread;
  const dir = dx >= 0 ? 1 : -1;
  const center = Math.atan2(clamp(dy * 0.012, -2.2, 2.2), Math.abs(dx) + 1);

  if (boss.type === "king" && boss.phase >= 3) {
    const ringCount = 8;
    const ring = Array.from({ length: ringCount }, (_, index) => {
      const angle = (index / ringCount) * Math.PI * 2;
      return {
        vx: Math.cos(angle) * speed * 0.8,
        vy: Math.sin(angle) * speed * 0.8
      };
    });

    return ring.concat(fan(dir, center, 3, 0.18, speed));
  }

  if (boss.type === "storm") {
    return fan(dir, center, count + 1, spread * 1.15, speed).concat([
      shot(dir, center + 0.95, speed * 0.9),
      shot(dir, center - 0.95, speed * 0.9)
    ]);
  }

  if (boss.type === "snow") {
    return fan(dir, center, count, spread * 0.6, speed).concat(
      fan(dir, center + Math.PI * 0.45, count, spread * 0.3, speed)
    );
  }

  if (boss.type === "caves") {
    return fan(dir, center, Math.max(2, count), spread, speed);
  }

  if (boss.type === "sky") {
    return fan(dir, center, count + 1, spread * 1.4, speed);
  }

  if (boss.type === "castle") {
    return fan(dir, center, count, spread * 0.5, speed);
  }

  return fan(dir, center, count, spread, speed);
}

export function buildBossPhaseRing(boss) {
  const stats = getBossPhaseStats(boss);
  const speed = (stats.bulletSpeed || 3) * 0.75;
  const count = boss.type === "king" ? 12 : 8;

  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    return {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed
    };
  });
}
