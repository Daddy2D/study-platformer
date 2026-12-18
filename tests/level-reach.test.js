import { describe, expect, it } from "vitest";
import {
  analyzeReachability,
  isFinishReachable
} from "../src/core/level-reach.js";

function reachable(rows) {
  return isFinishReachable(rows).reachable;
}

describe("isFinishReachable", () => {
  it("шипы блокируют пеший путь, а крюк тянет через них", () => {
    const rows = [
      ".....A......",
      ".P.S.....X..",
      "GGGGGGGGGGGG",
      "GGGGGGGGGGGG"
    ];

    expect(isFinishReachable(rows).reachable).toBe(true);
    expect(
      isFinishReachable(rows, {
        hazards: true,
        abilities: { hook: false, glide: false }
      }).reachable
    ).toBe(false);
    expect(
      isFinishReachable(rows, {
        hazards: true,
        abilities: { hook: true, glide: false }
      }).reachable
    ).toBe(true);
  });

  it("толкаемый блок Y не пускает без Толчка", () => {
    const rows = [
      "..........",
      ".P...Y..X.",
      "GGGGGGGGGG",
      "GGGGGGGGGG"
    ];

    expect(
      isFinishReachable(rows, { abilities: { push: false } }).reachable
    ).toBe(false);
    expect(
      isFinishReachable(rows, { abilities: { push: true } }).reachable
    ).toBe(true);
    expect(isFinishReachable(rows).reachable).toBe(true);
  });

  it("вода не пропускает без Плавания", () => {
    const rows = [
      "..........",
      ".P.......X",
      "GGGGGGGGGG",
      "GGGGGGGGGG"
    ];
    const water = [
      "..........",
      "....~.....",
      "..........",
      ".........."
    ];

    expect(
      isFinishReachable(rows, { water, abilities: { swim: false } }).reachable
    ).toBe(false);
    expect(
      isFinishReachable(rows, { water, abilities: { swim: true } }).reachable
    ).toBe(true);
    expect(isFinishReachable(rows).reachable).toBe(true);
  });

  it("якорь крюка не работает без Крюка", () => {
    const rows = [
      "........................",
      "........................",
      "............A...........",
      ".P....................X.",
      "GGGGGGGG........GGGGGGGG",
      "GGGGGGGG........GGGGGGGG"
    ];

    expect(isFinishReachable(rows).reachable).toBe(true);
    expect(
      isFinishReachable(rows, { abilities: { hook: false } }).reachable
    ).toBe(false);
    expect(
      isFinishReachable(rows, { abilities: { hook: true } }).reachable
    ).toBe(true);
  });

  it("находит финиш на ровной земле", () => {
    const rows = [
      "..........",
      ".P.....X..",
      "GGGGGGGGGG",
      "GGGGGGGGGG"
    ];

    expect(reachable(rows)).toBe(true);
  });

  it("перепрыгивает узкую яму", () => {
    const rows = [
      "............",
      ".P........X.",
      "GGGGGG...GGG",
      "GGGGGG...GGG"
    ];

    expect(reachable(rows)).toBe(true);
  });

  it("не перепрыгивает широкую яму", () => {
    const rows = [
      "......................",
      ".P.................X..",
      "GGGGGGGGG.......GGGGGG",
      "GGGGGGGGG.......GGGGGG",
      "GGGGGGGGG.......GGGGGG",
      "GGGGGGGGG.......GGGGGG"
    ];

    expect(reachable(rows)).toBe(false);
  });

  it("поднимается по ступенькам", () => {
    const rows = [
      "............",
      "......X.....",
      "....GGGG....",
      "............",
      "..GGG.......",
      ".P..........",
      "GGGGGGGGGGGG"
    ];

    expect(reachable(rows)).toBe(true);
  });

  it("не запрыгивает на высокий уступ без ступенек", () => {
    const rows = [
      "......X.....",
      "......GGGG..",
      "............",
      "............",
      "............",
      "............",
      "............",
      ".P..........",
      "GGGGGGGGGGGG"
    ];

    expect(reachable(rows)).toBe(false);
  });

  it("поднимается по лестнице", () => {
    const rows = [
      "..............",
      "......X.......",
      "..GGGGGGG.....",
      "......H.......",
      "......H.......",
      "......H.......",
      ".P....H.......",
      "GGGGGGGGGGGGGG"
    ];

    expect(reachable(rows)).toBe(true);
  });

  it("использует батут", () => {
    const rows = [
      "......X.......",
      "......GGG.....",
      "..............",
      "..............",
      "..............",
      "..............",
      "..............",
      ".P...B........",
      "GGGGGGGGGGGGGG"
    ];

    expect(reachable(rows)).toBe(true);
  });

  it("использует платформу над ямой", () => {
    const rows = [
      "......................",
      ".P........M.........X.",
      "GGGGGGGGG.......GGGGGG",
      "GGGGGGGGG.......GGGGGG"
    ];

    expect(reachable(rows)).toBe(true);
  });

  it("не прыгает сквозь потолок", () => {
    const rows = [
      "..........X.........",
      "GGGGGGGGGGGGGGGGGGGG",
      "....................",
      ".P..................",
      "GGGGGGGGGGGGGGGGGGGG",
      "GGGGGGGGGGGGGGGGGGGG"
    ];

    expect(reachable(rows)).toBe(false);
  });

  it("закрытая дверь без ключа перекрывает путь", () => {
    const rows = [
      ".....G..........",
      "................",
      ".P...D.....X.....",
      "GGGGGGGGGGGGGGGG",
      "GGGGGGGGGGGGGGGG"
    ];

    expect(reachable(rows)).toBe(false);
  });

  it("лестница за стеной не помогает", () => {
    const rows = [
      "GGGGGGGGGGG",
      ".PGH.....X.",
      "GGGGGGGGGGG"
    ];

    expect(reachable(rows)).toBe(false);
  });

  it("стена из разрушаемых блоков не проходима", () => {
    const rows = [
      ".....R......",
      ".....R......",
      ".....R......",
      ".P...R....X.",
      "GGGGGGGGGGGG"
    ];

    expect(reachable(rows)).toBe(false);
  });

  it("один разрушаемый блок с проходом снизу — проходим", () => {
    const rows = [
      "............",
      ".....R......",
      ".P........X.",
      "GGGGGGGGGGGG"
    ];

    expect(reachable(rows)).toBe(true);
  });

  it("дверь с ключом пропускает", () => {
    const rows = [
      ".....G..........",
      "................",
      ".P..KD.....X.....",
      "GGGGGGGGGGGGGGGG",
      "GGGGGGGGGGGGGGGG"
    ];

    expect(reachable(rows)).toBe(true);
  });

  it("не находит финиш, висящий в воздухе далеко от платформ", () => {    const rows = [
      "................",
      "..............X.",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".P..............",
      "GGGGGGGGGGGGGGGG",
      "GGGGGGGGGGGGGGGG"
    ];

    expect(reachable(rows)).toBe(false);
  });

  it("сообщает причину, когда нет старта", () => {
    const result = isFinishReachable(["....", "....", "....", "...."]);

    expect(result.reachable).toBe(false);
    expect(typeof result.reason).toBe("string");
  });

  it("решётка и толкаемый блок не считаются глухой стеной", () => {
    const rows = [
      "..........",
      ".P.J.Y..X.",
      "GGGGGGGGGG",
      "GGGGGGGGGG"
    ];

    expect(isFinishReachable(rows).reachable).toBe(true);
  });

  it("вода не мешает проверке достижимости", () => {
    const rows = [
      "............",
      ".P........X.",
      "....~~~.....",
      "GGGGGGGGGGGG",
      "GGGGGGGGGGGG"
    ];

    expect(isFinishReachable(rows).reachable).toBe(true);
  });

  it("якорь крюка соединяет берега широкой пропасти", () => {
    const rowsWithAnchor = [
      "........................",
      "........................",
      "............A...........",
      ".P....................X.",
      "GGGGGGGG........GGGGGGGG",
      "GGGGGGGG........GGGGGGGG"
    ];
    const withoutAnchor = [
      ...rowsWithAnchor.slice(0, 2),
      "........................",
      ...rowsWithAnchor.slice(3)
    ];

    expect(isFinishReachable(rowsWithAnchor).reachable).toBe(true);
    expect(isFinishReachable(withoutAnchor).reachable).toBe(false);
  });

  it("крюк не тянет сквозь твёрдую плиту", () => {
    const free = [
      "........................",
      "........................",
      "............A...........",
      ".P....................X.",
      "GGGGGGGG........GGGGGGGG",
      "GGGGGGGG........GGGGGGGG"
    ];
    const walled = [
      "...........G............",
      "...........G............",
      "...........GA...........",
      free[3],
      free[4],
      free[5]
    ];

    expect(isFinishReachable(free).reachable).toBe(true);
    expect(isFinishReachable(walled).reachable).toBe(false);
  });

  it("крюк достаёт только в пределах 6 клеток по прямой", () => {
    const diagonal = [
      "...............A..........",
      "..........................",
      "..........................",
      "..........................",
      "..........................",
      "..........................",
      "..........................",
      ".P......................X.",
      "GGGGGGGGGG........GGGGGGGG",
      "GGGGGGGGGG........GGGGGGGG"
    ];

    // От края левого берега (9,7) до якоря (15,4) — 6.7 клетки: по квадрату
    // старая проверка пропустила бы, по реальному радиусу крюка — нет.
    expect(isFinishReachable(diagonal).reachable).toBe(false);
  });

  it("строгий предел прыжка не пускает на уступ в три клетки", () => {
    const rows = [
      "............",
      "............",
      ".....X......",
      "..GGGGGGG...",
      "............",
      ".P..........",
      "GGGGGGGGGGGG"
    ];

    expect(isFinishReachable(rows).reachable).toBe(true);
    expect(isFinishReachable(rows, { jumpRise: 2 }).reachable).toBe(false);
  });

  it("планер перелетает с высокого острова на низкий", () => {
    const rows = [
      "..........................",
      "..........................",
      ".P........................",
      "GGGGGG....................",
      "..........................",
      "..........................",
      "..........................",
      "..................X.......",
      "..................GGGGGGGG",
      "..................GGGGGGGG"
    ];

    expect(
      isFinishReachable(rows, { jumpRise: 2, glide: false }).reachable
    ).toBe(false);
    expect(
      isFinishReachable(rows, { jumpRise: 2, glide: true }).reachable
    ).toBe(true);
  });

  it("планер не достаёт до слишком далёкого острова", () => {
    const rows = [
      "..........................",
      "..........................",
      ".P........................",
      "GGGGGG....................",
      "..........................",
      "..........................",
      "..........................",
      "..........................",
      "....................X.....",
      "....................GGGGGG"
    ];

    expect(
      isFinishReachable(rows, { jumpRise: 2, glide: true }).reachable
    ).toBe(false);
  });

  it("анализ достижимости отдаёт посещённые клетки для редактора", () => {
    const rows = [
      "..........",
      ".P......X.",
      "GGGG..GGGG",
      "GGGG..GGGG"
    ];
    const result = analyzeReachability(rows, { full: true });

    expect(result.reachable).toBe(true);
    expect(result.visited).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ x: 1, y: 1 }),
        expect.objectContaining({ x: 3, y: 1 })
      ])
    );
  });
});
