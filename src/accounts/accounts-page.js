// ============================================
// ЭКРАН ВЫБОРА ИГРОКА
// ============================================

import {
  changePin,
  createAccount,
  deleteAccount,
  getAccounts,
  hasLegacyData,
  loginAccount,
  renameAccount,
  verifyPin
} from "../core/accounts.js";
import { sanitizeNextUrl } from "../core/account-session.js";
import { drawAccountAvatar } from "./avatar.js";

const introText = document.getElementById("introText");
const legacyNote = document.getElementById("legacyNote");
const profilesElement = document.getElementById("profiles");
const toastElement = document.getElementById("toast");

const pinDialog = document.getElementById("pinDialog");
const pinAvatar = document.getElementById("pinAvatar");
const pinEyebrow = document.getElementById("pinEyebrow");
const pinTitle = document.getElementById("pinTitle");
const pinHint = document.getElementById("pinHint");
const pinDots = document.getElementById("pinDots");
const pinError = document.getElementById("pinError");
const pinDotsItems = Array.from(pinDots.querySelectorAll("span"));
const keypad = document.getElementById("keypad");
const pinClose = document.getElementById("pinClose");
const pinCancelBtn = document.getElementById("pinCancelBtn");

const createDialog = document.getElementById("createDialog");
const createForm = document.getElementById("createForm");
const createClose = document.getElementById("createClose");
const createCancelBtn = document.getElementById("createCancelBtn");
const createName = document.getElementById("createName");
const createPin = document.getElementById("createPin");
const createPinRepeat = document.getElementById("createPinRepeat");
const createError = document.getElementById("createError");
const createLegacyNote = document.getElementById("createLegacyNote");

const editDialog = document.getElementById("editDialog");
const editForm = document.getElementById("editForm");
const editClose = document.getElementById("editClose");
const editCancelBtn = document.getElementById("editCancelBtn");
const editName = document.getElementById("editName");
const editSubtitle = document.getElementById("editSubtitle");
const editAvatar = document.getElementById("editAvatar");
const editPin = document.getElementById("editPin");
const editPinRepeat = document.getElementById("editPinRepeat");
const editError = document.getElementById("editError");

const deleteDialog = document.getElementById("deleteDialog");
const deleteText = document.getElementById("deleteText");
const deleteCancelBtn = document.getElementById("deleteCancelBtn");
const deleteConfirmBtn = document.getElementById("deleteConfirmBtn");

const nextUrl = sanitizeNextUrl(
  new URLSearchParams(window.location.search).get("next")
);

let pinAccount = null;
let pinPurpose = "login";
let pinBuffer = "";
let pinBusy = false;

let editingAccount = null;
let deletingAccount = null;
let toastTimer = null;

function showToast(message, type) {
  toastElement.textContent = message;
  toastElement.className = "toast visible";

  if (type) {
    toastElement.classList.add(type);
  }

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastElement.classList.remove("visible");
  }, 3200);
}

function completeLogin(account) {
  if (!loginAccount(account.id)) {
    showToast("Не удалось войти в профиль.", "error");
    return;
  }

  window.location.href = nextUrl;
}

// ---------- Список профилей ----------

function renderProfiles() {
  const accounts = getAccounts();
  profilesElement.innerHTML = "";

  if (accounts.length === 0) {
    introText.textContent =
      "Профилей пока нет. Создай первый — придумай имя и PIN из 4 цифр.";
  } else {
    introText.textContent =
      "Выбери свой профиль и введи PIN. Игра, редактор и скины запомнят тебя до смены игрока.";
  }

  legacyNote.hidden = !(accounts.length === 0 && hasLegacyData());

  for (const account of accounts) {
    const card = document.createElement("article");
    card.className = "profile-card";

    const avatar = document.createElement("canvas");
    avatar.width = 96;
    avatar.height = 96;
    avatar.className = "profile-avatar";
    avatar.title = "Войти";
    avatar.addEventListener("click", () => openPinDialog(account, "login"));

    const name = document.createElement("h2");
    name.className = "profile-name";
    name.textContent = account.name;

    const loginBtn = document.createElement("button");
    loginBtn.type = "button";
    loginBtn.className = "primary profile-login";
    loginBtn.textContent = "Войти";
    loginBtn.addEventListener("click", () => openPinDialog(account, "login"));

    const actions = document.createElement("div");
    actions.className = "profile-actions";

    const renameBtn = document.createElement("button");
    renameBtn.type = "button";
    renameBtn.textContent = "Изменить";
    renameBtn.addEventListener("click", () =>
      openPinDialog(account, "rename")
    );

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "danger";
    deleteBtn.textContent = "Удалить";
    deleteBtn.addEventListener("click", () =>
      openPinDialog(account, "delete")
    );

    actions.append(renameBtn, deleteBtn);
    card.append(avatar, name, loginBtn, actions);
    profilesElement.appendChild(card);
    drawAccountAvatar(avatar, account.id);
  }

  const addButton = document.createElement("button");
  addButton.type = "button";
  addButton.className = "profile-add";
  addButton.id = "addProfileBtn";

  const plus = document.createElement("span");
  plus.className = "plus";
  plus.setAttribute("aria-hidden", "true");
  plus.textContent = "+";

  const addLabel = document.createElement("span");
  addLabel.textContent = "Новый игрок";

  addButton.append(plus, addLabel);
  addButton.addEventListener("click", openCreateDialog);
  profilesElement.appendChild(addButton);
}

// ---------- Ввод PIN ----------

function renderPinDots() {
  pinDotsItems.forEach((dot, index) => {
    dot.classList.toggle("filled", index < pinBuffer.length);
  });
  pinDots.classList.remove("error");
  pinDots.setAttribute("aria-label", `Введено цифр: ${pinBuffer.length}`);
}

function openPinDialog(account, purpose) {
  pinAccount = account;
  pinPurpose = purpose;
  pinBuffer = "";
  pinBusy = false;

  pinTitle.textContent = account.name;
  pinEyebrow.textContent =
    purpose === "login"
      ? "Вход"
      : purpose === "rename"
        ? "Изменить профиль"
        : "Удалить профиль";
  pinHint.textContent =
    purpose === "login"
      ? "Введи PIN из 4 цифр."
      : "Сначала подтверди PIN.";
  pinError.textContent = "";

  renderPinDots();
  drawAccountAvatar(pinAvatar, account.id);

  if (!pinDialog.open) {
    pinDialog.showModal();
  }
}

function closePinDialog() {
  pinBuffer = "";
  pinAccount = null;
  pinBusy = false;
  pinError.textContent = "";

  if (pinDialog.open) {
    pinDialog.close();
  }
}

function verifyEnteredPin() {
  pinBusy = true;

  const account = pinAccount;
  const purpose = pinPurpose;
  const entered = pinBuffer;

  setTimeout(() => {
    pinBusy = false;

    if (!pinAccount || !account || pinDialog.open === false) {
      return;
    }

    if (!verifyPin(account.id, entered)) {
      pinBuffer = "";
      renderPinDots();
      pinDots.classList.add("error");
      pinError.textContent = "Неверный PIN. Попробуй ещё раз.";
      return;
    }

    pinBuffer = "";
    pinDialog.close();

    if (purpose === "login") {
      completeLogin(account);
    } else if (purpose === "rename") {
      openEditDialog(account);
    } else if (purpose === "delete") {
      openDeleteDialog(account);
    }
  }, 90);
}

function addPinDigit(digit) {
  if (pinBusy || !pinAccount || pinBuffer.length >= 4) {
    return;
  }

  pinBuffer += digit;
  pinError.textContent = "";
  renderPinDots();

  if (pinBuffer.length === 4) {
    verifyEnteredPin();
  }
}

function erasePinDigit() {
  if (pinBusy) {
    return;
  }

  pinBuffer = pinBuffer.slice(0, -1);
  pinError.textContent = "";
  renderPinDots();
}

function clearPin() {
  if (pinBusy) {
    return;
  }

  pinBuffer = "";
  pinError.textContent = "";
  renderPinDots();
}

// ---------- Создание профиля ----------

function openCreateDialog() {
  createForm.reset();
  createError.textContent = "";
  createLegacyNote.hidden = !hasLegacyData();

  if (!createDialog.open) {
    createDialog.showModal();
  }

  createName.focus();
}

function openEditDialog(account) {
  editingAccount = account;
  editForm.reset();
  editError.textContent = "";
  editName.value = account.name;
  editSubtitle.textContent = `Профиль «${account.name}»`;
  drawAccountAvatar(editAvatar, account.id);

  if (!editDialog.open) {
    editDialog.showModal();
  }

  editName.focus();
}

function openDeleteDialog(account) {
  deletingAccount = account;
  deleteText.textContent =
    `Удалить профиль «${account.name}»? Все его уровни, скины, ` +
    "настройки и прогресс будут удалены.";

  if (!deleteDialog.open) {
    deleteDialog.showModal();
  }

  deleteCancelBtn.focus();
}

function onlyDigits(input) {
  input.value = input.value.replace(/\D/g, "").slice(0, 4);
}

// ---------- События ----------

function bindDialogClose(button, dialog) {
  button.addEventListener("click", () => dialog.close());
}

bindDialogClose(pinClose, pinDialog);
bindDialogClose(pinCancelBtn, pinDialog);
bindDialogClose(createClose, createDialog);
bindDialogClose(createCancelBtn, createDialog);
bindDialogClose(editClose, editDialog);
bindDialogClose(editCancelBtn, editDialog);
bindDialogClose(deleteCancelBtn, deleteDialog);

pinDialog.addEventListener("cancel", event => {
  event.preventDefault();
  closePinDialog();
});

pinDialog.addEventListener("close", () => {
  pinBuffer = "";
  pinAccount = null;
  pinBusy = false;
  pinDots.classList.remove("error");
  pinError.textContent = "";
});

createDialog.addEventListener("cancel", event => {
  event.preventDefault();
  createDialog.close();
});

editDialog.addEventListener("cancel", event => {
  event.preventDefault();
  editDialog.close();
});

deleteDialog.addEventListener("cancel", event => {
  event.preventDefault();
  deletingAccount = null;
  deleteDialog.close();
});

deleteDialog.addEventListener("close", () => {
  deletingAccount = null;
});

keypad.addEventListener("click", event => {
  const button = event.target.closest("button");

  if (!button) {
    return;
  }

  if (button.dataset.digit !== undefined) {
    addPinDigit(button.dataset.digit);
  } else if (button.dataset.action === "backspace") {
    erasePinDigit();
  } else if (button.dataset.action === "clear") {
    clearPin();
  }
});

window.addEventListener("keydown", event => {
  if (!pinDialog.open) {
    return;
  }

  if (/^\d$/.test(event.key)) {
    event.preventDefault();
    addPinDigit(event.key);
  } else if (event.key === "Backspace") {
    event.preventDefault();
    erasePinDigit();
  } else if (event.key === "Escape") {
    event.preventDefault();
    closePinDialog();
  }
});

for (const input of [createPin, createPinRepeat, editPin, editPinRepeat]) {
  input.addEventListener("input", () => onlyDigits(input));
}

createForm.addEventListener("submit", event => {
  event.preventDefault();
  createError.textContent = "";

  const name = createName.value.trim();
  const pin = createPin.value;
  const repeat = createPinRepeat.value;

  if (!name) {
    createError.textContent = "Введи имя или ник.";
    createName.focus();
    return;
  }

  if (!/^\d{4}$/.test(pin)) {
    createError.textContent = "PIN должен состоять ровно из 4 цифр.";
    createPin.focus();
    return;
  }

  if (pin !== repeat) {
    createError.textContent = "PIN и повтор не совпадают.";
    createPinRepeat.focus();
    return;
  }

  try {
    const account = createAccount({ name, pin });
    createDialog.close();
    completeLogin(account);
  } catch (error) {
    createError.textContent = error.message;
  }
});

editForm.addEventListener("submit", event => {
  event.preventDefault();
  editError.textContent = "";

  if (!editingAccount) {
    return;
  }

  const name = editName.value.trim();
  const pin = editPin.value;
  const repeat = editPinRepeat.value;

  if (!name) {
    editError.textContent = "Введи имя или ник.";
    editName.focus();
    return;
  }

  if (pin || repeat) {
    if (!/^\d{4}$/.test(pin)) {
      editError.textContent = "Новый PIN должен состоять ровно из 4 цифр.";
      editPin.focus();
      return;
    }

    if (pin !== repeat) {
      editError.textContent = "PIN и повтор не совпадают.";
      editPinRepeat.focus();
      return;
    }
  }

  try {
    if (name !== editingAccount.name) {
      renameAccount(editingAccount.id, name);
    }

    if (pin) {
      changePin(editingAccount.id, pin);
    }

    editDialog.close();
    renderProfiles();
    showToast("Профиль обновлён.", "success");
  } catch (error) {
    editError.textContent = error.message;
  }
});

deleteConfirmBtn.addEventListener("click", () => {
  if (!deletingAccount) {
    return;
  }

  const name = deletingAccount.name;
  const removed = deleteAccount(deletingAccount.id);
  deletingAccount = null;
  deleteDialog.close();

  if (!removed) {
    showToast("Не удалось удалить профиль.", "error");
    return;
  }

  renderProfiles();
  showToast(`Профиль «${name}» удалён.`, "success");
});

renderProfiles();
