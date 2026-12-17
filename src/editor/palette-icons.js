// Иконки палитры редактора.
// Берём те же спрайты, которыми игра рисует клетки: ребёнок видит
// не букву, а знакомую монету, шипы или дверь.
export const PALETTE_ICONS = {
  G: { src: "sprites/ground.png" },
  P: { src: "sprites/player.svg" },
  X: { src: "sprites/exit.svg" },
  C: { src: "sprites/coin.svg" },
  E: { src: "sprites/enemy.png" },
  T: { src: "sprites/enemy.png", swatchClass: "shooter" },
  S: { src: "sprites/spike.svg" },
  F: { src: "sprites/checkpoint.svg" },
  M: { src: "sprites/moving.svg" },
  V: { src: "sprites/moving.svg", iconClass: "vertical" },
  K: { src: "sprites/key.svg" },
  D: { src: "sprites/door.svg" },
  B: { src: "sprites/spring.svg" },
  L: { src: "sprites/falling.svg" },
  O: { src: "sprites/oneway.svg" },
  R: { src: "sprites/breakable.svg" },
  H: { src: "sprites/ladder.svg" },
  W: { src: "sprites/saw.svg" },
  N: { src: "sprites/cannon.svg" },
  Z: { src: "sprites/boss.svg" },
  U: { src: "sprites/switch-gold.svg" },
  J: { src: "sprites/gate-gold.svg" },
  Q: { src: "sprites/switch-blue.svg" },
  I: { src: "sprites/gate-blue.svg" },
  Y: { src: "sprites/pushblock.svg" },
  "^": { src: "sprites/moth.svg" },
  "*": { src: "sprites/relic.svg" },
  "1": { src: "sprites/abilityPush.svg" }
};
