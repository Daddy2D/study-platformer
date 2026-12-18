import { beforeEach, describe, expect, it } from "vitest";
import { SETTINGS } from "../src/core/settings.js";
import { state } from "../src/core/state.js";
import { createAbilityFlags } from "../src/data/abilities.js";
import { PROFILE_KEY, createEmptyProfile } from "../src/core/profile.js";
import {
  findNearbySwitch,
  handleInteract,
  pullCoins,
  resetMechanics,
  resetMechanicsOnRespawn,
  toggleGateGroup,
  tryPushBlock,
  updateAbilityPickups,
  updateFlyingEnemy,
  updateJumperEnemy,
  updatePushBlocks,
  updateRelics
} from "../src/game/mechanics.js";

const PLAYER = { x: 100, y: 100, w: 40, h: 40 };

beforeEach(() => {
  state.gates = [
    { x: 200, y: 0, w: 48, h: 48, group: "gold", open: false },
    { x: 300, y: 0, w: 48, h: 48, group: "blue", open: false }
  ];
  state.switches = [
    { x: 150, y: 80, w: 48, h: 48, group: "gold", on: false },
    { x: 260, y: 80, w: 48, h: 48, group: "blue", on: false }
  ];
  state.gateOpen = { gold: false, blue: false };
  state.pushBlocks = [{ x: 1, y: 1, w: 48, h: 48 }];
  state.abilityPickups = [{ x: 2, y: 2, w: 48, h: 48 }];
  state.relics = [{ x: 3, y: 3, w: 48, h: 48 }];
  state.interactPressed = false;
});

describe("кнопки и решётки", () => {
  it("переключает только свою группу", () => {
    expect(toggleGateGroup("gold")).toBe(true);
    expect(state.gateOpen).toEqual({ gold: true, blue: false });
    expect(state.gates[0].open).toBe(true);
    expect(state.gates[1].open).toBe(false);
    expect(state.switches[0].on).toBe(true);
    expect(state.switches[1].on).toBe(false);

    expect(toggleGateGroup("gold")).toBe(false);
    expect(state.gateOpen.gold).toBe(false);
    expect(state.gates[0].open).toBe(false);
    expect(state.switches[0].on).toBe(false);

    expect(toggleGateGroup("nope")).toBe(false);
    expect(state.gateOpen).toEqual({ gold: false, blue: false });
  });

  it("находит ближайшую кнопку в радиусе", () => {
    const found = findNearbySwitch(PLAYER);

    expect(found).toBe(state.switches[0]);
    expect(findNearbySwitch({ x: 900, y: 900, w: 40, h: 40 })).toBeNull();

    state.switches.push({ x: 110, y: 100, w: 48, h: 48, group: "blue", on: false });
    expect(findNearbySwitch(PLAYER).group).toBe("blue");
  });

  it("действие E переключает группу и тратит нажатие", () => {
    state.interactPressed = true;

    expect(handleInteract(PLAYER)).toBe(true);
    expect(state.interactPressed).toBe(false);
    expect(state.gateOpen.gold).toBe(true);
  });

  it("без кнопки рядом ничего не переключает", () => {
    state.interactPressed = true;
    const far = { x: 900, y: 900, w: 40, h: 40 };

    expect(handleInteract(far)).toBe(false);
    expect(state.gateOpen).toEqual({ gold: false, blue: false });

    state.interactPressed = false;
    expect(handleInteract(PLAYER)).toBe(false);
    expect(state.gateOpen).toEqual({ gold: false, blue: false });
  });

  it("resetMechanics очищает массивы и сбрасывает группы", () => {
    state.gateOpen.gold = true;
    resetMechanics();

    expect(state.gates).toEqual([]);
    expect(state.switches).toEqual([]);
    expect(state.pushBlocks).toEqual([]);
    expect(state.abilityPickups).toEqual([]);
    expect(state.relics).toEqual([]);
    expect(state.gateOpen).toEqual({ gold: false, blue: false });
  });
});

describe("толкаемые блоки", () => {
  const PLAYER_FAR = { x: 800, y: 800, w: 40, h: 40 };
  let block;

  beforeEach(() => {
    state.solids = [{ x: 0, y: 148, w: 600, h: 48 }];
    state.gates = [];
    state.switches = [];
    state.gateOpen = { gold: false, blue: false };
    state.abilityPickups = [];
    state.relics = [];
    block = {
      x: 100,
      y: 100,
      w: 48,
      h: 48,
      startX: 100,
      startY: 100,
      vy: 0,
      onGround: false
    };
    state.pushBlocks = [block];
  });

  it("без способности толкать нельзя", () => {
    expect(tryPushBlock(block, 1, false)).toBe(false);
    expect(block.x).toBe(100);
  });

  it("со способностью блок едет на pushBlockSpeed", () => {
    expect(tryPushBlock(block, 1, true)).toBe(true);
    expect(block.x).toBe(100 + SETTINGS.pushBlockSpeed);
    expect(tryPushBlock(block, -1, true)).toBe(true);
    expect(block.x).toBe(100);
    expect(tryPushBlock(block, 2, true)).toBe(false);
    expect(tryPushBlock(block, 0, true)).toBe(false);
  });

  it("блок не проезжает сквозь живого врага, а мёртвого не замечает", () => {
    state.enemies = [
      { x: 100 + SETTINGS.pushBlockSpeed, y: 100, w: 48, h: 48, dead: false }
    ];

    expect(tryPushBlock(block, 1, true)).toBe(false);
    expect(block.x).toBe(100);

    state.enemies[0].dead = true;
    expect(tryPushBlock(block, 1, true)).toBe(true);
    expect(block.x).toBe(100 + SETTINGS.pushBlockSpeed);
  });

  it("впереди стена — блок не двигается", () => {
    block.x = 152;
    state.solids.push({ x: 200, y: 100, w: 48, h: 48 });

    expect(tryPushBlock(block, 1, true)).toBe(false);
    expect(block.x).toBe(152);
  });

  it("висящий в воздухе блок не толкается", () => {
    block.y = 50;
    block.x = 100;

    expect(tryPushBlock(block, 1, true)).toBe(false);
    expect(block.x).toBe(100);
  });

  it("блок падает и останавливается на земле", () => {
    block.y = 0;
    block.vy = 0;

    for (let step = 0; step < 80; step++) {
      updatePushBlocks(PLAYER_FAR);
    }

    expect(block.y).toBe(100);
    expect(block.vy).toBe(0);
    expect(block.onGround).toBe(true);
  });

  it("блок останавливается над игроком и другим блоком", () => {
    const upper = {
      x: 100,
      y: 0,
      w: 48,
      h: 48,
      startX: 100,
      startY: 0,
      vy: 0,
      onGround: false
    };
    const lower = {
      x: 100,
      y: 100,
      w: 48,
      h: 48,
      startX: 100,
      startY: 100,
      vy: 0,
      onGround: false
    };
    state.pushBlocks = [upper, lower];

    for (let step = 0; step < 80; step++) {
      updatePushBlocks(PLAYER_FAR);
    }

    expect(upper.y).toBe(100 - 48);
    expect(upper.vy).toBe(0);
    expect(upper.onGround).toBe(true);

    const floater = {
      x: 300,
      y: 0,
      w: 48,
      h: 48,
      startX: 300,
      startY: 0,
      vy: 0,
      onGround: false
    };
    state.pushBlocks = [floater];
    const below = { x: 300, y: 108, w: 40, h: 40 };

    for (let step = 0; step < 80; step++) {
      updatePushBlocks(below);
    }

    expect(floater.y).toBe(60);
    expect(floater.onGround).toBe(true);
  });

  it("resetMechanicsOnRespawn возвращает блоки и решётки, не трогая подборы", () => {
    block.x = 160;
    block.y = 90;
    block.vy = 3;
    state.gates = [{ x: 0, y: 0, w: 48, h: 48, group: "gold", open: true }];
    state.switches = [{ x: 0, y: 0, w: 48, h: 48, group: "gold", on: true }];
    state.gateOpen.gold = true;
    const pickup = { x: 1, y: 1, w: 48, h: 48, ability: "push", taken: false };
    const relic = { x: 2, y: 2, w: 48, h: 48, taken: false };
    state.abilityPickups = [pickup];
    state.relics = [relic];

    resetMechanicsOnRespawn();

    expect(block.x).toBe(100);
    expect(block.y).toBe(100);
    expect(block.vy).toBe(0);
    expect(block.onGround).toBe(false);
    expect(state.gates[0].open).toBe(false);
    expect(state.switches[0].on).toBe(false);
    expect(state.gateOpen.gold).toBe(false);
    expect(state.abilityPickups).toEqual([pickup]);
    expect(state.relics).toEqual([relic]);
  });
});

describe("подборы и летун", () => {
  const PLAYER_RECT = { x: 100, y: 100, w: 40, h: 40 };
  let store;

  beforeEach(() => {
    store = new Map();
    globalThis.localStorage = {
      getItem: key => (store.has(key) ? store.get(key) : null),
      setItem: (key, value) => store.set(key, String(value))
    };
    state.bigWorld = null;
    state.profile = createEmptyProfile();
    state.abilities = createAbilityFlags(false);
    state.abilityPickups = [];
    state.relics = [];
  });

  it("летун летит по синусоиде детерминированно", () => {
    const enemy = {
      flying: true,
      x: 0,
      y: 0,
      baseX: 100,
      baseY: 200,
      phase: 0,
      w: 40,
      h: 40,
      dead: false
    };

    updateFlyingEnemy(enemy);
    const firstPhase = SETTINGS.flyingEnemyPhaseStep;
    expect(enemy.x).toBeCloseTo(100 + Math.sin(firstPhase) * SETTINGS.flyingEnemyRange, 8);
    expect(enemy.y).toBeCloseTo(200 + Math.sin(firstPhase * 2) * SETTINGS.flyingEnemyBob, 8);
    expect(enemy.vy).toBeUndefined();

    for (let index = 0; index < 10; index++) {
      updateFlyingEnemy(enemy);
    }

    const phase = firstPhase * 11;
    expect(enemy.x).toBeCloseTo(100 + Math.sin(phase) * SETTINGS.flyingEnemyRange, 8);
    expect(enemy.y).toBeCloseTo(200 + Math.sin(phase * 2) * SETTINGS.flyingEnemyBob, 8);
  });

  it("кристалл в Большом мире выдаёт способность и сохраняет профиль", () => {
    state.bigWorld = { worldId: "forest", levelId: "forest-2" };
    state.abilityPickups = [
      { x: 100, y: 100, w: 48, h: 48, ability: "push", taken: false }
    ];

    const events = updateAbilityPickups(PLAYER_RECT);

    expect(events).toEqual([
      { type: "ability", ability: "push", name: "Толчок", x: 124, y: 124 }
    ]);
    expect(state.abilities.push).toBe(true);
    expect(state.profile.abilities.push).toBe(true);
    expect(state.abilityPickups[0].taken).toBe(true);

    const saved = JSON.parse(store.get(PROFILE_KEY));
    expect(saved.abilities.push).toBe(true);

    expect(updateAbilityPickups(PLAYER_RECT)).toEqual([]);
  });

  it("без Большого мира кристалл не меняет профиль", () => {
    state.abilityPickups = [
      { x: 100, y: 100, w: 48, h: 48, ability: "push", taken: false }
    ];

    const events = updateAbilityPickups(PLAYER_RECT);

    expect(events).toHaveLength(1);
    expect(state.abilities.push).toBe(true);
    expect(state.profile.abilities.push).toBe(false);
    expect(state.abilityPickups[0].taken).toBe(true);
    expect(store.has(PROFILE_KEY)).toBe(false);
  });

  it("реликвия в Большом мире открывает секрет и сохраняется", () => {
    state.bigWorld = { worldId: "forest", levelId: "forest-3" };
    state.relics = [{ x: 100, y: 100, w: 48, h: 48, taken: false }];

    const events = updateRelics(PLAYER_RECT);

    expect(events).toEqual([{ type: "relic" }]);
    expect(state.profile.worlds.forest.relic).toBe(true);
    expect(state.relics[0].taken).toBe(true);
    expect(JSON.parse(store.get(PROFILE_KEY)).worlds.forest.relic).toBe(true);
    expect(updateRelics(PLAYER_RECT)).toEqual([]);
  });

  it("без Большого мира реликвия только исчезает", () => {
    state.relics = [{ x: 100, y: 100, w: 48, h: 48, taken: false }];

    const events = updateRelics(PLAYER_RECT);

    expect(events).toHaveLength(1);
    expect(state.relics[0].taken).toBe(true);
    expect(state.profile.worlds.forest).toBeUndefined();
    expect(store.has(PROFILE_KEY)).toBe(false);
  });
});

describe("магнит монет", () => {
  it("притягивает монеты в радиусе и не трогает остальные", () => {
    const coins = [
      { x: 100, y: 100, w: 32, h: 32, taken: false },
      { x: 300, y: 100, w: 32, h: 32, taken: false }
    ];
    const center = { x: 150, y: 116 };

    pullCoins(coins, center, 40, 4);

    expect(coins[0].x).toBe(104);
    expect(coins[0].y).toBe(100);
    expect(coins[1].x).toBe(300);

    const far = { x: 100, y: 100, w: 32, h: 32, taken: false };
    pullCoins([far], { x: 500, y: 500 }, 40, 4);
    expect(far.x).toBe(100);
  });

  it("монета в одном пикселе от центра не перелетает его", () => {
    const center = { x: 150, y: 116 };
    const coin = { x: center.x - 16 + 1, y: center.y - 16, w: 32, h: 32, taken: false };

    pullCoins([coin], center, 40, 4);

    expect(coin.x).toBeCloseTo(center.x - 16, 6);
    expect(coin.y).toBeCloseTo(center.y - 16, 6);
  });
});

describe("прыгун", () => {
  function makeJumper(overrides = {}) {
    return {
      x: 180,
      y: 400,
      w: 40,
      h: 40,
      vx: 0,
      vy: 0,
      dir: 1,
      speed: SETTINGS.jumperSpeed,
      onGround: false,
      dead: false,
      jumper: true,
      jumpTimer: 90,
      ...overrides
    };
  }

  it("падает и приземляется на пол, разворачивается у края", () => {
    state.solids = [{ x: 0, y: 500, w: 240, h: 48 }];
    const enemy = makeJumper();

    for (let index = 0; index < 40; index++) {
      updateJumperEnemy(enemy, null);
    }

    expect(enemy.y).toBe(460);
    expect(enemy.onGround).toBe(true);

    for (let index = 0; index < 80; index++) {
      updateJumperEnemy(enemy, null);
    }

    expect(enemy.dir).toBe(-1);
    expect(enemy.onGround).toBe(true);
    expect(enemy.y).toBe(460);
  });

  it("прыгает в сторону игрока по таймеру", () => {
    state.solids = [{ x: 0, y: 500, w: 240, h: 48 }];
    const enemy = makeJumper({
      x: 100,
      y: 460,
      onGround: true,
      jumpTimer: 0,
      dir: 1
    });
    const target = { x: 400, y: 400, w: 40, h: 40 };

    updateJumperEnemy(enemy, target);

    expect(enemy.vy).toBe(SETTINGS.jumperJumpForce);
    expect(enemy.dir).toBe(1);
    expect(enemy.onGround).toBe(false);
    expect(enemy.jumpTimer).toBe(SETTINGS.jumperCooldown);
  });

  it("далёкий игрок не провоцирует прыжок", () => {
    state.solids = [{ x: 0, y: 500, w: 240, h: 48 }];
    const enemy = makeJumper({
      x: 100,
      y: 460,
      onGround: true,
      jumpTimer: 0
    });
    const far = { x: 5000, y: 0, w: 40, h: 40 };

    updateJumperEnemy(enemy, far);

    expect(enemy.vy).toBeGreaterThanOrEqual(0);
    expect(enemy.onGround).toBe(true);
  });
});
