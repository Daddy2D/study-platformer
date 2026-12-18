import { beforeEach, describe, expect, it } from "vitest";
import {
  ACCOUNTS_KEY,
  SESSION_ACCOUNT_KEY,
  TAB_ACCOUNT_KEY,
  changePin,
  createAccount,
  deleteAccount,
  getAccount,
  getAccounts,
  getActiveAccountId,
  getSharedSessionAccountId,
  hasLegacyData,
  loginAccount,
  logoutAccount,
  renameAccount,
  scopedStorageKey,
  verifyPin
} from "../src/core/accounts.js";
import { sanitizeNextUrl } from "../src/core/account-session.js";
import {
  STORAGE_KEYS,
  readStorage,
  removeStorage,
  writeStorage
} from "../src/core/storage.js";
import {
  SKIN_TEMPLATE_ROWS,
  getActiveSkinForAccount,
  saveSkin,
  setActiveSkinId
} from "../src/core/skins.js";

function makeStorage() {
  const map = new Map();
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      map.set(key, String(value));
    },
    removeItem: key => {
      map.delete(key);
    },
    key: index => Array.from(map.keys())[index] ?? null,
    get length() {
      return map.size;
    },
    _map: map
  };
}

let local;
let session;

beforeEach(() => {
  local = makeStorage();
  session = makeStorage();
  globalThis.localStorage = local;
  globalThis.sessionStorage = session;
});

describe("учётные записи", () => {
  it("валидирует имя и PIN и не даёт дублировать имена", () => {
    expect(() => createAccount({ name: "   ", pin: "1234" })).toThrow(/имя/i);
    expect(() => createAccount({ name: "Аня", pin: "123" })).toThrow(/4 цифр/i);
    expect(() => createAccount({ name: "Аня", pin: "12a4" })).toThrow(/4 цифр/i);

    const anya = createAccount({ name: "  Аня  ", pin: "1234" });

    expect(anya.name).toBe("Аня");
    expect(anya.pin).toBe("1234");
    expect(anya.id).toMatch(/^acc_/);
    expect(getAccounts()).toHaveLength(1);
    expect(getAccount(anya.id).name).toBe("Аня");
    expect(local.getItem(ACCOUNTS_KEY)).toContain("Аня");

    expect(() => createAccount({ name: "аня", pin: "5678" })).toThrow(/уже/i);
    expect(() => createAccount({ name: "Имя".repeat(20), pin: "5678" })).toThrow();
  });

  it("переносит старые общие сохранения в первый профиль, кроме звука", () => {
    local.setItem("platformer.progress.v1", JSON.stringify({ levels: { "builtin:0": { completed: true } } }));
    local.setItem("platformer.skins.v1", JSON.stringify([{ name: "Старый скин" }]));
    local.setItem(STORAGE_KEYS.sound, "false");

    expect(hasLegacyData()).toBe(true);

    const first = createAccount({ name: "Первый", pin: "1111" });

    expect(hasLegacyData()).toBe(false);
    expect(
      JSON.parse(local.getItem(scopedStorageKey("platformer.progress.v1", first.id)))
    ).toEqual({ levels: { "builtin:0": { completed: true } } });
    expect(
      JSON.parse(local.getItem(scopedStorageKey("platformer.skins.v1", first.id)))
    ).toHaveLength(1);
    expect(scopedStorageKey(STORAGE_KEYS.sound, first.id)).toBe(STORAGE_KEYS.sound);
    expect(local.getItem(STORAGE_KEYS.sound)).toBe("false");
    expect(
      [...local._map.keys()].some(key => key.startsWith(`platformer.u.${first.id}.sound`))
    ).toBe(false);

    const second = createAccount({ name: "Второй", pin: "2222" });
    expect(local.getItem(scopedStorageKey("platformer.skins.v1", second.id))).toBeNull();
  });

  it("PIN проверяется, меняется; профиль переименовывается", () => {
    const account = createAccount({ name: "Аня", pin: "1234" });

    expect(verifyPin(account.id, "1234")).toBe(true);
    expect(verifyPin(account.id, "4321")).toBe(false);
    expect(verifyPin("acc_нет", "1234")).toBe(false);

    const renamed = renameAccount(account.id, "  Анюта  ");
    expect(renamed.name).toBe("Анюта");

    createAccount({ name: "Петя", pin: "1111" });

    expect(() => renameAccount(account.id, "петя")).toThrow(/уже/i);
    expect(() => renameAccount(account.id, "")).toThrow(/имя/i);

    changePin(account.id, "9876");
    expect(verifyPin(account.id, "1234")).toBe(false);
    expect(verifyPin(account.id, "9876")).toBe(true);
    expect(() => changePin(account.id, "12")).toThrow(/4 цифр/i);
  });

  it("данные профилей изолированы, звук остаётся общим", () => {
    const anya = createAccount({ name: "Аня", pin: "1234" });
    const petya = createAccount({ name: "Петя", pin: "5678" });

    expect(loginAccount(anya.id)).toBe(true);
    expect(getActiveAccountId()).toBe(anya.id);
    expect(getSharedSessionAccountId()).toBe(anya.id);

    writeStorage("platformer.progress.v1", { owner: "anya" });
    writeStorage(STORAGE_KEYS.sound, false);

    expect(local.getItem(`${"platformer.u."}${anya.id}.progress.v1`)).toContain("anya");
    expect(local.getItem(STORAGE_KEYS.sound)).toBe("false");

    loginAccount(petya.id);
    expect(readStorage("platformer.progress.v1", null)).toBeNull();
    writeStorage("platformer.progress.v1", { owner: "petya" });
    expect(readStorage("platformer.progress.v1", null)).toEqual({ owner: "petya" });
    expect(readStorage(STORAGE_KEYS.sound, true)).toBe(false);

    writeStorage("platformer.temp.v1", "temp");
    removeStorage("platformer.temp.v1");
    expect(readStorage("platformer.temp.v1", null)).toBeNull();

    loginAccount(anya.id);
    expect(readStorage("platformer.progress.v1", null)).toEqual({ owner: "anya" });

    logoutAccount();
    expect(getActiveAccountId()).toBeNull();
    expect(session.getItem(TAB_ACCOUNT_KEY)).toBeNull();
    expect(local.getItem(SESSION_ACCOUNT_KEY)).toBeNull();
    expect(getSharedSessionAccountId()).toBeNull();
  });

  it("удаление профиля стирает только его данные и его сессию", () => {
    const anya = createAccount({ name: "Аня", pin: "1234" });
    const petya = createAccount({ name: "Петя", pin: "5678" });

    loginAccount(anya.id);
    writeStorage("platformer.progress.v1", { owner: "anya" });
    writeStorage(STORAGE_KEYS.sound, true);

    loginAccount(petya.id);
    writeStorage("platformer.progress.v1", { owner: "petya" });

    loginAccount(anya.id);
    expect(deleteAccount(anya.id)).toBe(true);

    expect(getAccount(anya.id)).toBeNull();
    expect(getAccounts().map(item => item.name)).toEqual(["Петя"]);
    expect([...local._map.keys()].some(key => key.startsWith(`platformer.u.${anya.id}.`))).toBe(false);
    expect(getActiveAccountId()).toBeNull();
    expect(getSharedSessionAccountId()).toBeNull();
    expect(local.getItem(STORAGE_KEYS.sound)).toBe("true");

    loginAccount(petya.id);
    expect(readStorage("platformer.progress.v1", null)).toEqual({ owner: "petya" });
  });

  it("скин для аватара читается по id профиля, даже если активен другой", () => {
    const anya = createAccount({ name: "Аня", pin: "1234" });
    const petya = createAccount({ name: "Петя", pin: "5678" });

    loginAccount(anya.id);
    const skin = saveSkin({ name: "Анин", pixels: SKIN_TEMPLATE_ROWS.hero });
    setActiveSkinId(skin.id);

    loginAccount(petya.id);

    const active = getActiveSkinForAccount(anya.id);
    expect(active?.name).toBe("Анин");
    expect(getActiveSkinForAccount(petya.id)).toBeNull();
  });
});

describe("безопасный адрес возврата", () => {
  it("пропускает только свои страницы", () => {
    expect(sanitizeNextUrl("index.html")).toBe("index.html");
    expect(sanitizeNextUrl("./editor.html?test=1")).toBe("editor.html?test=1");
    expect(sanitizeNextUrl("skin.html#code")).toBe("skin.html#code");
    expect(sanitizeNextUrl("")).toBe("index.html");
    expect(sanitizeNextUrl(null)).toBe("index.html");
    expect(sanitizeNextUrl("https://evil.example")).toBe("index.html");
    expect(sanitizeNextUrl("//evil.example/index.html")).toBe("index.html");
    expect(sanitizeNextUrl("javascript:alert(1)")).toBe("index.html");
    expect(sanitizeNextUrl("other.html")).toBe("index.html");
  });
});
