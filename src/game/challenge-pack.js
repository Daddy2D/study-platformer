// ============================================
// ПАК ИСПЫТАНИЙ В ИГРЕ
// ============================================
// Пак из 50 уровней лежит внутри приложения и устанавливается
// в «Мои уровни» при первом запуске. Импортированные уровни не
// считаются работами ребёнка, поэтому задания урока они не закрывают.

import pack from "../data/challenge-pack.json";
import { installBundledPack } from "./bundled-pack.js";

export function installChallengePack() {
  return installBundledPack(pack);
}
