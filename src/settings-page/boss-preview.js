// Живое превью босса для страницы настроек.
// Не повторяет физику игры полностью: показывает размер, скорость,
// количество снарядов и разброс, чтобы правки были видны сразу.

export const BOSS_SKINS = {
  default: {
    sprite: "sprites/boss.svg",
    color: "#7b2ff7",
    name: "БОСС"
  },
  snow: {
    sprite: "sprites/snowboss.svg",
    color: "#7fd8ff",
    name: "ЛЕДЯНОЙ СТРАЖ"
  },
  sky: {
    sprite: "sprites/skyboss.svg",
    color: "#ffd27f",
    name: "НЕБЕСНЫЙ СТРАЖ"
  },
  castle: {
    sprite: "sprites/castleboss.svg",
    color: "#b08a5a",
    name: "КАМЕННЫЙ СТРАЖ"
  },
  king: {
    sprite: "sprites/finalboss.svg",
    color: "#e06a45",
    name: "КАМЕННЫЙ КОРОЛЬ"
  },
  caves: {
    sprite: "sprites/caveboss.svg",
    color: "#3fb8c9",
    name: "ХРАНИТЕЛЬ ГЛУБИН"
  },
  storm: {
    sprite: "sprites/stormboss.svg",
    color: "#8f86ff",
    name: "ГРОЗОВОЙ СТРАЖ"
  }
};

export function createBossPreview(canvas, getConfig) {
  if (!canvas) {
    return { togglePhase() {}, getPhase: () => 1 };
  }

  const ctx = canvas.getContext("2d");
  const styles = getComputedStyle(document.documentElement);
  const colors = {
    bg: styles.getPropertyValue("--bg").trim() || "#fff8d7",
    surface: styles.getPropertyValue("--surface").trim() || "#ffffff",
    fg: styles.getPropertyValue("--fg").trim() || "#1d1836",
    fg2: styles.getPropertyValue("--fg-2").trim() || "#4c426c",
    muted: styles.getPropertyValue("--muted").trim() || "#796f91",
    border: styles.getPropertyValue("--border").trim() || "#eadfba",
    accent: styles.getPropertyValue("--accent").trim() || "#ff6b00",
    danger: styles.getPropertyValue("--danger").trim() || "#e5484d"
  };

  const images = {};

  for (const [type, skin] of Object.entries(BOSS_SKINS)) {
    const image = new Image();
    image.src = skin.sprite;
    images[type] = image;
  }

  const playerImage = new Image();
  playerImage.src = "sprites/player.svg";

  const groundY = canvas.height - 24;
  const bossSize = 64;
  const playerX = 92;
  const playerY = groundY - 34;
  let phase = 1;
  let shootTimer = 20;
  let time = 0;
  let last = 0;
  const bullets = [];

  function bossPosition() {
    return {
      x: canvas.width / 2 + Math.sin(time * 0.8) * 90,
      y: groundY - bossSize - Math.abs(Math.sin(time * 2.2)) * 8
    };
  }

  function spawnBullets(config, type, bossX, bossY) {
    const count =
      phase === 2
        ? Number(config.bossBulletCount2) || 1
        : Number(config.bossBulletCount1) || 1;
    const spread =
      phase === 2
        ? Number(config.bossBulletSpread2) || 0
        : Number(config.bossBulletSpread1) || 0;
    const speed =
      (phase === 2
        ? Number(config.bossBulletSpeed2)
        : Number(config.bossBulletSpeed1)) || 4;
    const startX = bossX + bossSize * 0.5;
    const startY = bossY + bossSize * 0.4;
    const baseAngle = Math.atan2(
      playerY + 16 - startY,
      playerX + 16 - startX
    );

    for (let index = 0; index < count; index++) {
      const angle =
        baseAngle +
        ((index - (count - 1) / 2) * spread * Math.PI) / 180;

      bullets.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed * 52,
        vy: Math.sin(angle) * speed * 52,
        life: 3,
        type
      });
    }
  }

  function update(delta, config) {
    time += delta;

    const type = config.bossType || "default";
    const position = bossPosition();

    shootTimer -= delta * 60;

    if (shootTimer <= 0) {
      spawnBullets(config, type, position.x, position.y);
      shootTimer =
        phase === 2
          ? Math.max(24, Number(config.bossShootCooldown2) || 78)
          : Math.max(30, Number(config.bossShootCooldown1) || 125);
    }

    for (const bullet of bullets) {
      bullet.x += bullet.vx * delta;
      bullet.y += bullet.vy * delta;
      bullet.life -= delta;
    }

    for (let index = bullets.length - 1; index >= 0; index--) {
      const bullet = bullets[index];

      if (
        bullet.life <= 0 ||
        bullet.y > groundY + 20 ||
        bullet.x < -40 ||
        bullet.x > canvas.width + 40
      ) {
        bullets.splice(index, 1);
      }
    }
  }

  function draw(config) {
    const type = config.bossType || "default";
    const position = bossPosition();
    const bossX = position.x;
    const bossY = position.y;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = 0; x < canvas.width; x += 32) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, groundY);
    }

    ctx.stroke();

    ctx.fillStyle = colors.surface;
    ctx.fillRect(0, groundY, canvas.width, canvas.height - groundY);

    ctx.fillStyle = colors.border;
    ctx.fillRect(0, groundY, canvas.width, 3);

    const name = (
      config.bossName ||
      BOSS_SKINS[type]?.name ||
      BOSS_SKINS.default.name
    ).trim();
    ctx.textAlign = "left";
    ctx.fillStyle = colors.fg;
    ctx.font = "800 17px Nunito, Segoe UI, sans-serif";
    ctx.fillText(name || BOSS_SKINS[type]?.name || BOSS_SKINS.default.name, 14, 26);

    ctx.fillStyle = colors.fg2;
    ctx.font = "700 13px Nunito, Segoe UI, sans-serif";
    ctx.fillText(`Фаза ${phase}`, 14, 46);

    const hp = Math.max(1, Number(config.bossHealth) || 3);
    const barWidth = 180;
    const barX = 14;
    const barY = 56;

    for (let index = 0; index < hp; index++) {
      ctx.fillStyle = colors.danger;
      ctx.fillRect(barX + index * (barWidth / hp), barY, barWidth / hp - 3, 8);
    }

    const image = images[type];

    if (image && image.complete && image.naturalWidth > 0) {
      ctx.drawImage(image, bossX, bossY, bossSize, bossSize);
    } else {
      ctx.fillStyle = BOSS_SKINS[type]?.color || BOSS_SKINS.default.color;
      ctx.fillRect(bossX, bossY, bossSize, bossSize);
    }

    if (playerImage.complete && playerImage.naturalWidth > 0) {
      ctx.drawImage(playerImage, playerX, playerY, 34, 34);
    } else {
      ctx.fillStyle = colors.accent;
      ctx.fillRect(playerX, playerY, 34, 34);
    }

    for (const bullet of bullets) {
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = BOSS_SKINS[type]?.color || BOSS_SKINS.default.color;
      ctx.fill();
    }

    ctx.textAlign = "right";
    ctx.fillStyle = colors.muted;
    ctx.font = "600 12px Nunito, Segoe UI, sans-serif";
    ctx.fillText("Превью: скорость и разброс условные", canvas.width - 14, canvas.height - 10);
  }

  function frame(now) {
    if (!last) {
      last = now;
    }

    const delta = Math.min(0.05, (now - last) / 1000);

    last = now;

    const config = getConfig();

    update(delta, config);
    draw(config);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);

  return {
    togglePhase() {
      phase = phase === 1 ? 2 : 1;
      shootTimer = 20;
      bullets.length = 0;
    },
    getPhase() {
      return phase;
    }
  };
}
