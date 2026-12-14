// ============================================
// ПАК «СЕРЬЁЗНЫЕ» В ИГРЕ
// ============================================
// Пилот длинных уровней. Пак лежит внутри приложения и
// устанавливается в «Мои уровни» при первом запуске.

import pack from "../data/serious-pack.json";
import { installBundledPack } from "./bundled-pack.js";

export function installSeriousPack() {
  return installBundledPack(pack);
}
