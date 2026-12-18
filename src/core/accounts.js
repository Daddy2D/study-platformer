// ============================================
// ЛОКАЛЬНЫЕ УЧЁТНЫЕ ЗАПИСИ
// ============================================
// Профили игроков хранятся только в этом браузере. Личные данные
// каждого профиля лежат в localStorage с префиксом platformer.u.<id>.
// Звук/музыка/громкость и сама сессия остаются общими на компьютер.

export const ACCOUNTS_KEY = "platformer.accounts.v1";
export const SESSION_ACCOUNT_KEY = "platformer.session.account.v1";
export const TAB_ACCOUNT_KEY = "platformer.session.tabAccount";
export const SCOPED_KEY_PREFIX = "platformer.u.";
export const MAX_ACCOUNT_NAME = 20;

const GLOBAL_KEYS = new Set([
  "platformer.sound.v1",
  "platformer.audio.v1",
  "platformer.music.v1"
]);

const PIN_PATTERN = /^\d{4}$/;

function getItem(key) {
  if (typeof localStorage === "undefined") {
    return null;
  }

  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function setItem(key, value) {
  if (typeof localStorage === "undefined") {
    return false;
  }

  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function removeItem(key) {
  if (typeof localStorage === "undefined") {
    return false;
  }

  try {
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function allStorageKeys() {
  if (typeof localStorage === "undefined") {
    return [];
  }

  const keys = [];

  try {
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);

      if (key) {
        keys.push(key);
      }
    }
  } catch {
    return [];
  }

  return keys;
}

function sessionGet(key) {
  if (typeof sessionStorage === "undefined") {
    return null;
  }

  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function sessionSet(key, value) {
  if (typeof sessionStorage === "undefined") {
    return;
  }

  try {
    if (value === null || value === undefined) {
      sessionStorage.removeItem(key);
    } else {
      sessionStorage.setItem(key, value);
    }
  } catch {
    // Приватный режим может запретить sessionStorage — не падаем.
  }
}

export function isGlobalStorageKey(key) {
  return (
    GLOBAL_KEYS.has(key) ||
    key.startsWith("platformer.accounts.") ||
    key.startsWith("platformer.session.") ||
    key.startsWith(SCOPED_KEY_PREFIX)
  );
}

export function scopedStorageKey(key, accountId) {
  if (!accountId || isGlobalStorageKey(key)) {
    return key;
  }

  const tail = key.startsWith("platformer.")
    ? key.slice("platformer.".length)
    : key;

  return `${SCOPED_KEY_PREFIX}${accountId}.${tail}`;
}

function cleanName(raw) {
  const name = String(raw ?? "")
    .trim()
    .replace(/\s+/g, " ");

  if (!name) {
    throw new Error("Введи имя игрока.");
  }

  if (Array.from(name).length > MAX_ACCOUNT_NAME) {
    throw new Error(`Имя должно быть не длиннее ${MAX_ACCOUNT_NAME} символов.`);
  }

  return name;
}

function cleanPin(raw) {
  const pin = String(raw ?? "").trim();

  if (!PIN_PATTERN.test(pin)) {
    throw new Error("PIN должен состоять ровно из 4 цифр.");
  }

  return pin;
}

function normalizeAccount(raw) {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const id = typeof raw.id === "string" ? raw.id.trim() : "";
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const pin = typeof raw.pin === "string" ? raw.pin.trim() : "";

  if (!id || !name || !PIN_PATTERN.test(pin)) {
    return null;
  }

  return {
    id,
    name: name.slice(0, MAX_ACCOUNT_NAME),
    pin,
    createdAt: Number(raw.createdAt) || Date.now()
  };
}

export function getAccounts() {
  const raw = getItem(ACCOUNTS_KEY);

  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.map(normalizeAccount).filter(Boolean);
  } catch {
    return [];
  }
}

function saveAccounts(accounts) {
  return setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function getAccount(id) {
  if (!id) {
    return null;
  }

  return getAccounts().find(account => account.id === id) || null;
}

function findByName(accounts, name, exceptId = null) {
  const key = name.toLocaleLowerCase("ru");

  return accounts.find(
    account =>
      account.id !== exceptId &&
      account.name.toLocaleLowerCase("ru") === key
  );
}

function makeAccountId() {
  return (
    "acc_" +
    Date.now().toString(36) +
    "_" +
    Math.random().toString(36).slice(2, 6)
  );
}

export function hasLegacyData() {
  return allStorageKeys().some(
    key => key.startsWith("platformer.") && !isGlobalStorageKey(key)
  );
}

function migrateLegacyData(accountId) {
  for (const key of allStorageKeys()) {
    if (!key.startsWith("platformer.") || isGlobalStorageKey(key)) {
      continue;
    }

    const value = getItem(key);

    if (value === null) {
      continue;
    }

    const target = scopedStorageKey(key, accountId);

    if (getItem(target) === null && setItem(target, value)) {
      removeItem(key);
    }
  }
}

export function createAccount({ name, pin } = {}) {
  const clean = cleanName(name);
  const cleanCode = cleanPin(pin);
  const accounts = getAccounts();

  if (findByName(accounts, clean)) {
    throw new Error("Такое имя уже есть — придумай другое.");
  }

  const account = {
    id: makeAccountId(),
    name: clean,
    pin: cleanCode,
    createdAt: Date.now()
  };

  if (accounts.length === 0) {
    migrateLegacyData(account.id);
  }

  accounts.push(account);

  if (!saveAccounts(accounts)) {
    throw new Error("Не удалось сохранить профиль в браузере.");
  }

  return account;
}

export function verifyPin(accountId, pin) {
  const account = getAccount(accountId);

  if (!account) {
    return false;
  }

  return account.pin === String(pin ?? "").trim();
}

export function renameAccount(accountId, newName) {
  const accounts = getAccounts();
  const account = accounts.find(item => item.id === accountId);

  if (!account) {
    throw new Error("Профиль не найден.");
  }

  const clean = cleanName(newName);

  if (findByName(accounts, clean, accountId)) {
    throw new Error("Такое имя уже есть — придумай другое.");
  }

  account.name = clean;

  if (!saveAccounts(accounts)) {
    throw new Error("Не удалось сохранить имя.");
  }

  return account;
}

export function changePin(accountId, newPin) {
  const accounts = getAccounts();
  const account = accounts.find(item => item.id === accountId);

  if (!account) {
    throw new Error("Профиль не найден.");
  }

  account.pin = cleanPin(newPin);

  if (!saveAccounts(accounts)) {
    throw new Error("Не удалось сохранить PIN.");
  }

  return account;
}

export function deleteAccount(accountId) {
  const accounts = getAccounts();
  const next = accounts.filter(account => account.id !== accountId);

  if (next.length === accounts.length) {
    return false;
  }

  const prefix = `${SCOPED_KEY_PREFIX}${accountId}.`;

  for (const key of allStorageKeys()) {
    if (key.startsWith(prefix)) {
      removeItem(key);
    }
  }

  if (!saveAccounts(next)) {
    return false;
  }

  if (getSharedSessionAccountId() === accountId) {
    removeItem(SESSION_ACCOUNT_KEY);
  }

  if (getTabAccountId() === accountId) {
    clearTabAccount();
  }

  return true;
}

// ---------- Сессия текущей вкладки ----------

export function getTabAccountId() {
  return sessionGet(TAB_ACCOUNT_KEY);
}

export function setTabAccount(accountId) {
  sessionSet(TAB_ACCOUNT_KEY, accountId || null);
}

export function clearTabAccount() {
  sessionSet(TAB_ACCOUNT_KEY, null);
}

export function getActiveAccountId() {
  const accountId = getTabAccountId();

  if (!accountId) {
    return null;
  }

  return getAccount(accountId) ? accountId : null;
}

export function getSharedSessionAccountId() {
  const raw = getItem(SESSION_ACCOUNT_KEY);

  if (!raw) {
    return null;
  }

  return getAccount(raw) ? raw : null;
}

export function setSharedSessionAccountId(accountId) {
  if (accountId) {
    return setItem(SESSION_ACCOUNT_KEY, accountId);
  }

  return removeItem(SESSION_ACCOUNT_KEY);
}

export function loginAccount(accountId) {
  const account = getAccount(accountId);

  if (!account) {
    return false;
  }

  setTabAccount(account.id);
  setSharedSessionAccountId(account.id);
  return true;
}

export function logoutAccount() {
  clearTabAccount();
  removeItem(SESSION_ACCOUNT_KEY);
}
