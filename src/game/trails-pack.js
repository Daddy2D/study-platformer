// ============================================
// ПАК «ЗАТЕРЯННЫЕ ТРОПЫ» В ИГРЕ
// ============================================
// Пять лабиринтов 64×40 из генератора. Пак лежит внутри приложения
// и устанавливается в «Мои уровни» при первом запуске.

import pack from "../data/trails-pack.json";
import { installBundledPack } from "./bundled-pack.js";

export function installTrailsPack() {
  return installBundledPack(pack);
}
