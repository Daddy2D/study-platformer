// ============================================
// СЕССИЯ ИГРОКА НА НЕСКОЛЬКО ВКЛАДОК
// ============================================
// Вход нужен при новом запуске браузера. Внутри одной сессии
// все вкладки (редактор, проверка уровня, скины) помнят игрока.
// Смена игрока выводит остальные вкладки на экран выбора.

import {
  SESSION_ACCOUNT_KEY,
  clearTabAccount,
  getAccount,
  getActiveAccountId,
  getSharedSessionAccountId,
  getTabAccountId,
  logoutAccount,
  setSharedSessionAccountId,
  setTabAccount
} from "./accounts.js";

export const HEARTBEAT_INTERVAL_MS = 10000;
export const TAB_TTL_MS = 75000;

const HEARTBEAT_PREFIX = "platformer.session.tab.";

let guardInstalled = false;
let heartbeatTimer = null;
let ownTabId = null;

export function sanitizeNextUrl(raw) {
  const fallback = "index.html";

  if (typeof raw !== "string") {
    return fallback;
  }

  const value = raw.trim().replace(/^\.\//, "");

  if (!value) {
    return fallback;
  }

  if (!/^(index|editor|settings|skin)\.html(?:[?#][^\s]*)?$/.test(value)) {
    return fallback;
  }

  return value;
}

function createTabId() {
  return (
    "tab_" +
    Date.now().toString(36) +
    "_" +
    Math.random().toString(36).slice(2, 6)
  );
}

function heartbeatKey(tabId) {
  return HEARTBEAT_PREFIX + tabId;
}

function touchHeartbeat(tabId) {
  try {
    localStorage.setItem(heartbeatKey(tabId), String(Date.now()));
  } catch {
    // localStorage недоступен — сессия просто не переживёт перезагрузку.
  }
}

function pruneAndListTabs() {
  const now = Date.now();
  const live = [];

  try {
    for (let index = localStorage.length - 1; index >= 0; index--) {
      const key = localStorage.key(index);

      if (!key || !key.startsWith(HEARTBEAT_PREFIX)) {
        continue;
      }

      const at = Number(localStorage.getItem(key));

      if (!Number.isFinite(at) || now - at > TAB_TTL_MS) {
        localStorage.removeItem(key);
        continue;
      }

      live.push(key);
    }
  } catch {
    return [];
  }

  return live;
}

function hasOtherLiveTabs(tabId) {
  const ownKey = heartbeatKey(tabId);
  return pruneAndListTabs().some(key => key !== ownKey);
}

function startHeartbeat(tabId) {
  ownTabId = tabId;
  touchHeartbeat(tabId);

  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
  }

  heartbeatTimer = setInterval(() => {
    touchHeartbeat(tabId);
  }, HEARTBEAT_INTERVAL_MS);

  const removeOwnHeartbeat = () => {
    try {
      localStorage.removeItem(heartbeatKey(tabId));
    } catch {
      // ignore
    }

    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  };

  window.addEventListener("pagehide", event => {
    if (event.persisted) {
      return;
    }

    removeOwnHeartbeat();
  });

  window.addEventListener("pageshow", event => {
    if (event.persisted) {
      touchHeartbeat(tabId);
    }
  });
}

function currentRelativePage() {
  const path = window.location.pathname || "";
  const file = path.split("/").pop() || "index.html";

  if (!/^(index|editor|settings|skin)\.html$/.test(file)) {
    return "index.html";
  }

  return sanitizeNextUrl(file + window.location.search + window.location.hash);
}

function redirectToAccounts(next) {
  const target = sanitizeNextUrl(next);
  window.location.replace(
    "accounts.html?next=" + encodeURIComponent(target)
  );
}

function handleStorageChange(event) {
  if (event.key !== SESSION_ACCOUNT_KEY) {
    return;
  }

  const own = getActiveAccountId();
  const next = event.newValue && getAccount(event.newValue) ? event.newValue : null;

  if ((own || null) === (next || null)) {
    return;
  }

  clearTabAccount();
  redirectToAccounts(currentRelativePage());
}

function installGuardListener() {
  if (guardInstalled) {
    return;
  }

  guardInstalled = true;
  window.addEventListener("storage", handleStorageChange);
}

function resumeAccountSession() {
  if (!ownTabId) {
    ownTabId = createTabId();
  }

  const tabId = ownTabId;

  if (!heartbeatTimer) {
    startHeartbeat(tabId);
  } else {
    touchHeartbeat(tabId);
  }

  const tabAccountId = getTabAccountId();

  if (tabAccountId) {
    const account = getAccount(tabAccountId);

    if (account) {
      const shared = getSharedSessionAccountId();

      if (!shared) {
        setSharedSessionAccountId(account.id);
      } else if (shared !== account.id) {
        clearTabAccount();
        return null;
      }

      setTabAccount(account.id);
      return account;
    }

    clearTabAccount();
  }

  if (hasOtherLiveTabs(tabId)) {
    const shared = getSharedSessionAccountId();

    if (shared) {
      const account = getAccount(shared);

      if (account) {
        setTabAccount(account.id);
        return account;
      }
    }

    return null;
  }

  if (getSharedSessionAccountId()) {
    setSharedSessionAccountId(null);
  }

  return null;
}

export function ensureAccountSession() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  installGuardListener();

  const account = resumeAccountSession();

  if (account) {
    return true;
  }

  redirectToAccounts(currentRelativePage());
  return false;
}

export function switchPlayer(next = "index.html") {
  logoutAccount();
  window.location.href =
    "accounts.html?next=" + encodeURIComponent(sanitizeNextUrl(next));
}
